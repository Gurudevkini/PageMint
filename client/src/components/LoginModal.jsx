import React from 'react'
import { AnimatePresence, motion } from "motion/react"
import { X } from 'lucide-react'
import { signInWithPopup } from 'firebase/auth'
import { auth, provider } from '../firebase'
import axios from "axios"
import { serverUrl } from '../App'
import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { setUserData } from '../redux/userSlice'
function LoginModal({ open, onClose }) {
const [isLoading, setIsLoading] = useState(false)
const dispatch=useDispatch()
    const handleGoogleAuth=async ()=>{
        if (isLoading) return;
        setIsLoading(true);
        try {
            const result=await signInWithPopup(auth,provider)
            
            // Robust fallbacks for email, name, and avatar from Firebase providerData
            const email = result.user.email || result.user.providerData?.[0]?.email || result.user.providerData?.find(p => p.email)?.email || `${result.user.uid}@no-email.google.com`;
            const name = result.user.displayName || result.user.providerData?.[0]?.displayName || "User";
            const avatar = result.user.photoURL || result.user.providerData?.[0]?.photoURL;

            const {data}=await axios.post(`${serverUrl}/api/auth/google`,{
                name,
                email,
                avatar
            },{withCredentials:true})
            dispatch(setUserData(data))
            onClose()
        } catch (error) {
            console.error("Auth error details:", error)
            if (error.code === 'auth/popup-closed-by-user') {
                return; // Silently ignore if user just closed the popup
            }
            alert(`Authentication failed! Error: ${error.response?.data?.message || error.message}`);
        } finally {
            setIsLoading(false);
        }
    }

    const handleBypassAuth = async () => {
        if (isLoading) return;
        setIsLoading(true);
        try {
            const {data} = await axios.post(`${serverUrl}/api/auth/google`,{
                name: "Test User",
                email: "test@example.com",
                avatar: "https://ui-avatars.com/api/?name=Test+User"
            },{withCredentials:true})
            dispatch(setUserData(data))
            onClose()
        } catch (error) {
            console.error("Bypass Auth error:", error)
            alert(`Bypass Auth failed! Error: ${error.response?.data?.message || error.message}`);
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <AnimatePresence>
            {open &&
                <motion.div
                    className="fixed inset-0 z-100 flex items-center justify-center bg-black/80 backdrop-blur-xl px-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                >

                    <motion.div
                        initial={{ scale: 0.88, opacity: 0, y: 60 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 40 }}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                        className="relative w-full max-w-md p-[1px] rounded-3xl bg-gradient-to-br from-purple-500/40 via-blue-500/30 to-transparent"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className='relative rounded-3xl bg-[#0b0b0b] border border-white/10 shadow-[0_30px_120px_rgba(0,0,0,0.8)] overflow-hidden' >
                            <motion.div
                                animate={{ opacity: [0.25, 0.4, 0.25] }}
                                transition={{ duration: 6, repeat: Infinity }}
                                className="absolute -top-32 -left-32 w-80 h-80 bg-purple-500/30 blur-[140px]"
                            />
                            <motion.div
                                animate={{ opacity: [0.2, 0.35, 0.2] }}
                                transition={{ duration: 6, repeat: Infinity, delay: 2 }}
                                className="absolute -bottom-32 -right-32 w-80 h-80 bg-blue-500/25 blur-[140px]"
                            />

                            <button
                                className='absolute top-5 right-5 z-20 p-1.5 rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition cursor-pointer'
                                onClick={onClose}
                            >
                                <X size={16} />
                            </button>


                            <div className='relative px-8 pt-14 pb-10 text-center flex flex-col items-center'>
                                <h1 className='inline-block mb-6 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-300 font-medium tracking-wide'> AI-powered website builder </h1>
                                <h2 className='text-3xl font-bold leading-tight mb-3 tracking-tight'>
                                    <span>Welcome to</span> <span className='bg-linear-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent font-extrabold'>PageMint</span>
                                </h2>
                                <p className='text-sm text-zinc-400 mb-8 max-w-xs leading-relaxed'>Sign in to start creating beautiful AI-generated websites.</p>

                                <motion.button
                                    whileHover={!isLoading ? { scale: 1.04 } : {}}
                                    whileTap={!isLoading ? { scale: 0.96 } : {}}
                                    onClick={handleGoogleAuth}
                                    disabled={isLoading}
                                    className={`group relative w-full h-13 rounded-xl bg-white text-black font-semibold shadow-xl overflow-hidden ${isLoading ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                                >

                                    <div className='relative flex items-center justify-center gap-3'>
                                        {isLoading ? (
                                            <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                                        ) : (
                                            <img src="https://www.svgrepo.com/show/303108/google-icon-logo.svg" alt="" className='h-5 w-5' />
                                        )}
                                        {isLoading ? 'Signing in...' : 'Continue with Google'}
                                    </div>

                                </motion.button>

                                {process.env.NODE_ENV === 'development' && (
                                    <motion.button
                                        whileHover={!isLoading ? { scale: 1.04 } : {}}
                                        whileTap={!isLoading ? { scale: 0.96 } : {}}
                                        onClick={handleBypassAuth}
                                        disabled={isLoading}
                                        className={`mt-4 group relative w-full h-13 rounded-xl bg-emerald-500/10 text-emerald-400 font-semibold shadow-xl overflow-hidden border border-emerald-500/20 ${isLoading ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer hover:bg-emerald-500/20'}`}
                                    >
                                        Bypass Login (Dev Mode)
                                    </motion.button>
                                )}

                                <div className='flex items-center gap-4 my-10'>
                                    <div className='h-px flex-1 bg-white/10' />
                                    <span className='text-xs text-zinc-500 tracking-wide'>Secure Login</span>
                                    <div className='h-px flex-1 bg-white/10' />
                                </div>

                                <p className='text-xs text-zinc-500 leading-relaxed'>
                                    By continuing, you agree to our{" "}
                                    <span className="underline cursor-pointer hover:text-zinc-300">
                                        Terms of Service
                                    </span>{" "}
                                    and{" "}
                                    <span className="underline cursor-pointer hover:text-zinc-300">
                                        Privacy Policy
                                    </span>.
                                </p>

                            </div>


                        </div>
                    </motion.div>

                </motion.div>}
        </AnimatePresence>
    )
}

export default LoginModal
