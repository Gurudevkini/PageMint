import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from "motion/react"
import LoginModal from '../components/LoginModal'
import { useDispatch, useSelector } from 'react-redux'
import { Coins, Zap, Paintbrush, Smartphone, CreditCard, Rocket, ArrowRight, Check } from "lucide-react"
import { serverUrl } from '../App'
import axios from 'axios'
import { setUserData } from '../redux/userSlice'
import { useNavigate } from 'react-router-dom'

function Home() {
    const [openLogin, setOpenLogin] = useState(false)
    const { userData } = useSelector(state => state.user)
    const [openProfile, setOpenProfile] = useState(false)
    const [websites, setWebsites] = useState(null)
    const dispatch = useDispatch()
    const navigate = useNavigate()

    const features = [
        { icon: Zap, title: "Lightning Fast", desc: "Generate complete websites within a few minutes." },
        { icon: Paintbrush, title: "Beautiful Designs", desc: "Professionally designed layouts powered by AI." },
        { icon: Smartphone, title: "Fully Responsive", desc: "Looks perfect on desktop, tablet, and mobile." },
        { icon: CreditCard, title: "Customizable Pages", desc: "Easily adjust layouts, text, and media to fit your brand." },
        { icon: Rocket, title: "One Click Deployment", desc: "Publish your website instantly." },
    ]

    const steps = [
        { num: "01", title: "Describe your website", desc: "Type in what you want your website to do and look like in plain English." },
        { num: "02", title: "AI designs & generates", desc: "PageMint's advanced model writes clean code and adds interactions." },
        { num: "03", title: "Customize if needed", desc: "Fine-tune your layout, styling, and content in the visual editor." },
        { num: "04", title: "Publish instantly", desc: "Deploy your creation to the web with a single click." }
    ]

    const handleLogOut = async () => {
        try {
            await axios.get(`${serverUrl}/api/auth/logout`, { withCredentials: true })
            dispatch(setUserData(null))
            setOpenProfile(false)
        } catch (error) {
            console.log(error)
        }
    }

    useEffect(() => {
        if (!userData) return;
        const handleGetAllWebsites = async () => {
            try {
                const result = await axios.get(`${serverUrl}/api/website/get-all`, { withCredentials: true })
                setWebsites(result.data || [])
            } catch (error) {
                console.log(error)
            }
        }
        handleGetAllWebsites()
    }, [userData])

    const handleScrollToFeatures = (e) => {
        e.preventDefault()
        const el = document.getElementById('features')
        if (el) {
            el.scrollIntoView({ behavior: 'smooth' })
        }
    }

    return (
        <div className='relative min-h-screen bg-[#040404] text-white overflow-x-hidden font-sans selection:bg-emerald-500/30 selection:text-emerald-200'>
            {/* Ambient Background Glows */}
            <div className='absolute inset-0 pointer-events-none overflow-hidden'>
                <div className='absolute -top-40 left-1/4 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[140px]' />
                <div className='absolute top-1/3 -right-40 w-[500px] h-[500px] bg-teal-500/5 rounded-full blur-[130px]' />
                <div className='absolute bottom-10 left-10 w-[500px] h-[500px] bg-emerald-600/5 rounded-full blur-[140px]' />
            </div>

            {/* Sticky Header Navbar */}
            <motion.div
                initial={{ y: -40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className='fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-[#040404]/60 border-b border-white/5'
            >
                <div className='max-w-7xl mx-auto px-6 py-4 flex justify-between items-center'>
                    <div className='flex items-center gap-2 cursor-pointer' onClick={() => navigate("/")}>
                        <span className='w-6 h-6 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center font-bold text-black text-sm shadow-lg shadow-emerald-500/20'>P</span>
                        <span className='text-xl font-bold bg-gradient-to-r from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent tracking-tight'>PageMint</span>
                    </div>

                    {/* Navigation Menu */}
                    <div className='hidden md:flex items-center gap-8'>
                        <a href='#features' onClick={handleScrollToFeatures} className='text-sm text-zinc-400 hover:text-white transition duration-200'>
                            Features
                        </a>
                        <span onClick={() => navigate("/pricing")} className='text-sm text-zinc-400 hover:text-white cursor-pointer transition duration-200'>
                            Pricing
                        </span>
                        <a href='#features' onClick={handleScrollToFeatures} className='text-sm text-zinc-400 hover:text-white transition duration-200'>
                            Templates
                        </a>
                        <span 
                            onClick={() => userData ? navigate("/dashboard") : setOpenLogin(true)} 
                            className='text-sm text-zinc-400 hover:text-white cursor-pointer transition duration-200'
                        >
                            Dashboard
                        </span>
                    </div>

                    <div className='flex items-center gap-4'>
                        {userData && (
                            <div className='flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm cursor-pointer hover:bg-white/10 transition' onClick={() => navigate("/pricing")}>
                                <Coins size={14} className='text-yellow-400' />
                                <span className='text-zinc-300 font-medium'>AI Credits</span>
                                <span className='font-semibold text-emerald-400'>{userData.credits}</span>
                                <span className='font-bold text-zinc-500'>+</span>
                            </div>
                        )}

                        {!userData ? (
                            <button 
                                className='px-5 py-2 rounded-xl bg-white text-black font-semibold hover:bg-zinc-200 text-sm shadow-md transition duration-200 cursor-pointer'
                                onClick={() => setOpenLogin(true)}
                            >
                                Get Started
                            </button>
                        ) : (
                            <div className='relative'>
                                <button className='flex items-center hover:opacity-80 transition cursor-pointer' onClick={() => setOpenProfile(!openProfile)}>
                                    <img src={userData?.avatar || `https://ui-avatars.com/api/?name=${userData.name}`} alt="" referrerPolicy='no-referrer' className='w-9 h-9 rounded-full border border-white/20 object-cover shadow-inner' />
                                </button>
                                <AnimatePresence>
                                    {openProfile && (
                                        <>
                                            <div className='fixed inset-0 z-40' onClick={() => setOpenProfile(false)} />
                                            <motion.div
                                                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                                transition={{ duration: 0.15 }}
                                                className="absolute right-0 mt-3 w-60 z-50 rounded-xl bg-[#0b0b0b] border border-white/10 shadow-2xl overflow-hidden"
                                            >
                                                <div className='px-4 py-3 border-b border-white/5 bg-white/2'>
                                                    <p className='text-sm font-semibold truncate'>{userData.name}</p>
                                                    <p className='text-xs text-zinc-500 truncate'>{userData.email}</p>
                                                </div>

                                                <button className='md:hidden w-full px-4 py-3 flex items-center gap-2 text-sm border-b border-white/5 hover:bg-white/5 transition text-left cursor-pointer' onClick={() => { setOpenProfile(false); navigate("/pricing"); }}>
                                                    <Coins size={14} className='text-yellow-400' />
                                                    <span className='text-zinc-300'>AI Credits</span>
                                                    <span className='font-semibold text-emerald-400'>{userData.credits}</span>
                                                </button>

                                                <button className='w-full px-4 py-3 text-left text-sm hover:bg-white/5 transition cursor-pointer' onClick={() => { setOpenProfile(false); navigate("/dashboard"); }}>Dashboard</button>
                                                <button className='w-full px-4 py-3 text-left text-sm text-red-400 hover:bg-red-500/10 hover:bg-white/5 transition cursor-pointer' onClick={handleLogOut}>Logout</button>
                                            </motion.div>
                                        </>
                                    )}
                                </AnimatePresence>
                            </div>
                        )}
                    </div>
                </div>
            </motion.div>

            {/* Hero Section */}
            <section className='relative pt-44 pb-32 px-6 text-center max-w-5xl mx-auto'>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                >
                    <span className='inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-400 tracking-wide mb-8 animate-pulse'>
                        ⚡ Reimagined AI Generation
                    </span>
                </motion.div>

                <motion.h1
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.1 }}
                    className="text-5xl md:text-7xl font-extrabold tracking-tight leading-[1.1] mb-6"
                >
                    Build Stunning Websites <br />
                    <span className='bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 bg-clip-text text-transparent font-black shadow-sm'>
                        with AI in Minutes
                    </span>
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className='max-w-2xl mx-auto text-zinc-400 text-lg md:text-xl leading-relaxed mb-12'
                >
                    Describe your idea and let PageMint instantly generate a modern, responsive website—no coding required.
                </motion.p>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.3 }}
                    className="flex flex-col sm:flex-row gap-4 justify-center items-center"
                >
                    <button 
                        className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white text-black font-bold hover:bg-zinc-200 transition duration-200 shadow-lg shadow-white/5 cursor-pointer flex items-center justify-center gap-2 text-base"
                        onClick={() => userData ? navigate("/dashboard") : setOpenLogin(true)}
                    >
                        {userData ? "Open Dashboard" : "Start Building Free"}
                        <ArrowRight size={16} />
                    </button>
                    <button 
                        className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white/5 text-zinc-300 font-semibold border border-white/10 hover:bg-white/10 hover:text-white transition duration-200 cursor-pointer text-base"
                        onClick={handleScrollToFeatures}
                    >
                        View Demo
                    </button>
                </motion.div>
            </section>

            {/* Features Grid Section */}
            <section id="features" className='max-w-7xl mx-auto px-6 py-24 border-t border-white/5 relative z-10 scroll-mt-20'>
                <div className='text-center mb-16'>
                    <h2 className='text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3'>Features</h2>
                    <h3 className='text-3xl md:text-4xl font-extrabold tracking-tight'>Designed for high speed and precision</h3>
                    <p className='text-zinc-400 mt-3 max-w-xl mx-auto text-sm md:text-base'>Everything you need to launch a beautiful website powered by modern AI.</p>
                </div>

                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8'>
                    {features.map((f, i) => {
                        const Icon = f.icon
                        return (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: "-100px" }}
                                transition={{ duration: 0.5, delay: i * 0.05 }}
                                whileHover={{ y: -6, borderColor: "rgba(16, 185, 129, 0.3)" }}
                                className="rounded-2xl bg-white/[0.02] border border-white/5 p-8 hover:bg-white/[0.04] transition duration-300 flex flex-col group"
                            >
                                <div className='w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-6 group-hover:scale-110 transition duration-300'>
                                    <Icon className='text-emerald-400' size={22} />
                                </div>
                                <h4 className='text-xl font-bold mb-3 tracking-tight'>{f.title}</h4>
                                <p className='text-sm text-zinc-400 leading-relaxed'>{f.desc}</p>
                            </motion.div>
                        )
                    })}
                </div>
            </section>

            {/* How It Works Section */}
            <section className='max-w-7xl mx-auto px-6 py-24 border-t border-white/5 relative z-10'>
                <div className='text-center mb-20'>
                    <h2 className='text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3'>Workflow</h2>
                    <h3 className='text-3xl md:text-4xl font-extrabold tracking-tight'>How PageMint Works</h3>
                    <p className='text-zinc-400 mt-3 max-w-xl mx-auto text-sm md:text-base'>From concept to deployment in four simple, automated steps.</p>
                </div>

                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative'>
                    {/* Horizontal Connector Line for Large Screens */}
                    <div className='hidden lg:block absolute top-[44px] left-[15%] right-[15%] h-[1px] bg-gradient-to-r from-emerald-500/30 via-teal-500/20 to-emerald-500/5 z-0' />
                    
                    {steps.map((s, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-100px" }}
                            transition={{ duration: 0.5, delay: i * 0.08 }}
                            className="relative flex flex-col items-center lg:items-start text-center lg:text-left z-10 bg-[#040404] p-4 rounded-2xl"
                        >
                            <div className='w-14 h-14 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center font-bold text-emerald-400 shadow-lg text-lg mb-6 ring-4 ring-[#040404] font-mono'>
                                {s.num}
                            </div>
                            <h4 className='text-lg font-bold mb-3 tracking-tight'>{s.title}</h4>
                            <p className='text-sm text-zinc-400 leading-relaxed'>{s.desc}</p>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* Dashboard / Creations Section (If logged in) */}
            {userData && websites?.length > 0 && (
                <section className='max-w-7xl mx-auto px-6 py-24 border-t border-white/5 relative z-10'>
                    <div className='flex justify-between items-center mb-8'>
                        <h3 className='text-2xl font-bold tracking-tight'>Your Creations</h3>
                        <button 
                            className='text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer transition'
                            onClick={() => navigate("/dashboard")}
                        >
                            View All <ArrowRight size={14} />
                        </button>
                    </div>

                    <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
                        {websites.slice(0, 3).map((w) => (
                            <motion.div
                                key={w._id}
                                whileHover={{ y: -6 }}
                                onClick={() => navigate(`/editor/${w._id}`)}
                                className="cursor-pointer rounded-2xl bg-white/[0.02] border border-white/5 overflow-hidden hover:bg-white/[0.04] hover:border-white/10 transition flex flex-col group shadow-xl"
                            >
                                <div className='h-44 bg-black relative overflow-hidden'>
                                    <iframe
                                        srcDoc={w.latestCode}
                                        title={w.title}
                                        className='w-[140%] h-[140%] scale-[0.72] origin-top-left pointer-events-none bg-white'
                                    />
                                    <div className='absolute inset-0 bg-gradient-to-t from-[#040404] to-transparent opacity-40 group-hover:opacity-20 transition duration-300' />
                                </div>
                                <div className='p-5 flex-1 flex flex-col justify-between'>
                                    <div>
                                        <h3 className='text-base font-bold line-clamp-1 mb-2 tracking-tight group-hover:text-emerald-400 transition'>{w.title}</h3>
                                        <p className='text-xs text-zinc-500'>
                                            Last Updated {new Date(w.updatedAt).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </section>
            )}

            {/* Empty Creations State (Logged in but 0 creations) */}
            {userData && websites?.length === 0 && (
                <section className='max-w-4xl mx-auto px-6 py-24 border-t border-white/5 relative z-10'>
                    <div className='text-center p-12 rounded-3xl bg-white/[0.01] border border-white/5 backdrop-blur-sm'>
                        <div className='w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-6'>
                            <Paintbrush className='text-zinc-500' size={24} />
                        </div>
                        <h3 className='text-2xl font-bold mb-3 tracking-tight'>Your Creations</h3>
                        <p className='text-zinc-400 text-sm max-w-md mx-auto leading-relaxed mb-8'>
                            You haven't created any websites yet. Click "Create Website" to build your first AI-powered website.
                        </p>
                        <button 
                            className="px-6 py-3 rounded-xl bg-white text-black font-bold hover:bg-zinc-200 transition duration-200 cursor-pointer inline-flex items-center gap-2"
                            onClick={() => navigate("/generate")}
                        >
                            Create Website
                            <ArrowRight size={16} />
                        </button>
                    </div>
                </section>
            )}

            {/* Footer */}
            <footer className='border-t border-white/5 bg-black/40 py-12 relative z-10 text-center'>
                <div className='max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6'>
                    <div className='flex items-center gap-2'>
                        <span className='w-5 h-5 rounded-md bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center font-bold text-black text-xs'>P</span>
                        <span className='font-extrabold tracking-tight text-white'>PageMint</span>
                    </div>

                    <div className='text-sm text-zinc-500 font-medium'>
                        Build smarter. Launch faster. <span className='text-emerald-400/80 mx-2'>•</span> Powered by AI.
                    </div>

                    <div className='text-xs text-zinc-600'>
                        @2026 Gurudevkini All right reserved
                    </div>
                </div>
            </footer>

            {openLogin && <LoginModal open={openLogin} onClose={() => setOpenLogin(false)} />}
        </div>
    )
}

export default Home
