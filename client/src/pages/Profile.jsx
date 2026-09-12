import React, { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from "motion/react"
import { FiEdit2, FiCheck, FiX, FiArrowRight, FiCamera, FiTrash2 } from 'react-icons/fi'
import { HiOutlineLogout } from 'react-icons/hi'
import api, { clearToken } from '../utils/api'
import { getErrorMessage } from '../utils/errorMessage'
import { fileToAvatarDataUrl, ACCEPT_ATTRIBUTE, MAX_UPLOAD_MB } from '../utils/avatar'
import Alert from '../components/Alert'
import Navbar from '../components/Navbar'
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
                <div className='min-h-below-header flex items-center justify-center'>
                    <p className='text-muted text-sm'>Loading profile…</p>
                </div>
            </>
        )
    }

    const stats = [
        { label: "Interviews taken", value: loadingStats ? "…" : completed.length },
        { label: "Average score", value: loadingStats ? "…" : averageScore, suffix: completed.length ? "/10" : "" },
        { label: "Best score", value: loadingStats ? "…" : bestScore, suffix: completed.length ? "/10" : "" },
        { label: "Credits left", value: userData.credits ?? 0 },
    ]

    const card = 'bg-surface border border-line rounded-2xl'

    return (
        <>
            <Navbar />

            <div className='min-h-below-header'>
                <div className='max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14'>

                    <div className='mb-8 sm:mb-10'>
                        <p className='eyebrow mb-3'>Profile</p>
                        <h1 className='text-[26px] sm:text-[36px] font-semibold tracking-display leading-tight'>
                            Your account
                        </h1>
                    </div>

                    <div className='space-y-3 mb-6'>
                        <Alert message={error} onClose={() => setError("")} />
                        <Alert message={success} variant='success' onClose={() => setSuccess("")} />
                    </div>

                    {/* Identity */}
                    <motion.section
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4 }}
                        className={`${card} p-5 sm:p-7 mb-5`}
                    >
                        <div className='flex items-start gap-4 sm:gap-5'>
                            <div className='shrink-0'>
                                <button
                                    type='button'
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={uploading}
                                    aria-label='Change profile picture'
                                    className='group relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-ink text-on-ink flex items-center justify-center text-xl sm:text-2xl font-semibold disabled:opacity-60'
                                >
                                    {userData.avatar ? (
                                        <img
                                            src={userData.avatar}
                                            alt=''
                                            className='w-full h-full object-cover'
                                        />
                                    ) : (
                                        userData.name?.slice(0, 1).toUpperCase()
                                    )}

                                    <span className='absolute inset-0 bg-black/55 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity'>
                                        <FiCamera size={18} />
                                    </span>

                                    {uploading && (
                                        <span className='absolute inset-0 bg-black/60 text-white text-[10px] flex items-center justify-center'>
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

                                <div className='mt-2 flex flex-col items-center gap-1'>
                                    <button
                                        type='button'
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={uploading}
                                        className='text-xs text-muted hover:text-ink transition disabled:opacity-60'
                                    >
                                        Change
                                    </button>

                                    {userData.avatar && (
                                        <button
                                            type='button'
                                            onClick={() => saveAvatar("", "Profile picture removed.")}
                                            disabled={uploading}
                                            className='text-xs text-muted hover:text-danger transition disabled:opacity-60 inline-flex items-center gap-1'
                                        >
                                            <FiTrash2 size={11} />
                                            Remove
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className='flex-1 min-w-0'>
                                {editing ? (
                                    <form onSubmit={saveName} className='flex flex-col sm:flex-row sm:items-center gap-2.5'>
                                        <input
                                            type='text'
                                            value={nameDraft}
                                            onChange={(event) => setNameDraft(event.target.value)}
                                            maxLength={MAX_NAME_LENGTH}
                                            autoFocus
                                            disabled={saving}
                                            aria-label='Display name'
                                            className='flex-1 min-w-0 h-10 bg-surface border border-line rounded-lg px-3 text-sm outline-none transition focus:border-ink/30 focus:ring-4 focus:ring-ink/5 disabled:opacity-60'
                                        />

                                        <div className='flex items-center gap-2 shrink-0'>
                                            <button
                                                type='submit'
                                                disabled={saving}
                                                className='h-10 px-4 bg-ink text-on-ink text-sm font-medium rounded-lg hover:bg-ink/90 transition disabled:opacity-60 inline-flex items-center gap-1.5'
                                            >
                                                <FiCheck size={15} />
                                                {saving ? "Saving…" : "Save"}
                                            </button>

                                            <button
                                                type='button'
                                                onClick={() => { setEditing(false); setError("") }}
                                                disabled={saving}
                                                className='h-10 px-3 border border-line hover:border-line-strong text-sm rounded-lg transition inline-flex items-center gap-1.5'
                                            >
                                                <FiX size={15} />
                                                Cancel
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <div className='flex items-start justify-between gap-3'>
                                        <div className='min-w-0'>
                                            <h2 className='font-semibold text-lg truncate'>{userData.name}</h2>
                                            <p className='text-sm text-muted truncate'>{userData.email}</p>
                                        </div>

                                        <button
                                            onClick={startEditing}
                                            className='shrink-0 h-9 px-3 border border-line hover:border-line-strong text-sm rounded-lg transition inline-flex items-center gap-1.5'
                                        >
                                            <FiEdit2 size={14} />
                                            <span className='hidden sm:inline'>Edit name</span>
                                        </button>
                                    </div>
                                )}

                                <p className='text-xs text-faint mt-3'>
                                    Member since {formatDate(userData.createdAt)}
                                    <span className='hidden sm:inline'>
                                        {" · "}JPEG, PNG or WebP, up to {MAX_UPLOAD_MB}MB
                                    </span>
                                </p>
                            </div>
                        </div>
                    </motion.section>

                    {/* Stats */}
                    <motion.section
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.06 }}
                        className='grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5'
                    >
                        {stats.map((stat) => (
                            <div key={stat.label} className={`${card} p-4 sm:p-5`}>
                                <p className='text-[26px] sm:text-[32px] font-semibold tracking-display leading-none tabular-nums'>
                                    {stat.value}
                                    {stat.suffix && <span className='text-base text-faint font-normal'>{stat.suffix}</span>}
                                </p>
                                <p className='text-xs text-muted mt-2'>{stat.label}</p>
                            </div>
                        ))}
                    </motion.section>

                    {/* Recent interviews */}
                    <motion.section
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.12 }}
                        className={`${card} p-5 sm:p-7 mb-5`}
                    >
                        <div className='flex items-center justify-between gap-3 mb-5'>
                            <p className='eyebrow'>Recent interviews</p>

                            {interviews.length > 0 && (
                                <Link to='/history' className='text-sm text-muted hover:text-ink transition inline-flex items-center gap-1'>
                                    View all
                                    <FiArrowRight size={14} />
                                </Link>
                            )}
                        </div>

                        {loadingStats ? (
                            <p className='text-sm text-muted'>Loading…</p>
                        ) : interviews.length === 0 ? (
                            <div>
                                <p className='text-sm text-muted mb-5'>
                                    You haven't taken an interview yet.
                                </p>
                                <Link
                                    to='/interview'
                                    className='h-10 px-4 bg-ink text-on-ink text-sm font-medium rounded-lg hover:bg-ink/90 transition inline-flex items-center gap-2'
                                >
                                    Start your first interview
                                    <FiArrowRight size={14} />
                                </Link>
                            </div>
                        ) : (
                            <div className='divide-y divide-line -my-3'>
                                {interviews.slice(0, 5).map((item) => (
                                    <Link
                                        key={item._id}
                                        to={`/report/${item._id}`}
                                        className='py-3 flex items-center justify-between gap-4 group'
                                    >
                                        <div className='min-w-0'>
                                            <p className='text-sm font-medium truncate group-hover:text-accent transition-colors'>
                                                {item.role}
                                            </p>
                                            <p className='text-xs text-muted truncate'>
                                                {item.experience} · {item.mode} · {formatDate(item.createdAt)}
                                            </p>
                                        </div>

                                        <span className='text-sm font-semibold tabular-nums shrink-0'>
                                            {item.finalScore || 0}
                                            <span className='text-faint font-normal'>/10</span>
                                        </span>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </motion.section>

                    <button
                        onClick={handleLogout}
                        className='w-full sm:w-auto h-11 px-5 border border-line hover:border-line-strong text-sm rounded-lg transition inline-flex items-center justify-center gap-2 text-danger'
                    >
                        <HiOutlineLogout size={16} />
                        Sign out
                    </button>
                </div>
            </div>

            <Footer />
        </>
    )
}

export default Profile
