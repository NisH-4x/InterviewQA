import React, { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from "motion/react"
import { FiCheck, FiX, FiArrowRight, FiCamera, FiEdit2, FiTrash2 } from 'react-icons/fi'
import { HiOutlineLogout } from 'react-icons/hi'
import api, { clearToken } from '../utils/api'
import { getErrorMessage } from '../utils/errorMessage'
import { fileToAvatarDataUrl, ACCEPT_ATTRIBUTE, MAX_UPLOAD_MB } from '../utils/avatar'
import { toneFor } from '../utils/score'
import Alert from '../components/Alert'
import Navbar from '../components/Navbar'
import { EVENTS, track } from '../utils/analytics'
import Footer from '../components/Footer'
import { setUserData } from '../redux/userSlice'

const MAX_NAME_LENGTH = 60

const formatDate = (value) => {
    if (!value) return "—"

    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return "—"

    return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
}

function Profile() {
    const { userData } = useSelector((state) => state.user)
    const dispatch = useDispatch()
    const navigate = useNavigate()

    const [interviews, setInterviews] = useState([])
    const [loadingStats, setLoadingStats] = useState(true)

    const [editing, setEditing] = useState(false)
    const [nameDraft, setNameDraft] = useState("")
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState("")
    const [success, setSuccess] = useState("")

    const [uploading, setUploading] = useState(false)
    const fileInputRef = useRef(null)

    // Stats are derived from the history the user already has access to —
    // no dedicated stats endpoint needed.
    useEffect(() => {
        const loadInterviews = async () => {
            try {
                const result = await api.get("/api/interview/get-interview")
                setInterviews(Array.isArray(result.data) ? result.data : [])
            } catch (error) {
                // Non-fatal: the account details above still render.
                console.error(error)
            } finally {
                setLoadingStats(false)
            }
        }

        loadInterviews()
    }, [])

    const completed = interviews.filter((item) => item.status === "completed")

    const averageScore = completed.length
        ? (completed.reduce((total, item) => total + (item.finalScore || 0), 0) / completed.length).toFixed(1)
        : "—"

    const bestScore = completed.length
        ? Math.max(...completed.map((item) => item.finalScore || 0))
        : "—"

    const startEditing = () => {
        setNameDraft(userData?.name || "")
        setError("")
        setSuccess("")
        setEditing(true)
    }

    const saveName = async (event) => {
        event.preventDefault()

        const name = nameDraft.trim()

        if (!name) return setError("Name cannot be empty.")
        if (name.length > MAX_NAME_LENGTH) return setError(`Name must be ${MAX_NAME_LENGTH} characters or fewer.`)
        if (name === userData?.name) {
            setEditing(false)
            return
        }

        setSaving(true)
        setError("")

        try {
            const result = await api.patch("/api/user/profile", { name })

            dispatch(setUserData(result.data))
            setSuccess("Your name has been updated.")
            setEditing(false)
        } catch (error) {
            setError(getErrorMessage(error, "We couldn't update your name. Please try again."))
        } finally {
            setSaving(false)
        }
    }

    const saveAvatar = async (avatar, successMessage) => {
        setUploading(true)
        setError("")
        setSuccess("")

        try {
            const result = await api.patch("/api/user/profile", { avatar })

            dispatch(setUserData(result.data))
            setSuccess(successMessage)
        } catch (error) {
            setError(getErrorMessage(error, "We couldn't update your picture. Please try again."))
        } finally {
            setUploading(false)
        }
    }

    const handleFileChange = async (event) => {
        const file = event.target.files?.[0]

        // Reset immediately so picking the same file twice still fires onChange.
        event.target.value = ""

        if (!file) return

        setError("")
        setSuccess("")
        setUploading(true)

        try {
            // Resizes to 512x512 before upload — see utils/avatar.js.
            const dataUrl = await fileToAvatarDataUrl(file)
            await saveAvatar(dataUrl, "Your profile picture has been updated.")
        } catch (error) {
            setError(error.message || "We couldn't read that image.")
            setUploading(false)
        }
    }

    const handleLogout = async () => {
        // Before userData clears, so the event is still the user's.
        track(EVENTS.LOGGED_OUT, { source: "profile" })

        try {
            await api.get("/api/auth/logout")
        } catch (error) {
            console.error(error)
        } finally {
            clearToken()
            dispatch(setUserData(null))
            navigate("/")
        }
    }

    // RequireAuth guarantees a session, but the very first paint can land
    // before Redux has the object.
    if (!userData) {
        return (
            <>
                <Navbar />
                <div className='min-h-below-header grid place-items-center'>
                    <p className='text-sm font-semibold text-faint'>Loading profile…</p>
                </div>
            </>
        )
    }

    const stats = [
        { label: "Interviews taken", value: loadingStats ? "—" : completed.length, suffix: "" },
        { label: "Average score", value: loadingStats ? "—" : averageScore, suffix: completed.length ? "/10" : "" },
        { label: "Best score", value: loadingStats ? "—" : bestScore, suffix: completed.length ? "/10" : "" },
        { label: "Credits left", value: userData.credits ?? 0, suffix: "" },
    ]

    return (
        <div className='min-h-screen flex flex-col'>
            <div
                aria-hidden='true'
                className='pointer-events-none absolute inset-x-0 top-0 h-[480px] -z-10 bg-grid bg-grid-fade'
            />

            <Navbar />

            <main className='flex-1'>
                <div className='max-w-5xl mx-auto px-5 sm:px-6 py-12 md:py-14'>

                    {/* ============================= IDENTITY ============================= */}
                    <motion.section
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className='card rounded-3xl p-6 sm:p-8'
                    >
                        <div className='flex flex-col sm:flex-row sm:items-center gap-6'>
                            <div className='shrink-0'>
                                <button
                                    type='button'
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={uploading}
                                    aria-label='Change profile picture'
                                    className='group relative w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden grid place-items-center text-white display text-[30px] bg-gradient-to-br from-grad-from via-grad-via to-grad-to disabled:opacity-60'
                                >
                                    {userData.avatar ? (
                                        <img src={userData.avatar} alt='' className='ph-no-capture w-full h-full object-cover' />
                                    ) : (
                                        <span className='text-white'>{userData.name?.slice(0, 1).toUpperCase()}</span>
                                    )}

                                    <span className='absolute inset-0 bg-ink/60 grid place-items-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity'>
                                        <FiCamera size={18} />
                                    </span>

                                    {uploading && (
                                        <span className='absolute inset-0 bg-ink/70 grid place-items-center text-[10px] font-bold'>
                                            Saving…
                                        </span>
                                    )}
                                </button>

                                <input
                                    ref={fileInputRef}
                                    type='file'
                                    accept={ACCEPT_ATTRIBUTE}
                                    onChange={handleFileChange}
                                    className='hidden'
                                />
                            </div>

                            <div className='flex-1 min-w-0'>
                                {editing ? (
                                    <form onSubmit={saveName} className='flex flex-col sm:flex-row sm:items-center gap-2.5 max-w-lg'>
                                        <input
                                            type='text'
                                            value={nameDraft}
                                            onChange={(event) => setNameDraft(event.target.value)}
                                            maxLength={MAX_NAME_LENGTH}
                                            autoFocus
                                            disabled={saving}
                                            aria-label='Display name'
                                            className='flex-1 min-w-0 h-11 bg-white border border-line rounded-xl px-4 text-[15px] text-ink outline-none transition-colors focus:border-accent disabled:opacity-60'
                                        />

                                        <div className='flex items-center gap-2 shrink-0'>
                                            <button
                                                type='submit'
                                                disabled={saving}
                                                className='h-11 px-5 bg-accent hover:bg-accent-hover text-white text-sm font-bold rounded-full transition-colors disabled:opacity-60 inline-flex items-center gap-1.5'
                                            >
                                                <FiCheck size={15} />
                                                {saving ? "Saving…" : "Save"}
                                            </button>

                                            <button
                                                type='button'
                                                onClick={() => { setEditing(false); setError("") }}
                                                disabled={saving}
                                                className='h-11 px-4 border border-line hover:border-line-strong text-ink text-sm font-bold rounded-full transition-colors inline-flex items-center gap-1.5'
                                            >
                                                <FiX size={15} />
                                                Cancel
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <>
                                        {/* Replay never records this page, but autocapture
                                            still runs on it. */}
                                        <h1 className='ph-sensitive display display-3 truncate'>{userData.name}</h1>
                                        <p className='ph-sensitive text-[15px] truncate mt-1'>{userData.email}</p>

                                        <div className='flex flex-wrap items-center gap-2.5 mt-4'>
                                            <button
                                                onClick={startEditing}
                                                className='h-11 sm:h-9 px-4 border border-line hover:border-line-strong text-ink text-sm font-bold rounded-full transition-colors inline-flex items-center gap-1.5'
                                            >
                                                <FiEdit2 size={13} />
                                                Edit name
                                            </button>

                                            {userData.avatar && (
                                                <button
                                                    type='button'
                                                    onClick={() => saveAvatar("", "Profile picture removed.")}
                                                    disabled={uploading}
                                                    className='h-11 sm:h-9 px-4 text-danger text-sm font-bold rounded-full hover:bg-danger-soft transition-colors inline-flex items-center gap-1.5 disabled:opacity-60'
                                                >
                                                    <FiTrash2 size={13} />
                                                    Remove picture
                                                </button>
                                            )}
                                        </div>
                                    </>
                                )}

                                <p className='text-sm text-faint mt-4'>
                                    Member since {formatDate(userData.createdAt)}
                                    <span className='hidden sm:inline'>
                                        {`  ·  JPEG, PNG or WebP up to ${MAX_UPLOAD_MB}MB`}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </motion.section>

                    <div className='space-y-3 mt-6 empty:mt-0'>
                        <Alert message={error} onClose={() => setError("")} />
                        <Alert message={success} variant='success' onClose={() => setSuccess("")} />
                    </div>

                    {/* ============================== FIGURES ============================== */}
                    <motion.section
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, delay: 0.06 }}
                        className='grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6'
                    >
                        {stats.map((stat) => (
                            <div key={stat.label} className='card p-5 sm:p-6'>
                                <p className='display text-[clamp(1.625rem,6vw,2.375rem)] leading-none tabular-nums'>
                                    {stat.value}
                                    {stat.suffix && <span className='text-faint text-base'>{stat.suffix}</span>}
                                </p>
                                <p className='text-sm font-semibold text-faint mt-2.5'>{stat.label}</p>
                            </div>
                        ))}
                    </motion.section>

                    {/* ========================== RECENT INTERVIEWS ========================== */}
                    <motion.section
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, delay: 0.12 }}
                        className='card rounded-3xl p-6 sm:p-8 mt-6'
                    >
                        <div className='flex items-center justify-between gap-4 mb-6'>
                            <h2 className='display text-[22px]'>Recent interviews</h2>

                            {interviews.length > 0 && (
                                <Link
                                    to='/history'
                                    className='group text-sm font-bold text-accent inline-flex items-center gap-1.5 shrink-0 py-2.5 -my-2.5'
                                >
                                    View all
                                    <FiArrowRight size={14} className='group-hover:translate-x-0.5 transition-transform' />
                                </Link>
                            )}
                        </div>

                        {loadingStats ? (
                            <p className='text-sm font-semibold text-faint'>Loading…</p>
                        ) : interviews.length === 0 ? (
                            <div>
                                <p className='text-[15px] leading-relaxed mb-6'>
                                    You haven't taken an interview yet. Your first one costs 50 of
                                    your {userData.credits ?? 0} credits.
                                </p>

                                <Link
                                    to='/interview'
                                    className='group h-11 px-6 bg-accent hover:bg-accent-hover text-white text-sm font-bold rounded-full transition-colors inline-flex items-center gap-2'
                                >
                                    Start your first interview
                                    <FiArrowRight size={15} className='group-hover:translate-x-0.5 transition-transform' />
                                </Link>
                            </div>
                        ) : (
                            <div className='space-y-2.5'>
                                {interviews.slice(0, 5).map((item) => {
                                    const score = item.finalScore || 0
                                    const tone = toneFor(score)

                                    return (
                                        <Link
                                            key={item._id}
                                            to={`/report/${item._id}`}
                                            className='group flex items-center gap-4 rounded-2xl p-3.5 -mx-1 hover:bg-raised transition-colors'
                                        >
                                            <span className={`w-11 h-11 shrink-0 rounded-xl grid place-items-center ${tone.soft}`}>
                                                <span className={`font-bold tabular-nums ${tone.text}`}>{score}</span>
                                            </span>

                                            <div className='ph-sensitive min-w-0 flex-1'>
                                                <p className='text-[15px] font-bold text-ink truncate group-hover:text-accent transition-colors'>
                                                    {item.role}
                                                </p>
                                                <p className='text-sm truncate'>
                                                    {item.experience} · {item.mode} · {formatDate(item.createdAt)}
                                                </p>
                                            </div>

                                            <FiArrowRight size={16} className='shrink-0 text-faint group-hover:text-accent transition-colors' />
                                        </Link>
                                    )
                                })}
                            </div>
                        )}
                    </motion.section>

                    <button
                        onClick={handleLogout}
                        className='h-11 px-6 mt-6 border border-line hover:border-danger hover:bg-danger-soft text-danger text-sm font-bold rounded-full transition-colors inline-flex items-center gap-2'
                    >
                        <HiOutlineLogout size={16} />
                        Sign out
                    </button>
                </div>
            </main>

            <Footer />
        </div>
    )
}

export default Profile
