import mongoose from "mongoose"
import dns from "dns"

// Set custom DNS servers to bypass ISP blocks on MongoDB SRV records
dns.setServers(["8.8.8.8", "1.1.1.1"])

const connectDb=async ()=>{
    try {
        await mongoose.connect(process.env.MONGODB_URL)
        console.log("db connected")
    } catch (error) {
        console.error("❌ MongoDB connection error:", error.message || error)
    }
}

export default connectDb