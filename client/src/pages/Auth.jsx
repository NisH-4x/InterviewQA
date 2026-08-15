import React, { useEffect } from 'react'
import { BsRobot } from "react-icons/bs";
import { motion } from "motion/react"
import { FcGoogle } from "react-icons/fc";
import { FiEye, FiEyeOff, FiArrowLeft, FiCheck } from "react-icons/fi";
import { signInWithPopup } from 'firebase/auth';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { auth, provider } from '../utils/firebase';
import api, { clearToken, setToken } from '../utils/api';
import { getErrorMessage } from '../utils/errorMessage';
import Alert from '../components/Alert';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setUserData } from '../redux/userSlice';

// Mirrors MIN_PASSWORD_LENGTH on the server so the round trip can be skipped.
const MIN_PASSWORD_LENGTH = 8

const EMPTY_FORM = { name: "", email: "", password: "" }

// Shown on the brand panel. Deliberately short — this is reassurance, not a
// feature list; the marketing lives on the home page.
const HIGHLIGHTS = [
    "Role-based questions written from your resume",
    "Spoken answers scored on clarity and depth",
    "100 free credits when you sign up",
]

function Auth() {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const location = useLocation()
    const { userData } = useSelector((state) => state.user)

    const [error, setError] = useState("")
    const [signingIn, setSigningIn] = useState(false)
    const [mode, setMode] = useState("login")
    const [form, setForm] = useState(EMPTY_FORM)
    const [showPassword, setShowPassword] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    const isSignUp = mode === "signup"
    const busy = signingIn || submitting

    // Where to land once authenticated. RequireAuth stashes the blocked route
    // here; a direct visit to /auth just falls through to the home page.
    const redirectTo = location.state?.from?.pathname || "/"

    // Covers both "just signed in" and "already signed in, came here by URL".
    // replace:true keeps /auth out of the history stack so Back doesn't return
    // to a login screen the user has already passed.
    useEffect(() => {
        if (userData) {
            navigate(redirectTo, { replace: true })
        }
    }, [userData, navigate, redirectTo])

    const switchMode = (next) => {
        if (next === mode) return
        setMode(next)
        setError("")
        setForm(EMPTY_FORM)
        setShowPassword(false)
    }

    const updateField = (field) => (event) => {
        setForm((current) => ({ ...current, [field]: event.target.value }))
    }

    const handleGoogleAuth = async () => {
        setError("")
        setSigningIn(true)
        try {
            const response = await signInWithPopup(auth, provider)

            // Send the signed Firebase ID token — the server derives the name
            // and email from it after verifying the signature.
            const idToken = await response.user.getIdToken()

            const result = await api.post("/api/auth/google", { idToken })

            setToken(result.data.token)
            dispatch(setUserData(result.data.user))

        } catch (error) {
            clearToken()
            dispatch(setUserData(null))

            // Closing the Google popup isn't a failure worth shouting about.
            const cancelled =
                error?.code === "auth/popup-closed-by-user" ||
                error?.code === "auth/cancelled-popup-request"

            if (!cancelled) {
                setError(getErrorMessage(error, "Sign-in failed. Please try again."))
            }
        } finally {
            setSigningIn(false)
        }
    }

    const handleEmailAuth = async (event) => {
        event.preventDefault()
        setError("")

        const name = form.name.trim()
        const email = form.email.trim()
        const { password } = form

        if (isSignUp && !name) {
            return setError("Please enter your name.")
        }

        if (!email || !password) {
            return setError("Please enter your email and password.")
        }

        if (isSignUp && password.length < MIN_PASSWORD_LENGTH) {
            return setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
        }

        setSubmitting(true)
        try {
            const endpoint = isSignUp ? "/api/auth/signup" : "/api/auth/login"
            const payload = isSignUp ? { name, email, password } : { email, password }

            const result = await api.post(endpoint, payload)

            setToken(result.data.token)
            dispatch(setUserData(result.data.user))
        } catch (error) {
            clearToken()
            dispatch(setUserData(null))
            setError(getErrorMessage(
                error,
                isSignUp ? "Sign-up failed. Please try again." : "Sign-in failed. Please try again."
            ))
        } finally {
            setSubmitting(false)
        }
    }

    const fieldClass = 'w-full h-11 bg-surface border border-line rounded-lg px-3.5 text-sm outline-none transition placeholder:text-faint focus:border-ink/30 focus:ring-4 focus:ring-ink/5 disabled:opacity-60'
    const labelClass = 'block text-[13px] font-medium mb-1.5'

    return (
        <div className='min-h-screen flex'>

            {/* Form column */}
            <div className='flex-1 flex flex-col px-6 py-8 lg:px-16'>
                <div className='w-full max-w-sm mx-auto flex-1 flex flex-col justify-center'>

                    <Link
                        to='/'
                        className='inline-flex items-center gap-2 text-sm text-muted hover:text-ink transition mb-10 self-start'
                    >
                        <FiArrowLeft size={15} />
                        Back to home
                    </Link>

                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4 }}
                    >
                        <h1 className='text-[28px] font-semibold tracking-display mb-2'>
                            {isSignUp ? "Create your account" : "Welcome back"}
                        </h1>
                        <p className='text-muted text-sm mb-8'>
                            {isSignUp
                                ? "Start practising in under a minute. No card required."
                                : "Sign in to continue your interview practice."}
                        </p>

                        <div className='flex p-1 bg-raised rounded-lg mb-6'>
                            {[
                                { key: "login", label: "Sign in" },
                                { key: "signup", label: "Sign up" },
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    type='button'
                                    onClick={() => switchMode(tab.key)}
                                    className={`flex-1 py-2 text-sm rounded-md transition ${
                                        mode === tab.key
                                            ? "bg-surface shadow-sm font-medium text-ink"
                                            : "text-muted hover:text-ink"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <button
                            type='button'
                            onClick={handleGoogleAuth}
                            disabled={busy}
                            className='w-full h-11 flex items-center justify-center gap-2.5 bg-surface border border-line hover:border-line-strong rounded-lg text-sm font-medium transition disabled:opacity-60'
                        >
                            <FcGoogle size={18} />
                            {signingIn ? "Signing in…" : "Continue with Google"}
                        </button>

                        <div className='flex items-center gap-3 my-6'>
                            <span className='h-px flex-1 bg-line' />
                            <span className='text-xs text-faint'>or</span>
                            <span className='h-px flex-1 bg-line' />
                        </div>

                        <Alert message={error} onClose={() => setError("")} className='mb-5' />

                        <form onSubmit={handleEmailAuth} className='flex flex-col gap-4'>
                            {isSignUp && (
                                <div>
                                    <label htmlFor='name' className={labelClass}>Full name</label>
                                    <input
                                        id='name'
                                        type='text'
                                        value={form.name}
                                        onChange={updateField("name")}
                                        placeholder='Jane Cooper'
                                        autoComplete='name'
                                        disabled={busy}
                                        className={fieldClass}
                                    />
                                </div>
                            )}

                            <div>
                                <label htmlFor='email' className={labelClass}>Email</label>
                                <input
                                    id='email'
                                    type='email'
                                    value={form.email}
                                    onChange={updateField("email")}
                                    placeholder='you@company.com'
                                    autoComplete='email'
                                    disabled={busy}
                                    className={fieldClass}
                                />
                            </div>

                            <div>
                                <label htmlFor='password' className={labelClass}>Password</label>
                                <div className='relative'>
                                    <input
                                        id='password'
                                        type={showPassword ? "text" : "password"}
                                        value={form.password}
                                        onChange={updateField("password")}
                                        placeholder={isSignUp ? `At least ${MIN_PASSWORD_LENGTH} characters` : "••••••••"}
                                        autoComplete={isSignUp ? "new-password" : "current-password"}
                                        disabled={busy}
                                        className={`${fieldClass} pr-11`}
                                    />
                                    <button
                                        type='button'
                                        onClick={() => setShowPassword((visible) => !visible)}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        className='absolute right-3 top-1/2 -translate-y-1/2 text-faint hover:text-muted transition'
                                    >
                                        {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                                    </button>
                                </div>
                            </div>

                            <button
                                type='submit'
                                disabled={busy}
                                className='w-full h-11 bg-ink text-white text-sm font-medium rounded-lg hover:bg-ink/90 transition disabled:opacity-60 mt-1'
                            >
                                {submitting
                                    ? (isSignUp ? "Creating account…" : "Signing in…")
                                    : (isSignUp ? "Create account" : "Sign in")}
                            </button>
                        </form>

                        <p className='text-center text-sm text-muted mt-6'>
                            {isSignUp ? "Already have an account?" : "New to InterviewIQ?"}{" "}
                            <button
                                type='button'
                                onClick={() => switchMode(isSignUp ? "login" : "signup")}
                                className='text-ink font-medium hover:underline'
                            >
                                {isSignUp ? "Sign in" : "Create one"}
                            </button>
                        </p>
                    </motion.div>
                </div>
            </div>

            {/* Brand column — decorative, so it drops away entirely on small screens. */}
            <div className='hidden lg:flex w-[46%] max-w-2xl bg-ink text-white flex-col justify-between p-14'>
                <div className='flex items-center gap-2.5'>
                    <div className='bg-white text-ink w-8 h-8 rounded-lg flex items-center justify-center'>
                        <BsRobot size={16} />
                    </div>
                    <span className='font-semibold tracking-display'>InterviewIQ</span>
                </div>

                <div>
                    <p className='text-[32px] leading-[1.25] font-semibold tracking-display max-w-md'>
                        Walk into the real interview having already done it.
                    </p>

                    <ul className='mt-10 space-y-4'>
                        {HIGHLIGHTS.map((item) => (
                            <li key={item} className='flex items-start gap-3 text-sm text-white/70'>
                                <span className='mt-0.5 w-5 h-5 rounded-full bg-white/10 flex items-center justify-center shrink-0'>
                                    <FiCheck size={12} className='text-accent' />
                                </span>
                                {item}
                            </li>
                        ))}
                    </ul>
                </div>

                <p className='text-xs text-white/40'>
                    Your resume and answers are used only to generate your interview.
                </p>
            </div>
        </div>
    )
}

export default Auth
