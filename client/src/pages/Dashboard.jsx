import { ArrowLeft, Check, Rocket, Share2, Paintbrush } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { motion } from "motion/react"
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { serverUrl } from '../App'
function Dashboard() {
    const { userData } = useSelector(state => state.user)
    const navigate = useNavigate()
    const [websites, setWebsites] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const [copiedId, setCopiedId] = useState(null)
    const handleDeploy = async (id) => {
        try {
            const result = await axios.get(`${serverUrl}/api/website/deploy/${id}`, { withCredentials: true })
            window.open(`${result.data.url}`, "_blank")
            setWebsites((prev) =>
        prev.map((w) =>
          w._id === id
            ? { ...w, deployed: true, deployUrl: result.data.url }
            : w
        )
      );
        } catch (error) {
            console.log(error)
        }
    }

    useEffect(() => {
        const handleGetAllWebsites = async () => {
            setLoading(true)
            try {

                const result = await axios.get(`${serverUrl}/api/website/get-all`, { withCredentials: true })
                setWebsites(result.data || [])
                setLoading(false)
            } catch (error) {
                console.log(error)
                setError(error?.response?.data?.message || "Something went wrong")
                setLoading(false)
            }
        }
        handleGetAllWebsites()
    }, [])

    const handleCopy = async (site) => {
        await navigator.clipboard.writeText(site.deployUrl)
        setCopiedId(site._id)
        setTimeout(() => setCopiedId(null), 2000)
    }

    return (
        <div className='min-h-screen bg-[#050505] text-white'>
            <div className='sticky top-0 z-40 backdrop-blur-xl bg-black/50 border-b border-white/10'>
                <div className='max-w-7xl mx-auto px-6 h-16 flex items-center justify-between'>
                    <div className='flex items-center gap-4'>
                        <button className='p-2 rounded-lg hover:bg-white/10 transition cursor-pointer' onClick={() => navigate("/")}><ArrowLeft size={16} /></button>
                        <h1 className='text-lg font-bold bg-gradient-to-r from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent'>Creations Dashboard</h1>
                    </div>
                    <button className='px-4 py-2 rounded-xl bg-white text-black text-sm font-bold hover:bg-zinc-200 transition cursor-pointer flex items-center gap-1.5 shadow-md shadow-white/5' onClick={() => navigate("/generate")}>
                        + Create Website
                    </button>
                </div>
            </div>
            <div className='max-w-7xl mx-auto px-6 py-10'>
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-10"
                >
                    <p className='text-sm text-zinc-400 mb-1'>Welcome Back</p>
                    <h1 className='text-3xl font-bold'>{userData.name}</h1>
                </motion.div>

                {loading && (
                    <div className="mt-24 text-center text-zinc-400 animate-pulse">Loading Your Creations...</div>
                )}

                {error && !loading && (
                    <div className="mt-24 text-center text-red-400">{error}</div>
                )}

                {websites?.length === 0 && (
                    <div className="mt-24 max-w-md mx-auto text-center p-12 rounded-3xl bg-white/[0.01] border border-white/5 backdrop-blur-sm shadow-xl">
                        <Paintbrush className="text-zinc-500 mx-auto mb-6" size={32} />
                        <h3 className="text-xl font-bold mb-3 tracking-tight">Your Creations</h3>
                        <p className="text-zinc-400 text-sm mb-8 leading-relaxed">
                            You haven't created any websites yet.<br />
                            Click "Create Website" to build your first AI-powered website.
                        </p>
                        <button 
                            className="px-6 py-3 rounded-xl bg-white text-black font-bold hover:bg-zinc-200 transition duration-200 cursor-pointer shadow-lg"
                            onClick={() => navigate("/generate")}
                        >
                            Create Website
                        </button>
                    </div>
                )}

                {!loading && !error && websites?.length > 0 && (
                    <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8'>
                        {websites.map((w, i) => {

                            const copied = copiedId === w._id

                            return <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.05 }}
                                whileHover={{ y: -6 }}
                               
                                className="rounded-2xl bg-white/[0.02] border border-white/5 overflow-hidden hover:bg-white/[0.04] hover:border-white/10 transition duration-300 flex flex-col group shadow-lg"
                            >
                                <div className='relative h-40 bg-black cursor-pointer'  onClick={()=>navigate(`/editor/${w._id}`)}>
                                    <iframe srcDoc={w.latestCode} sandbox="allow-scripts" className='absolute inset-0 w-[140%] h-[140%] scale-[0.72] origin-top-left pointer-events-none bg-white' />
                                    <div className='absolute inset-0 bg-black/30' />
                                </div>

                                <div className='p-5 flex flex-col gap-4 flex-1'>
                                    <h3 className='text-base font-semibold line-clamp-2'>{w.title}</h3>
                                    <p className='text-xs text-zinc-400'>Last Updated {""}
                                        {new Date(w.updatedAt).toLocaleDateString()}
                                    </p>

                                    {!w.deployed ? (
                                        <button className=" mt-auto flex items-center justify-center gap-2
                           px-4 py-2 rounded-xl text-sm font-bold
                           bg-gradient-to-r from-emerald-400 to-teal-500 text-black
                           hover:scale-105 transition cursor-pointer shadow-md shadow-emerald-500/10
                         "
                                            onClick={() => handleDeploy(w._id)}

                                        ><Rocket size={16} /> Deploy</button>
                                    ) : (<motion.button
                                        whileTap={{ scale: 0.95 }}
                                        onClick={() => handleCopy(w)}
                                        className={`
                          mt-auto flex items-center justify-center gap-2
                          px-4 py-2 rounded-xl text-sm font-medium
                          transition-all
                          ${copied
                                                 ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                                 : "bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                                            }
                        `}
                                    >
                                        { copied?(
                                            <>
                                            <Check size={14}/>
                                            Link Copied
                                            </>
                                        ):
                                        <>
                                        <Share2 size={14}/>
                                        Share Link
                                        </>
                                        }
                                    </motion.button>)}

                                </div>

                            </motion.div>
                        })}

                    </div>
                )}


            </div>
        </div>
    )
}

export default Dashboard
