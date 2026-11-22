import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from "motion/react"
import { FiArrowRight, FiArrowUpRight, FiClock } from 'react-icons/fi'
import { BsStars } from 'react-icons/bs'
import api from '../utils/api'
import { getErrorMessage } from '../utils/errorMessage'
import { toneFor } from '../utils/score'
import Alert from '../components/Alert'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const formatDate = (value) => {
    if (!value) return "—"

    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return "—"

    return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
}

function InterviewHistory() {
    const [interviews, setInterviews] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    useEffect(() => {
        const getMyInterviews = async () => {
            try {
                const result = await api.get("/api/interview/get-interview")

                setInterviews(Array.isArray(result.data) ? result.data : [])
            } catch (error) {
                setError(getErrorMessage(error, "We couldn't load your interview history."))
            } finally {
                setLoading(false)
            }
        }

        getMyInterviews()
    }, [])

    const completed = interviews.filter((item) => item.status === "completed")
    const best = completed.length ? Math.max(...completed.map((item) => item.finalScore || 0)) : null

    return (
        <div className='min-h-screen flex flex-col'>
            <div
                aria-hidden='true'
                className='pointer-events-none absolute inset-x-0 top-0 h-[520px] -z-10 bg-grid bg-grid-fade'
            />

            <Navbar />

            <main className='flex-1'>

                {/* =============================== MASTHEAD =============================== */}
                <section className='max-w-6xl mx-auto px-5 sm:px-6 pt-14 pb-10 md:pt-16'>
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className='flex flex-wrap items-end justify-between gap-6'
                    >
                        <div>
                            <span className='badge'>
                                <FiClock size={13} className='text-accent' />
                                Archive
                            </span>

                            <h1 className='display display-2 mt-6'>
                                Your <span className='gradient-text'>interview history</span>
                            </h1>

                            <p className='text-[16px] leading-relaxed mt-4 max-w-md'>
                                Every interview you've sat, with its scores and full written
                                feedback. Open one to read the report again.
                            </p>
                        </div>

                        {best !== null && (
                            <div className='card px-6 py-5'>
                                <p className='eyebrow mb-1.5'>Best score</p>
                                <p className='display text-[36px] leading-none tabular-nums'>
                                    {best}<span className='text-faint text-lg'>/10</span>
                                </p>
                            </div>
                        )}
                    </motion.div>
                </section>

                <div className='max-w-6xl mx-auto px-5 sm:px-6 pb-16'>

                    <Alert message={error} onClose={() => setError("")} className='mb-8' />

                    {loading ? (
                        <div className='grid gap-4'>
                            {[0, 1, 2].map((i) => (
                                <div key={i} className='card p-6 animate-pulse'>
                                    <div className='h-4 w-48 rounded-full bg-sunken' />
                                    <div className='h-3 w-32 rounded-full bg-sunken mt-3' />
                                </div>
                            ))}
                        </div>
                    ) : interviews.length === 0 ? (
                        <div className='card rounded-3xl p-10 sm:p-14 text-center'>
                            <span className='w-14 h-14 mx-auto rounded-2xl grid place-items-center text-white bg-gradient-to-br from-grad-from to-grad-via'>
                                <BsStars size={24} />
                            </span>

                            <h2 className='display text-[24px] mt-6'>
                                {error ? "Nothing loaded" : "No interviews yet"}
                            </h2>

                            <p className='text-[15px] leading-relaxed max-w-sm mx-auto mt-3'>
                                {error
                                    ? "We couldn't reach your history. Refresh the page to try again."
                                    : "Your first interview takes about ten minutes and costs 50 of your 100 free credits."}
                            </p>

                            {!error && (
                                <Link
                                    to='/interview'
                                    className='group h-12 px-7 bg-accent hover:bg-accent-hover text-white text-[15px] font-bold rounded-full transition-colors inline-flex items-center gap-2 mt-8'
                                >
                                    Start your first interview
                                    <FiArrowRight size={16} className='group-hover:translate-x-0.5 transition-transform' />
                                </Link>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className='grid gap-4'>
                                {interviews.map((item, index) => {
                                    const score = item.finalScore || 0
                                    const tone = toneFor(score)
                                    const done = item.status === "completed"

                                    return (
                                        <motion.div
                                            key={item._id ?? index}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.04 }}
                                        >
                                            {/* A real link, not a div with a click handler — the
                                                row is keyboard-reachable and opens in a new tab
                                                like any other link. */}
                                            <Link
                                                to={`/report/${item._id}`}
                                                className='card group flex flex-wrap items-center gap-5 p-5 sm:p-6 transition-all hover:border-accent/40 hover:shadow-[0_14px_36px_-20px_rgb(16_24_40/0.3)]'
                                            >
                                                <span className={`w-14 h-14 shrink-0 rounded-2xl grid place-items-center ${tone.soft}`}>
                                                    <span className={`display text-[20px] tabular-nums ${tone.text}`}>{score}</span>
                                                </span>

                                                {/* Role and experience are free text the user typed. */}
                                                <div className='ph-sensitive min-w-0 flex-1'>
                                                    <h3 className='text-[17px] font-bold text-ink truncate group-hover:text-accent transition-colors'>
                                                        {item.role}
                                                    </h3>
                                                    <p className='text-sm truncate mt-0.5'>
                                                        {item.experience} · {item.mode} · {formatDate(item.createdAt)}
                                                    </p>
                                                </div>

                                                <span className={`shrink-0 h-7 px-3 rounded-full text-xs font-bold inline-flex items-center ${
                                                    done ? "bg-good-soft text-good" : "bg-warn-soft text-warn"
                                                }`}>
                                                    {item.status}
                                                </span>

                                                <FiArrowUpRight
                                                    size={18}
                                                    className='shrink-0 text-faint group-hover:text-accent transition-colors'
                                                />
                                            </Link>
                                        </motion.div>
                                    )
                                })}
                            </div>

                            <p className='text-sm text-faint mt-8'>
                                {interviews.length} interview{interviews.length === 1 ? "" : "s"} on record
                            </p>
                        </>
                    )}
                </div>
            </main>

            <Footer />
        </div>
    )
}

export default InterviewHistory
