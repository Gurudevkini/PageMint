import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    razorpayOrderId: {
        type: String,
        required: true,
        unique: true
    },
    razorpayPaymentId: {
        type: String,
        unique: true,
        sparse: true
    },
    razorpaySignature: {
        type: String
    },
    paymentMethod: {
        type: String
    },
    bank: {
        type: String
    },
    wallet: {
        type: String
    },
    vpa: {
        type: String
    },
    email: {
        type: String
    },
    contact: {
        type: String
    },
    currency: {
        type: String,
        default: "INR"
    },
    amount: {
        type: Number,
        required: true
    },
    fee: {
        type: Number
    },
    tax: {
        type: Number
    },
    captured: {
        type: Boolean,
        default: false
    },
    notes: {
        type: Map,
        of: String
    },
    transactionStatus: {
        type: String,
        enum: ["pending", "success", "failed", "refund_pending", "refunded"],
        default: "pending"
    },
    refundId: {
        type: String
    },
    refundedAt: {
        type: Date
    },
    subscriptionPlan: {
        type: String,
        enum: ["free", "pro", "enterprise"],
        required: true
    },
    purchaseDate: {
        type: Date
    },
    expiryDate: {
        type: Date
    }
}, { timestamps: true });



const Transaction = mongoose.model("Transaction", transactionSchema);
export default Transaction;
