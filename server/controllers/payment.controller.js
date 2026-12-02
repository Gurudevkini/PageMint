import PaymentService from "../services/payment.service.js";

function handleControllerError(res, error, context, fallbackMessage) {
    const statusCode = error?.statusCode || 500;
    console.error(`[Controller Error] ${context}: ${error?.message || error}`);
    return res.status(statusCode).json({
        message: statusCode >= 500 ? fallbackMessage : (error?.message || fallbackMessage)
    });
}

export const createOrder = async (req, res) => {
    try {
        const { planKey } = req.body;
        if (!planKey || typeof planKey !== "string") {
            return res.status(400).json({ message: "planKey is required" });
        }

        const orderData = await PaymentService.createOrder(req.user._id, planKey);
        return res.status(201).json(orderData);
    } catch (error) {
        return handleControllerError(res, error, "createOrder", "Failed to create order");
    }
};

export const verifyPayment = async (req, res) => {
    try {
        const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

        if (
            typeof razorpayOrderId !== "string" || !razorpayOrderId.trim() ||
            typeof razorpayPaymentId !== "string" || !razorpayPaymentId.trim() ||
            typeof razorpaySignature !== "string" || !razorpaySignature.trim()
        ) {
            return res.status(400).json({
                message: "razorpayOrderId, razorpayPaymentId, and razorpaySignature are required"
            });
        }

        const verificationResult = await PaymentService.verifyPayment(req.user._id, {
            razorpayOrderId: razorpayOrderId.trim(),
            razorpayPaymentId: razorpayPaymentId.trim(),
            razorpaySignature: razorpaySignature.trim()
        });

        return res.status(200).json(verificationResult);
    } catch (error) {
        return handleControllerError(res, error, "verifyPayment", "Payment verification failed");
    }
};

export const handleWebhook = async (req, res) => {
    try {
        const signature = req.headers["x-razorpay-signature"];
        if (typeof signature !== "string" || !signature.trim()) {
            return res.status(400).json({ message: "x-razorpay-signature header is missing" });
        }

        const result = await PaymentService.processWebhook(req.body, signature.trim());
        return res.status(200).json(result);
    } catch (error) {
        return handleControllerError(res, error, "handleWebhook", "Webhook processing failed");
    }
};

export const refundPayment = async (req, res) => {
    return res.status(403).json({
        message: "Self-service refunds are disabled. Administrator authorization is required."
    });
};

export const getPaymentHistory = async (req, res) => {
    try {
        const history = await PaymentService.getUserHistory(req.user._id);
        return res.status(200).json(history);
    } catch (error) {
        return handleControllerError(res, error, "getPaymentHistory", "Failed to fetch payment history");
    }
};
