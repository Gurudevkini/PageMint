import { ArrowLeft, Check, Coins } from 'lucide-react';
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom';

import { motion } from "motion/react"
import { useSelector, useDispatch } from 'react-redux';
import axios from 'axios';
import { serverUrl } from '../App';
import useRazorpay from '../hooks/useRazorpay';
import { setUserData } from '../redux/userSlice';
const plans = [
    {
        key: "free",
        name: "Free",
        price: "₹0",
        credits: 100,
        description: "Perfect to explore PageMint",
        features: [
            "AI website generation",
            "Responsive HTML output",
            "Basic animations",
        ],
        popular: false,
        button: "Get Started",
    },
    {
        key: "pro",
        name: "Pro",
        price: "₹499",
        credits: 500,
        description: "For serious creators & freelancers",
        features: [
            "Everything in Free",
            "Faster generation",
            "Edit & regenerate",
        ],
        popular: true,
        button: "Upgrade to Pro",
    },
    {
        key: "enterprise",
        name: "Enterprise",
        price: "₹1499",
        credits: 1000,
        description: "For teams & power users",
        features: [
            "Unlimited iterations",
            "Highest priority",
            "Team collaboration",
            "Dedicated support",
        ],
        popular: false,
        button: "Contact Sales",
    },
];
function Pricing() {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const {userData}=useSelector(state=>state.user)
    const [loading,setLoading]=useState(null)
    const [paymentError,setPaymentError] = useState("")
    const { openCheckout } = useRazorpay()

    const handleBuy=async (planKey)=>{
        if(!userData){
            navigate("/")
            return
        }
        if(planKey=="free"){
            navigate("/dashboard")
            return
        }
        
        setLoading(planKey)
        setPaymentError("")

        await openCheckout({
            planKey,
            userData,
            onSuccess: async () => {
                try {
                    const userRes = await axios.get(`${serverUrl}/api/user/me`, { withCredentials: true })
                    dispatch(setUserData(userRes.data))
                    setLoading(null)
                    navigate("/dashboard")
                } catch (err) {
                    console.error("Failed to refresh user credentials after verification:", err)
                    setLoading(null)
                    navigate("/dashboard")
                }
            },
            onFailure: (errMsg) => {
                setLoading(null)
                setPaymentError(errMsg)
            },
            onCancel: (cancelMsg) => {
                setLoading(null)
                setPaymentError(cancelMsg)
            }
        })
    }
    return (
        <div className='relative min-h-screen overflow-hidden bg-[#050505] text-white px-6 pt-16 pb-24'>

            <div className='absolute inset-0 pointer-events-none'>
                <div className='absolute -top-40 -left-40 w-[500px] h-[500px] bg-indigo-600/20 rounded-full blur-[120px]' />
                <div className='absolute bottom-0 right-0 w-[400px] h-[400px] bg-purple-600/20 rounded-full blur-[120px]' />
            </div>

            <button className='relative z-10 mb-8 flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition cursor-pointer' onClick={() => navigate("/")}>
                <ArrowLeft size={16} />
                Back
            </button>
            <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative z-10 max-w-4xl mx-auto text-center mb-14"
            >
                <h1 className='text-4xl md:text-5xl font-bold mb-4'> Simple, transparent pricing</h1>
                <p className='text-zinc-400 text-lg'> Buy AI credits once. Build anytime.</p>
            </motion.div>

            {paymentError && (
                <div className="max-w-md mx-auto mb-10 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-200 text-sm flex items-center justify-between relative z-10">
                    <span>{paymentError}</span>
                    <button onClick={() => setPaymentError("")} className="p-1 hover:bg-white/10 rounded">✕</button>
                </div>
            )}

            <div className='relative z-10 max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8'>
                {plans.map((p, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.12 }}
                        whileHover={{ y: -14, scale: 1.03 }}
                        className={`relative rounded-3xl p-8 border backdrop-blur-xl transition-all duration-300
              ${p.popular
                                ? "border-emerald-500 bg-gradient-to-b from-emerald-500/10 to-transparent shadow-2xl shadow-emerald-500/5"
                                : "border-white/5 bg-white/[0.02] hover:border-emerald-500/30 hover:bg-white/[0.04]"
                            }`}
                    >
                        {p.popular && (
                            <span className='absolute top-5 right-5 px-3 py-1 text-xs rounded-full bg-emerald-500 text-black font-bold'>Most Popular</span>
                        )}

                        <h1 className='text-xl font-semibold mb-2'>{p.name}</h1>
                        <p className='text-zinc-400 text-sm mb-6'>{p.description}</p>
                        <div className='flex items-end gap-1 mb-4'>
                            <span className='text-4xl font-bold'>{p.price}</span>
                            <span className='text-sm text-zinc-400 mb-1'>/one-time</span>
                        </div>

                        <div className='flex items-center gap-2 mb-8'>
                            <Coins size={18} className='text-yellow-400' />
                            <span className='font-semibold'>{p.credits} AI Credits</span>
                        </div>

                        <ul className='space-y-3 mb-10'>
                            {p.features.map((f) => (
                                <li
                                    key={f}
                                    className='flex items-center gap-2 text-sm text-zinc-300'
                                >
                                    <Check size={16} className='text-green-400' />
                                    {f}
                                </li>
                            ))}
                        </ul>


                        <motion.button
                            whileTap={{ scale: 0.96 }}
                            disabled={loading}
                            onClick={()=>handleBuy(p.key)}
                            className={`w-full py-3 rounded-xl font-bold transition cursor-pointer
                              ${p.popular
                                    ? "bg-gradient-to-r from-emerald-400 to-teal-500 text-black font-extrabold shadow-md shadow-emerald-500/10 hover:opacity-90"
                                    : "bg-white/5 border border-white/10 hover:bg-white/10 text-white"
                                } disabled:opacity-60`}
                        >
                            {loading===p.key?"Redirecting...":p.button}


                        </motion.button>


                    </motion.div>
                ))}
            </div>


        </div>
    )
}

export default Pricing
