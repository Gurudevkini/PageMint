import express from "express";
import isAuth from "../middlewares/isAuth.js";
import {
    createOrder,
    verifyPayment,
    refundPayment,
    getPaymentHistory
} from "../controllers/payment.controller.js";

const paymentRouter = express.Router();

// Protected routes (requires user login context)
paymentRouter.post("/create-order", isAuth, createOrder);
paymentRouter.post("/verify", isAuth, verifyPayment);
paymentRouter.post("/refund", isAuth, refundPayment);
paymentRouter.get("/history", isAuth, getPaymentHistory);

export default paymentRouter;
