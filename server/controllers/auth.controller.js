import User from "../models/user.model.js";
import jwt from "jsonwebtoken";
import { verifyFirebaseIdToken } from "../config/firebaseAdmin.js";

function isProductionEnv() {
    return (
        process.env.NODE_ENV === "production" ||
        (process.env.NODE_ENV !== "development" &&
            Boolean(process.env.FRONTEND_URL) &&
            !process.env.FRONTEND_URL.includes("localhost"))
    );
}

function getAuthCookieOptions() {
    const isProd = isProductionEnv();
    return {
        httpOnly: true,
        secure: Boolean(isProd),
        sameSite: isProd ? "none" : "lax",
    };
}

export const googleAuth = async (req, res) => {
    try {
        const bearerHeader = req.headers.authorization;
        const bearerToken =
            typeof bearerHeader === "string" && bearerHeader.startsWith("Bearer ")
                ? bearerHeader.slice(7).trim()
                : null;
        const idToken =
            typeof req.body?.idToken === "string" && req.body.idToken.trim()
                ? req.body.idToken.trim()
                : bearerToken;

        if (!idToken) {
            return res.status(400).json({ message: "Firebase ID token is required" });
        }

        let decodedToken;
        try {
            decodedToken = await verifyFirebaseIdToken(idToken);
        } catch (verifyError) {
            if (verifyError.code === "FIREBASE_NOT_CONFIGURED") {
                console.error("Firebase Admin configuration error:", verifyError.message);
                return res.status(500).json({ message: "Authentication service is not configured" });
            }
            console.warn("Firebase ID token verification failed:", verifyError.code || verifyError.message);
            return res.status(401).json({ message: "Invalid or expired Firebase ID token" });
        }

        if (!decodedToken?.uid) {
            return res.status(401).json({ message: "Invalid Firebase user identity" });
        }

        if (decodedToken.email && decodedToken.email_verified === false) {
            return res.status(401).json({ message: "Verified email is required" });
        }

        const email =
            decodedToken.email ||
            decodedToken.firebase?.identities?.email?.[0] ||
            `${decodedToken.uid}@no-email.google.com`;

        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET environment variable is missing");
            return res.status(500).json({ message: "Authentication service is not configured" });
        }

        const name = decodedToken.name || email.split("@")[0] || "User";
        const avatar = decodedToken.picture;

        let user = await User.findOne({ email });
        if (!user) {
            user = await User.create({ name, email, avatar });
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

        res.cookie("token", token, {
            ...getAuthCookieOptions(),
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        return res.status(200).json(user);
    } catch (error) {
        console.error("Google auth error:", error);
        return res.status(500).json({ message: "Authentication failed" });
    }
};

export const logOut = async (req, res) => {
    try {
        res.clearCookie("token", getAuthCookieOptions());
        return res.status(200).json({ message: "log out successfully" });
    } catch (error) {
        console.error("Logout error:", error);
        return res.status(500).json({ message: "Logout failed" });
    }
};