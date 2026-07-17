import PaymentService from "../services/payment.service.js";

export const createOrder = async (req, res) => {
    try {
        const { planKey } = req.body;
        if (!planKey) {
            return res.status(400).json({ message: "planKey is required" });
        }

        const orderData = await PaymentService.createOrder(req.user._id, planKey);
        return res.status(201).json(orderData);
    } catch (error) {
        console.error(`[Controller Error] createOrder: ${error.message}`);
        return res.status(500).json({ message: error.message || "Failed to create order" });
    }
};

export const verifyPayment = async (req, res) => {
    try {
        const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

        if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
            return res.status(400).json({
                message: "razorpayOrderId, razorpayPaymentId, and razorpaySignature are required"
            });
        }

        const verificationResult = await PaymentService.verifyPayment(req.user._id, {
            razorpayOrderId,
            razorpayPaymentId,
            razorpaySignature
        });

        return res.status(200).json(verificationResult);
    } catch (error) {
        console.error(`[Controller Error] verifyPayment: ${error.message}`);
        return res.status(500).json({ message: error.message || "Payment verification failed" });
    }
};

export const handleWebhook = async (req, res) => {
    try {
        const signature = req.headers["x-razorpay-signature"];
        if (!signature) {
            return res.status(400).json({ message: "x-razorpay-signature header is missing" });
        }

        const result = await PaymentService.processWebhook(req.body, signature);
        return res.status(200).json(result);
    } catch (error) {
        console.error(`[Controller Error] handleWebhook: ${error.message}`);
        return res.status(500).json({ message: error.message || "Webhook processing failed" });
    }
};

export const refundPayment = async (req, res) => {
    try {
        const { razorpayPaymentId, amount } = req.body;
        if (!razorpayPaymentId) {
            return res.status(400).json({ message: "razorpayPaymentId is required" });
        }

        const result = await PaymentService.refundPayment(req.user._id, { razorpayPaymentId, amount });
        return res.status(200).json(result);
    } catch (error) {
        console.error(`[Controller Error] refundPayment: ${error.message}`);
        return res.status(500).json({ message: error.message || "Refund initiation failed" });
    }
};

export const getPaymentHistory = async (req, res) => {
    try {
        const history = await PaymentService.getUserHistory(req.user._id);
        return res.status(200).json(history);
    } catch (error) {
        console.error(`[Controller Error] getPaymentHistory: ${error.message}`);
        return res.status(500).json({ message: error.message || "Failed to fetch payment history" });
    }
};
