import crypto from "crypto";
import mongoose from "mongoose";
import razorpay from "../config/razorpay.js";
import Transaction from "../models/transaction.model.js";
import User from "../models/user.model.js";
import { PLANS } from "../config/plan.js";

export class PaymentError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.name = "PaymentError";
        this.statusCode = statusCode;
    }
}

function timingSafeEqualHex(a, b) {
    if (typeof a !== "string" || typeof b !== "string" || !a || !b) {
        return false;
    }
    const bufA = Buffer.from(a, "utf8");
    const bufB = Buffer.from(b, "utf8");
    if (bufA.length !== bufB.length) {
        return false;
    }
    return crypto.timingSafeEqual(bufA, bufB);
}

function isUnsupportedTransactionError(error) {
    const msg = error?.message || "";
    return (
        error?.code === 20 ||
        error?.codeName === "IllegalOperation" ||
        /replica set|mongos|sessions are not supported|transaction numbers are only allowed/i.test(msg)
    );
}

async function runWithOptionalTransaction(work) {
    if (mongoose.connection.readyState !== 1) {
        return work(null);
    }

    let session;
    try {
        session = await mongoose.startSession();
        let result;
        await session.withTransaction(async () => {
            result = await work(session);
        });
        return result;
    } catch (error) {
        if (isUnsupportedTransactionError(error)) {
            return work(null);
        }
        throw error;
    } finally {
        if (session) {
            await session.endSession();
        }
    }
}

async function completeTransactionAndAwardCredits({
    transaction,
    paymentDetails,
    razorpayPaymentId,
    razorpaySignature,
}) {
    const plan = PLANS[transaction.subscriptionPlan];
    if (!plan || plan.price <= 0) {
        throw new PaymentError("Invalid plan associated with transaction", 400);
    }

    if (!paymentDetails || typeof paymentDetails !== "object") {
        throw new PaymentError("Payment details not found", 400);
    }

    if (paymentDetails.order_id !== transaction.razorpayOrderId) {
        await Transaction.findOneAndUpdate(
            { _id: transaction._id, transactionStatus: "pending" },
            { $set: { transactionStatus: "failed" } }
        );
        throw new PaymentError("Payment order ID mismatch", 400);
    }

    const expectedAmountInPaise = plan.price * 100;
    if (paymentDetails.amount !== expectedAmountInPaise) {
        await Transaction.findOneAndUpdate(
            { _id: transaction._id, transactionStatus: "pending" },
            { $set: { transactionStatus: "failed" } }
        );
        throw new PaymentError("Payment amount mismatch verification failed", 400);
    }

    const expectedCurrency = transaction.currency || "INR";
    if (paymentDetails.currency && paymentDetails.currency !== expectedCurrency) {
        await Transaction.findOneAndUpdate(
            { _id: transaction._id, transactionStatus: "pending" },
            { $set: { transactionStatus: "failed" } }
        );
        throw new PaymentError("Payment currency mismatch", 400);
    }

    if (paymentDetails.status !== "captured") {
        if (paymentDetails.status === "failed") {
            await Transaction.findOneAndUpdate(
                { _id: transaction._id, transactionStatus: "pending" },
                { $set: { transactionStatus: "failed" } }
            );
        }
        throw new PaymentError(`Payment is not captured (status: ${paymentDetails.status || "unknown"})`, 400);
    }

    return runWithOptionalTransaction(async (session) => {
        const sessionOpt = session ? { session } : {};
        const purchaseDate = new Date();
        const expiryDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

        const updateFields = {
            razorpayPaymentId,
            paymentMethod: paymentDetails.method,
            bank: paymentDetails.bank || null,
            wallet: paymentDetails.wallet || null,
            vpa: paymentDetails.vpa || null,
            email: paymentDetails.email,
            contact: paymentDetails.contact,
            currency: paymentDetails.currency || expectedCurrency,
            fee: paymentDetails.fee ? paymentDetails.fee / 100 : 0,
            tax: paymentDetails.tax ? paymentDetails.tax / 100 : 0,
            captured: true,
            notes: paymentDetails.notes,
            transactionStatus: "success",
            purchaseDate,
            expiryDate,
        };
        if (razorpaySignature) {
            updateFields.razorpaySignature = razorpaySignature;
        }

        const updatedTx = await Transaction.findOneAndUpdate(
            {
                _id: transaction._id,
                transactionStatus: "pending",
            },
            { $set: updateFields },
            { new: true, ...sessionOpt }
        );

        if (!updatedTx) {
            const latestTx = await Transaction.findById(transaction._id, null, sessionOpt);
            if (latestTx?.transactionStatus === "success") {
                return {
                    alreadyProcessed: true,
                    plan: latestTx.subscriptionPlan,
                };
            }
            throw new PaymentError("Transaction cannot be completed in its current state", 409);
        }

        const updatedUser = await User.findByIdAndUpdate(
            transaction.user,
            {
                $inc: { credits: plan.credits },
                plan: transaction.subscriptionPlan,
                subscriptionStatus: transaction.subscriptionPlan.toUpperCase(),
                subscriptionStart: purchaseDate,
                subscriptionEnd: expiryDate,
            },
            { new: true, runValidators: true, ...sessionOpt }
        );

        if (!updatedUser) {
            if (!session) {
                await Transaction.findByIdAndUpdate(transaction._id, {
                    $set: { transactionStatus: "pending" },
                });
            }
            throw new PaymentError("User not found for transaction", 404);
        }

        return {
            alreadyProcessed: false,
            plan: transaction.subscriptionPlan,
            creditsAdded: plan.credits,
        };
    });
}

class PaymentService {
    /**
     * Create a Razorpay Order
     */
    static async createOrder(userId, planKey) {
        const plan = PLANS[planKey];
        if (!plan || plan.price === 0) {
            throw new PaymentError("Invalid paid plan requested", 400);
        }

        const amountInPaise = plan.price * 100;
        const options = {
            amount: amountInPaise,
            currency: "INR",
            receipt: `receipt_${userId.toString().slice(-6)}_${Date.now()}`,
            notes: {
                userId: userId.toString(),
                planKey: planKey,
            },
        };

        const razorpayOrder = await razorpay.orders.create(options);

        await Transaction.create({
            user: userId,
            razorpayOrderId: razorpayOrder.id,
            amount: amountInPaise,
            subscriptionPlan: planKey,
            transactionStatus: "pending",
        });

        return {
            id: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            planName: planKey,
        };
    }

    /**
     * Verify payment signature, ownership, and payment details, then award credits once
     */
    static async verifyPayment(userId, { razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
        if (!userId) {
            throw new PaymentError("Authentication required", 401);
        }

        const secret = process.env.RAZORPAY_KEY_SECRET;
        if (!secret) {
            throw new PaymentError("Payment service is not configured", 500);
        }

        const transaction = await Transaction.findOne({ razorpayOrderId });
        if (!transaction) {
            throw new PaymentError("Transaction record not found", 404);
        }

        if (transaction.user.toString() !== userId.toString()) {
            throw new PaymentError("Unauthorized: transaction does not belong to current user", 403);
        }

        const shasum = crypto.createHmac("sha256", secret);
        shasum.update(`${razorpayOrderId}|${razorpayPaymentId}`);
        const generatedSignature = shasum.digest("hex");

        if (!timingSafeEqualHex(generatedSignature, razorpaySignature)) {
            await Transaction.findOneAndUpdate(
                { _id: transaction._id, user: userId, transactionStatus: "pending" },
                { $set: { transactionStatus: "failed" } }
            );
            throw new PaymentError("Payment signature verification failed", 400);
        }

        if (transaction.transactionStatus === "success") {
            return {
                status: "success",
                message: "Payment verified successfully (duplicate check)",
                plan: transaction.subscriptionPlan,
            };
        }

        if (transaction.transactionStatus === "refunded" || transaction.transactionStatus === "refund_pending") {
            throw new PaymentError("Transaction has been refunded", 409);
        }

        if (transaction.transactionStatus === "failed") {
            throw new PaymentError("Transaction has failed and cannot be verified", 409);
        }

        const paymentDetails = await razorpay.payments.fetch(razorpayPaymentId);

        const result = await completeTransactionAndAwardCredits({
            transaction,
            paymentDetails,
            razorpayPaymentId,
            razorpaySignature,
        });

        return {
            status: "success",
            message: result.alreadyProcessed
                ? "Payment verified successfully (duplicate check)"
                : "Payment successfully verified and credited.",
            plan: result.plan,
        };
    }

    /**
     * Process Secure Razorpay Webhook Event
     */
    static async processWebhook(rawBody, signature) {
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
        if (!webhookSecret) {
            throw new PaymentError("Webhook service is not configured", 500);
        }

        if (!rawBody || (typeof rawBody !== "string" && !Buffer.isBuffer(rawBody))) {
            throw new PaymentError("Invalid webhook body", 400);
        }

        const shasum = crypto.createHmac("sha256", webhookSecret);
        shasum.update(rawBody);
        const expectedSignature = shasum.digest("hex");

        if (!timingSafeEqualHex(signature, expectedSignature)) {
            throw new PaymentError("Invalid Razorpay webhook signature", 401);
        }

        let payload;
        try {
            payload = JSON.parse(rawBody.toString("utf8"));
        } catch {
            throw new PaymentError("Invalid JSON body", 400);
        }

        if (!payload || typeof payload !== "object" || typeof payload.event !== "string") {
            throw new PaymentError("Malformed webhook payload", 400);
        }

        const event = payload.event;

        if (event === "order.paid") {
            const paymentEntity = payload.payload?.payment?.entity;
            const orderEntity = payload.payload?.order?.entity;

            if (!paymentEntity?.id || !orderEntity?.id) {
                throw new PaymentError("Malformed order.paid webhook payload", 400);
            }

            const transaction = await Transaction.findOne({ razorpayOrderId: orderEntity.id });
            if (!transaction) {
                return { status: "ignored", reason: "transaction_not_found" };
            }

            if (transaction.transactionStatus === "success") {
                return { status: "ignored", reason: "duplicate_event" };
            }

            if (transaction.transactionStatus === "refunded" || transaction.transactionStatus === "refund_pending") {
                return { status: "ignored", reason: "already_refunded" };
            }

            const result = await completeTransactionAndAwardCredits({
                transaction,
                paymentDetails: paymentEntity,
                razorpayPaymentId: paymentEntity.id,
                razorpaySignature: null,
            });

            if (result.alreadyProcessed) {
                return { status: "ignored", reason: "duplicate_event" };
            }

            return { status: "success" };
        }

        if (event === "payment.failed") {
            const paymentEntity = payload.payload?.payment?.entity;
            if (!paymentEntity?.order_id) {
                throw new PaymentError("Malformed payment.failed webhook payload", 400);
            }

            await Transaction.findOneAndUpdate(
                { razorpayOrderId: paymentEntity.order_id, transactionStatus: "pending" },
                { $set: { transactionStatus: "failed" } }
            );
            return { status: "recorded_failure" };
        }

        return { status: "unhandled_event" };
    }

    /**
     * Refund payment safely with ownership, idempotency, and credit-consistency checks
     */
    static async refundPayment(userId, { razorpayPaymentId, amount }) {
        if (!userId) {
            throw new PaymentError("Authentication required", 401);
        }

        const transaction = await Transaction.findOne({ razorpayPaymentId });
        if (!transaction) {
            throw new PaymentError("Transaction record not found for refund", 404);
        }

        if (transaction.user.toString() !== userId.toString()) {
            throw new PaymentError("Unauthorized: transaction does not belong to current user", 403);
        }

        if (transaction.transactionStatus === "refunded" || transaction.transactionStatus === "refund_pending") {
            throw new PaymentError("Transaction has already been refunded", 409);
        }

        if (transaction.transactionStatus !== "success") {
            throw new PaymentError("Only successful payments can be refunded", 400);
        }

        const plan = PLANS[transaction.subscriptionPlan];
        if (!plan || plan.credits <= 0) {
            throw new PaymentError("Invalid plan associated with transaction", 400);
        }

        if (amount !== undefined && amount !== null) {
            if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
                throw new PaymentError("Invalid refund amount", 400);
            }
            if (Math.round(amount * 100) !== transaction.amount) {
                throw new PaymentError("Partial refunds are not supported for credit bundles", 400);
            }
        }

        const lockedTx = await Transaction.findOneAndUpdate(
            {
                _id: transaction._id,
                user: userId,
                transactionStatus: "success",
            },
            { $set: { transactionStatus: "refund_pending" } },
            { new: true }
        );

        if (!lockedTx) {
            throw new PaymentError("Transaction has already been refunded or is being processed", 409);
        }

        const previousUser = await User.findById(userId).select(
            "plan subscriptionStatus subscriptionStart subscriptionEnd credits"
        );

        if (!previousUser) {
            await Transaction.findByIdAndUpdate(transaction._id, {
                $set: { transactionStatus: "success" },
            });
            throw new PaymentError("User account not found", 404);
        }

        const deductedUser = await User.findOneAndUpdate(
            { _id: userId, credits: { $gte: plan.credits } },
            {
                $inc: { credits: -plan.credits },
                $set: {
                    plan: "free",
                    subscriptionStatus: "CANCELLED",
                    subscriptionEnd: new Date(),
                },
            },
            { new: true, runValidators: true }
        );

        if (!deductedUser) {
            await Transaction.findByIdAndUpdate(transaction._id, {
                $set: { transactionStatus: "success" },
            });
            throw new PaymentError(
                "Refund cannot be processed because credits from this purchase have already been used",
                409
            );
        }

        let refund;
        try {
            refund = await razorpay.payments.refund(razorpayPaymentId, {
                amount: transaction.amount,
            });
        } catch (err) {
            await User.findByIdAndUpdate(userId, {
                $inc: { credits: plan.credits },
                $set: {
                    plan: previousUser.plan,
                    subscriptionStatus: previousUser.subscriptionStatus,
                    subscriptionStart: previousUser.subscriptionStart,
                    subscriptionEnd: previousUser.subscriptionEnd,
                },
            });
            await Transaction.findByIdAndUpdate(transaction._id, {
                $set: { transactionStatus: "success" },
            });
            throw err;
        }

        await Transaction.findByIdAndUpdate(transaction._id, {
            $set: {
                transactionStatus: "refunded",
                refundId: refund.id,
                refundedAt: new Date(),
            },
        });

        return {
            status: "refunded",
            refundId: refund.id,
            amount: refund.amount / 100,
        };
    }

    /**
     * Get transaction history for a user
     */
    static async getUserHistory(userId) {
        return await Transaction.find({ user: userId })
            .sort({ createdAt: -1 })
            .select("razorpayOrderId razorpayPaymentId amount subscriptionPlan transactionStatus purchaseDate paymentMethod");
    }
}

export default PaymentService;
