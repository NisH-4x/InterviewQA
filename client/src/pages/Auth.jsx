import React, { useEffect } from 'react'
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
import Wordmark from '../components/Wordmark';
import { EVENTS, identifyUser, track } from '../utils/analytics';

// Mirrors MIN_PASSWORD_LENGTH on the server so the round trip can be skipped.
const MIN_PASSWORD_LENGTH = 8

const EMPTY_FORM = { name: "", email: "", password: "" }

const BENEFITS = [
    "100 free credits — two full interviews",
    "Questions written around your own resume",
    "Per-answer scoring with written feedback",
    "A downloadable report after every run",
]

/**
 * Sign in and sign up, sharing one screen.
 *
 * The two modes differ by one field and some wording, so they are one component
 * rather than two near-identical pages. `/login` and `/signup` both render it —
 * see the `mode` prop wired up in App.jsx — which keeps the URLs meaningful
 * while the switch between them stays client-side and instant.
 */
function Auth({ mode: initialMode = "login" }) {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const location = useLocation()
    const { userData } = useSelector((state) => state.user)

    const [error, setError] = useState("")
    const [signingIn, setSigningIn] = useState(false)
    const [mode, setMode] = useState(initialMode)
    const [form, setForm] = useState(EMPTY_FORM)
    const [showPassword, setShowPassword] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    const isSignUp = mode === "signup"
    const busy = signingIn || submitting

    // Where to land once authenticated. RequireAuth stashes the blocked route
    // here; a direct visit to /login just falls through to the home page.
    const redirectTo = location.state?.from?.pathname || "/"

    // Covers both "just signed in" and "already signed in, came here by URL".
    // replace:true keeps the auth screen out of the history stack so Back
    // doesn't return to a login form the user has already passed.
    useEffect(() => {
        if (userData) {
            navigate(redirectTo, { replace: true })
        }
    }, [userData, navigate, redirectTo])

    // Following /login -> /signup remounts nothing (same element), so the mode
    // has to track the URL explicitly or the heading would stay behind.
    useEffect(() => {
        setMode(initialMode)
    }, [initialMode])

    const switchMode = (next) => {
        if (next === mode) return
        setError("")
        setForm(EMPTY_FORM)
        setShowPassword(false)
        // Carry `from` across so a visitor bounced here by RequireAuth still
        // lands on the page they wanted, even if they sign up instead.
        navigate(next === "signup" ? "/signup" : "/login", {
            state: location.state,
            replace: true,
        })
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

            // Identify first, so the event below belongs to the account rather
            // than to the anonymous visitor. The server answers 201 when this
            // Google sign-in created the account.
            identifyUser(result.data.user?._id)
            track(result.status === 201 ? EVENTS.SIGNED_UP : EVENTS.LOGGED_IN, { method: "google" })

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

            identifyUser(result.data.user?._id)
            track(isSignUp ? EVENTS.SIGNED_UP : EVENTS.LOGGED_IN, { method: "email" })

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

    // Fields carry a visible label rather than the placeholder-as-label pattern
    // this screen used to use: a placeholder disappears the moment you type, so
    // the filled form ends up with no labels at all.
    const fieldClass = 'w-full h-12 bg-white border border-line rounded-xl px-4 text-[15px] text-ink outline-none transition-colors placeholder:text-faint/60 hover:border-line-strong focus:border-accent disabled:opacity-60'

    const labelClass = 'block text-sm font-bold text-ink mb-2'

    return (
        <div className='min-h-screen flex'>

            {/* ======================= GRADIENT PANEL (lg+) ======================= */}
            <div className='hidden lg:flex w-[46%] shrink-0 flex-col justify-between p-12 xl:p-14 text-white bg-gradient-to-br from-grad-from via-grad-via to-grad-to'>
                <Link to='/' className='w-fit hover:opacity-85 transition-opacity'>
                    <Wordmark size='lg' onInk />
                </Link>

                <div className='max-w-md'>
                    <h2 className='display display-2 text-white'>
                        The interview before the interview.
                    </h2>

                    <p className='text-white/85 text-[16px] leading-relaxed mt-5'>
                        Most people walk into an interview having never once said their
                        answers out loud. This is where you do that first.
                    </p>

                    <ul className='mt-9 space-y-3.5'>
                        {BENEFITS.map((benefit) => (
                            <li key={benefit} className='flex items-start gap-3 text-[15px] text-white/90'>
                                <span className='w-5 h-5 mt-0.5 shrink-0 rounded-full bg-white/20 grid place-items-center'>
                                    <FiCheck size={12} strokeWidth={3} />
                                </span>
                                {benefit}
                            </li>
                        ))}
                    </ul>
                </div>

                <p className='text-sm text-white/70'>
                    No card required. Credits never expire.
                </p>
            </div>

            {/* ============================ FORM COLUMN ============================ */}
            <div className='flex-1 flex flex-col px-5 sm:px-10 py-6 relative'>
                <div
                    aria-hidden='true'
                    className='pointer-events-none absolute inset-x-0 top-0 h-[420px] -z-10 bg-grid bg-grid-fade lg:hidden'
                />

                <header className='flex items-center justify-between gap-4'>
                    <Link to='/' className='lg:hidden hover:opacity-80 transition-opacity'>
                        <Wordmark />
                    </Link>

                    <Link
                        to='/'
                        className='hidden lg:inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink transition-colors'
                    >
                        <FiArrowLeft size={15} />
                        Back to home
                    </Link>

                    <button
                        type='button'
                        onClick={() => switchMode(isSignUp ? "login" : "signup")}
                        className='shrink-0 h-10 px-5 border border-line hover:border-line-strong text-ink text-sm font-bold rounded-full transition-colors'
                    >
                        {isSignUp ? "Sign in" : "Create account"}
                    </button>
                </header>

                <div className='flex-1 flex items-center justify-center py-12'>
                    <motion.div
                        key={mode}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className='w-full max-w-[400px]'
                    >
                        <h1 className='display display-2'>
                            {isSignUp ? (
                                <>Create your <span className='gradient-text'>account</span></>
                            ) : (
                                <>Welcome <span className='gradient-text'>back</span></>
                            )}
                        </h1>

                        <p className='text-[15px] leading-relaxed mt-3 mb-8'>
                            {isSignUp
                                ? "A minute to set up, and 100 credits waiting when you're in."
                                : "Pick up where your last interview left off."}
                        </p>

                        <Alert message={error} onClose={() => setError("")} className='mb-6' />

                        <form onSubmit={handleEmailAuth} className='flex flex-col gap-5'>
                            {isSignUp && (
                                <div>
                                    <label htmlFor='name' className={labelClass}>Full name</label>
                                    <input
                                        id='name'
                                        type='text'
                                        value={form.name}
                                        onChange={updateField("name")}
                                        placeholder='Ada Lovelace'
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
                                    placeholder='you@example.com'
                                    autoComplete='email'
                                    disabled={busy}
                                    className={fieldClass}
                                />
                            </div>

                            <div>
                                <label htmlFor='password' className={labelClass}>
                                    Password
                                    {isSignUp && (
                                        <span className='font-medium text-faint'>
                                            {`  ·  at least ${MIN_PASSWORD_LENGTH} characters`}
                                        </span>
                                    )}
                                </label>

                                <div className='relative'>
                                    <input
                                        id='password'
                                        type={showPassword ? "text" : "password"}
                                        value={form.password}
                                        onChange={updateField("password")}
                                        placeholder='••••••••'
                                        autoComplete={isSignUp ? "new-password" : "current-password"}
                                        disabled={busy}
                                        className={`${fieldClass} pr-12`}
                                    />
                                    <button
                                        type='button'
                                        onClick={() => setShowPassword((visible) => !visible)}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        className='absolute right-4 top-1/2 -translate-y-1/2 text-faint hover:text-ink transition-colors'
                                    >
                                        {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                                    </button>
                                </div>
                            </div>

                            <button
                                type='submit'
                                disabled={busy}
                                className='w-full h-12 bg-accent hover:bg-accent-hover text-white text-[15px] font-bold rounded-full transition-colors disabled:opacity-60 mt-1'
                            >
                                {submitting
                                    ? (isSignUp ? "Creating account…" : "Signing in…")
                                    : (isSignUp ? "Create account" : "Sign in")}
                            </button>
                        </form>

                        <div className='flex items-center gap-4 my-7'>
                            <span className='h-px flex-1 bg-line' />
                            <span className='text-xs font-bold text-faint uppercase tracking-wider'>or</span>
                            <span className='h-px flex-1 bg-line' />
                        </div>

                        <button
                            type='button'
                            onClick={handleGoogleAuth}
                            disabled={busy}
                            className='w-full h-12 flex items-center justify-center gap-2.5 bg-white border border-line hover:border-line-strong rounded-full text-[15px] font-bold text-ink transition-colors disabled:opacity-60'
                        >
                            <FcGoogle size={18} />
                            {signingIn ? "Signing in…" : "Continue with Google"}
                        </button>

                        <p className='text-sm text-faint leading-relaxed mt-8'>
                            Your resume and answers are used only to generate and score your
                            interview.
                        </p>
                    </motion.div>
                </div>
            </div>
        </div>
    )
}

export default Auth
