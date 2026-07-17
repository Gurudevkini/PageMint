import crypto from "crypto";
import razorpay from "../config/razorpay.js";
import Transaction from "../models/transaction.model.js";
import User from "../models/user.model.js";
import { PLANS } from "../config/plan.js";

class PaymentService {
    /**
     * Create a Razorpay Order
     */
    static async createOrder(userId, planKey) {
        const plan = PLANS[planKey];
        if (!plan || plan.price === 0) {
            console.error(`[Payment Failed] Invalid or free plan requested: ${planKey}`);
            throw new Error("Invalid paid plan requested");
        }

        const amountInPaise = plan.price * 100;
        const options = {
            amount: amountInPaise,
            currency: "INR",
            receipt: `receipt_${userId.toString().slice(-6)}_${Date.now()}`,
            notes: {
                userId: userId.toString(),
                planKey: planKey
            }
        };

        const razorpayOrder = await razorpay.orders.create(options);
        console.log(`[Order Created] User: ${userId}, Order ID: ${razorpayOrder.id}, Plan: ${planKey}`);

        // Create transaction in DB
        await Transaction.create({
            user: userId,
            razorpayOrderId: razorpayOrder.id,
            amount: amountInPaise,
            subscriptionPlan: planKey,
            transactionStatus: "pending"
        });

        console.log(`[Payment Initiated] DB Transaction saved for Order ID: ${razorpayOrder.id}`);

        return {
            id: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            planName: planKey
        };
    }

    /**
     * Verify payment signature and capture payment
     */
    static async verifyPayment(userId, { razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
        // Verify Signature
        const secret = process.env.RAZORPAY_KEY_SECRET;
        const shasum = crypto.createHmac("sha256", secret);
        shasum.update(`${razorpayOrderId}|${razorpayPaymentId}`);
        const generatedSignature = shasum.digest("hex");

        if (generatedSignature !== razorpaySignature) {
            console.error(`[Payment Failed] Signature verification failed. Order: ${razorpayOrderId}, Payment: ${razorpayPaymentId}`);
            
            // Mark transaction as failed
            await Transaction.findOneAndUpdate(
                { razorpayOrderId },
                { transactionStatus: "failed" }
            );

            throw new Error("Payment signature verification failed");
        }

        console.log(`[Payment Verified] Signature verified successfully. Order ID: ${razorpayOrderId}`);

        // Idempotency check
        const transaction = await Transaction.findOne({ razorpayOrderId });
        if (!transaction) {
            console.error(`[Payment Failed] No transaction found for Order: ${razorpayOrderId}`);
            throw new Error("Transaction record not found");
        }

        if (transaction.transactionStatus === "success") {
            console.log(`[Duplicate Payment Ignored] Order ID: ${razorpayOrderId} already processed.`);
            return {
                status: "success",
                message: "Payment verified successfully (duplicate check)",
                plan: transaction.subscriptionPlan
            };
        }

        // Fetch full payment details from Razorpay to prevent amount tampering
        const paymentDetails = await razorpay.payments.fetch(razorpayPaymentId);
        
        // Amount verification
        const plan = PLANS[transaction.subscriptionPlan];
        const expectedAmountInPaise = plan.price * 100;
        
        if (paymentDetails.amount !== expectedAmountInPaise) {
            console.error(`[Payment Failed] Amount mismatch! Expected: ${expectedAmountInPaise}, Paid: ${paymentDetails.amount}`);
            transaction.transactionStatus = "failed";
            await transaction.save();
            throw new Error("Payment amount mismatch verification failed");
        }

        // Update transaction details
        transaction.razorpayPaymentId = razorpayPaymentId;
        transaction.razorpaySignature = razorpaySignature;
        transaction.paymentMethod = paymentDetails.method;
        transaction.bank = paymentDetails.bank || null;
        transaction.wallet = paymentDetails.wallet || null;
        transaction.vpa = paymentDetails.vpa || null;
        transaction.email = paymentDetails.email;
        transaction.contact = paymentDetails.contact;
        transaction.currency = paymentDetails.currency;
        transaction.fee = paymentDetails.fee ? paymentDetails.fee / 100 : 0; // Convert paise to INR
        transaction.tax = paymentDetails.tax ? paymentDetails.tax / 100 : 0;
        transaction.captured = paymentDetails.status === "captured";
        transaction.notes = paymentDetails.notes;
        transaction.transactionStatus = "success";
        transaction.purchaseDate = new Date();
        transaction.expiryDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 Days expiration
        await transaction.save();

        // Update User Model with credits and plan details
        const subscriptionStart = new Date();
        const subscriptionEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

        await User.findByIdAndUpdate(userId, {
            $inc: { credits: plan.credits },
            plan: transaction.subscriptionPlan,
            subscriptionStatus: transaction.subscriptionPlan.toUpperCase(),
            subscriptionStart,
            subscriptionEnd
        });

        console.log(`[Credits Added] Added ${plan.credits} credits to User ${userId} for Plan: ${transaction.subscriptionPlan}`);

        return {
            status: "success",
            message: "Payment successfully verified and credited.",
            plan: transaction.subscriptionPlan
        };
    }

    /**
     * Process Secure Razorpay Webhook Event
     */
    static async processWebhook(rawBody, signature) {
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
        const shasum = crypto.createHmac("sha256", webhookSecret);
        shasum.update(rawBody);
        const expectedSignature = shasum.digest("hex");

        if (signature !== expectedSignature) {
            console.error("[Webhook Failed] Razorpay webhook signature verification failed.");
            throw new Error("Invalid Razorpay webhook signature");
        }

        console.log("[Webhook Received] Signature verified successfully.");

        let payload;
        try {
            payload = JSON.parse(rawBody.toString());
        } catch (e) {
            console.error("[Webhook Failed] Could not parse raw body payload JSON");
            throw new Error("Invalid JSON body");
        }

        const event = payload.event;
        console.log(`[Webhook Event] Event type: ${event}`);

        if (event === "order.paid") {
            const paymentEntity = payload.payload.payment.entity;
            const orderEntity = payload.payload.order.entity;

            const orderId = orderEntity.id;
            const paymentId = paymentEntity.id;

            // Idempotency check
            const transaction = await Transaction.findOne({ razorpayOrderId: orderId });
            if (!transaction) {
                console.warn(`[Webhook Warning] Transaction record not found for Order: ${orderId}`);
                return { status: "ignored", reason: "transaction_not_found" };
            }

            if (transaction.transactionStatus === "success") {
                console.log(`[Duplicate Payment Ignored] Webhook event ignored because Order: ${orderId} is already marked as success.`);
                return { status: "ignored", reason: "duplicate_event" };
            }

            // Verify paid amount matches expectations
            const plan = PLANS[transaction.subscriptionPlan];
            const expectedAmountInPaise = plan.price * 100;
            if (paymentEntity.amount !== expectedAmountInPaise) {
                console.error(`[Webhook Failed] Amount mismatch on Webhook! Expected: ${expectedAmountInPaise}, Paid: ${paymentEntity.amount}`);
                transaction.transactionStatus = "failed";
                await transaction.save();
                return { status: "failed", reason: "amount_mismatch" };
            }

            // Perform transaction database updates
            transaction.razorpayPaymentId = paymentId;
            transaction.paymentMethod = paymentEntity.method;
            transaction.bank = paymentEntity.bank || null;
            transaction.wallet = paymentEntity.wallet || null;
            transaction.vpa = paymentEntity.vpa || null;
            transaction.email = paymentEntity.email;
            transaction.contact = paymentEntity.contact;
            transaction.currency = paymentEntity.currency;
            transaction.fee = paymentEntity.fee ? paymentEntity.fee / 100 : 0;
            transaction.tax = paymentEntity.tax ? paymentEntity.tax / 100 : 0;
            transaction.captured = paymentEntity.status === "captured";
            transaction.notes = paymentEntity.notes;
            transaction.transactionStatus = "success";
            transaction.purchaseDate = new Date();
            transaction.expiryDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
            await transaction.save();

            // Update user
            const subscriptionStart = new Date();
            const subscriptionEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
            await User.findByIdAndUpdate(transaction.user, {
                $inc: { credits: plan.credits },
                plan: transaction.subscriptionPlan,
                subscriptionStatus: transaction.subscriptionPlan.toUpperCase(),
                subscriptionStart,
                subscriptionEnd
            });

            console.log(`[Credits Added] Webhook successfully processed for User: ${transaction.user}, Order ID: ${orderId}`);
            return { status: "success" };
        }

        return { status: "unhandled_event" };
    }

    /**
     * Refund payment
     */
    static async refundPayment(userId, { razorpayPaymentId, amount }) {
        // Find corresponding transaction
        const transaction = await Transaction.findOne({ razorpayPaymentId });
        if (!transaction) {
            console.error(`[Refund Failed] No transaction found for payment ID: ${razorpayPaymentId}`);
            throw new Error("Transaction record not found for refund");
        }

        // Optional parameters for partial refund
        const refundOptions = {};
        if (amount) {
            refundOptions.amount = amount * 100; // in paise
        }

        const refund = await razorpay.payments.refund(razorpayPaymentId, refundOptions);
        console.log(`[Payment Refunded] Razorpay refund ID: ${refund.id} generated for Payment ID: ${razorpayPaymentId}`);

        transaction.transactionStatus = "refunded";
        await transaction.save();

        return {
            status: "refunded",
            refundId: refund.id,
            amount: refund.amount / 100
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
