import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

const isAuth = async (req, res, next) => {
    try {
        const token = req.cookies?.token;
        if (!token || typeof token !== "string") {
            return res.status(401).json({ message: "Authentication required" });
        }

        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET environment variable is missing");
            return res.status(500).json({ message: "Authentication service is not configured" });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch {
            return res.status(401).json({ message: "Invalid or expired token" });
        }

        if (!decoded?.id) {
            return res.status(401).json({ message: "Invalid token payload" });
        }

        const user = await User.findById(decoded.id);
        if (!user) {
            return res.status(401).json({ message: "Session is no longer valid" });
        }

        req.user = user;
        return next();
    } catch (error) {
        console.error("Auth middleware error:", error);
        return res.status(500).json({ message: "Authentication check failed" });
    }
};

export default isAuth;
