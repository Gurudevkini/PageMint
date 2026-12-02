import express from "express"
import dotenv from "dotenv"
dotenv.config()
import connectDb from "./config/db.js"
import authRouter from "./routes/auth.routes.js"
import cookieParser from "cookie-parser"
import cors from "cors"
import userRouter from "./routes/user.routes.js"
import websiteRouter from "./routes/website.routes.js"
import paymentRouter from "./routes/payment.routes.js"
import { handleWebhook as razorpayWebhook } from "./controllers/payment.controller.js"

const app=express()

app.post("/api/payment/webhook",express.raw({type:"application/json"}),razorpayWebhook)
const port=process.env.PORT || 5000
app.use(express.json())
app.use(cookieParser())
const parseOrigins = (value) =>
    (value || "")
        .split(",")
        .map((origin) => origin.replace(/['"]/g, "").trim().replace(/\/$/, ""))
        .filter(Boolean);

const isProduction =
    process.env.NODE_ENV === "production" ||
    (process.env.NODE_ENV !== "development" &&
        Boolean(process.env.FRONTEND_URL) &&
        !process.env.FRONTEND_URL.includes("localhost"));

const configuredOrigins = [
    ...parseOrigins(process.env.FRONTEND_URL),
    ...parseOrigins(process.env.ALLOWED_ORIGINS),
];

const devOrigins = isProduction
    ? []
    : ["http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173", "http://127.0.0.1:5174"];

const allowedOrigins = new Set([...configuredOrigins, ...devOrigins]);
const localhostOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin) || (!isProduction && localhostOriginPattern.test(origin))) {
            return callback(null, true);
        }
        return callback(new Error("Not allowed by CORS"));
    },
    credentials: true
}))
app.use("/api/auth",authRouter)
app.use("/api/user",userRouter)
app.use("/api/website",websiteRouter)
app.use("/api/payment",paymentRouter)

app.use((err, req, res, next) => {
    if (err?.message === "Not allowed by CORS") {
        return res.status(403).json({ message: "Not allowed by CORS" });
    }
    return next(err);
});


app.listen(port,()=>{
    console.log("server started")
    connectDb()
})