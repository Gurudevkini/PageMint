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
const frontendUrl = process.env.FRONTEND_URL 
    ? process.env.FRONTEND_URL.replace(/['"]/g, "").trim().replace(/\/$/, "") 
    : "http://localhost:5173";

const allowedOrigins = [
    frontendUrl,
    "http://localhost:5173",
    "http://localhost:5174"
];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.indexOf(origin) !== -1 || origin.startsWith("http://localhost:") || origin.endsWith(".vercel.app")) {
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


app.listen(port,()=>{
    console.log("server started")
    connectDb()
})