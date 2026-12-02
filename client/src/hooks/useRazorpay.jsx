import { useState } from "react";
import axios from "axios";
import { serverUrl } from "../App";

export default function useRazorpay() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const loadRazorpayScript = () => {
        return new Promise((resolve) => {
            if (window.Razorpay) {
                resolve(true);
                return;
            }
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.async = true;
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    const verifyWithRetry = async (payload, retries = 3, delay = 1000) => {
        try {
            const response = await axios.post(
                `${serverUrl}/api/payment/verify`,
                payload,
                { withCredentials: true }
            );
            return response.data;
        } catch (err) {
            const status = err.response?.status;
            const shouldRetry = !status || status >= 500;
            if (shouldRetry && retries > 0) {
                console.warn(`Verification failed, retrying in ${delay}ms... (${retries} retries left)`);
                await new Promise((resolve) => setTimeout(resolve, delay));
                return verifyWithRetry(payload, retries - 1, delay * 2);
            }
            throw err;
        }
    };

    const openCheckout = async ({ planKey, userData, onSuccess, onFailure, onCancel }) => {
        setLoading(true);
        setError(null);

        try {
            // 1. Load Razorpay script
            const isScriptLoaded = await loadRazorpayScript();
            if (!isScriptLoaded) {
                throw new Error("Failed to load Razorpay SDK. Please check your internet connection.");
            }

            // 2. Request backend to create Razorpay Order
            const orderResponse = await axios.post(
                `${serverUrl}/api/payment/create-order`,
                { planKey },
                { withCredentials: true }
            );
            const order = orderResponse.data;

            // 3. Define Razorpay options
            const options = {
                key: import.meta.env.VITE_RAZORPAY_KEY_ID,
                amount: order.amount,
                currency: order.currency,
                name: "PageMint",
                description: `Upgrade to ${planKey.toUpperCase()} Plan`,
                order_id: order.id,
                prefill: {
                    name: userData?.name || "",
                    email: userData?.email || "",
                },
                theme: {
                    color: "#6366f1" // matches the indigo theme
                },
                handler: async function (response) {
                    setLoading(true);
                    try {
                        const verifyPayload = {
                            razorpayOrderId: response.razorpay_order_id,
                            razorpayPaymentId: response.razorpay_payment_id,
                            razorpaySignature: response.razorpay_signature
                        };
                        
                        // Verify signature with 3-times retry backoff
                        const verificationData = await verifyWithRetry(verifyPayload, 3, 1000);
                        setLoading(false);
                        if (onSuccess) {
                            onSuccess(verificationData);
                        }
                    } catch (verifyErr) {
                        setLoading(false);
                        const errMsg = verifyErr.response?.data?.message || "Payment verification failed.";
                        setError(errMsg);
                        if (onFailure) {
                            onFailure(errMsg);
                        }
                    }
                },
                modal: {
                    ondismiss: function () {
                        setLoading(false);
                        if (onCancel) {
                            onCancel("Payment cancelled by user.");
                        }
                    }
                }
            };

            // 4. Open Razorpay Checkout overlay
            const rzp = new window.Razorpay(options);
            rzp.open();

        } catch (err) {
            setLoading(false);
            const errMsg = err.response?.data?.message || err.message || "Failed to initiate payment.";
            setError(errMsg);
            if (onFailure) {
                onFailure(errMsg);
            }
        }
    };

    return {
        openCheckout,
        loading,
        error
    };
}
