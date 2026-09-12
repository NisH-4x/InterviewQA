import React, { useEffect } from 'react'
import { BsRobot } from "react-icons/bs";
import { motion } from "motion/react"
import { FcGoogle } from "react-icons/fc";
import { FiEye, FiEyeOff, FiArrowLeft } from "react-icons/fi";
import { signInWithPopup } from 'firebase/auth';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { auth, provider } from '../utils/firebase';
import api, { clearToken, setToken } from '../utils/api';
import { getErrorMessage } from '../utils/errorMessage';
import Alert from '../components/Alert';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setUserData } from '../redux/userSlice';
import authArt from '../assets/login.png';

// Mirrors MIN_PASSWORD_LENGTH on the server so the round trip can be skipped.
const MIN_PASSWORD_LENGTH = 8

const EMPTY_FORM = { name: "", email: "", password: "" }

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

    // Fields carry no visible label — the placeholder is the label, as in the
    // reference design — so each one needs an accessible name of its own.
    const fieldClass = 'w-full h-12 bg-surface border border-line rounded-xl px-4 text-sm text-ink outline-none transition placeholder:text-faint hover:border-line-strong focus:border-line-strong focus:ring-4 focus:ring-ink/10 disabled:opacity-60'

    return (
        <div className='min-h-screen bg-canvas flex'>

            {/* Artwork column. Decorative, so it drops away entirely below lg
                and the brand mark moves into the form header instead. */}
            <div className='hidden lg:block relative w-1/2 shrink-0 overflow-hidden'>
                <img
                    src={authArt}
                    alt=''
                    aria-hidden='true'
                    className='absolute inset-0 w-full h-full object-cover'
                />

                {/* Darkens just the corner the wordmark sits in. A full-panel
                    gradient was simpler but washed the moon out to grey — the
                    scrim has to stop well before it. */}
                <div className='absolute top-0 left-0 w-72 h-40 bg-[radial-gradient(ellipse_at_top_left,rgba(0,0,0,0.85),transparent_70%)]' />

                {/* The artwork ends on a hard vertical edge against the form
                    panel; this feathers it into the black instead. */}
                <div className='absolute inset-y-0 right-0 w-32 bg-gradient-to-r from-transparent to-canvas' />

                <Link
                    to='/'
                    className='absolute top-8 left-8 flex items-center gap-2.5 group'
                >
                    <div className='bg-canvas text-ink w-11 h-11 rounded-xl flex items-center justify-center shrink-0'>
                        <BsRobot size={20} />
                    </div>
                    <span className='text-white text-lg font-semibold tracking-display group-hover:opacity-80 transition'>
                        Intervexa
                    </span>
                </Link>
            </div>

            {/* Form column */}
            <div className='flex-1 flex flex-col px-6 py-7 sm:px-10'>

                <header className='flex items-center justify-between gap-4'>
                    <Link
                        to='/'
                        className='lg:hidden flex items-center gap-2.5'
                    >
                        <div className='bg-ink text-on-ink w-9 h-9 rounded-xl flex items-center justify-center shrink-0'>
                            <BsRobot size={17} />
                        </div>
                        <span className='font-semibold tracking-display'>Intervexa</span>
                    </Link>

                    <Link
                        to='/'
                        className='hidden lg:inline-flex items-center gap-2 text-sm text-muted hover:text-ink transition'
                    >
                        <FiArrowLeft size={15} />
                        Back to home
                    </Link>

                    <button
                        type='button'
                        onClick={() => switchMode(isSignUp ? "login" : "signup")}
                        className='shrink-0 h-10 px-5 bg-raised hover:bg-line-strong border border-line rounded-xl text-sm font-medium transition'
                    >
                        {isSignUp ? "Sign In" : "Create Account"}
                    </button>
                </header>

                <div className='flex-1 flex items-center justify-center py-10'>
                    <motion.div
                        key={mode}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35 }}
                        className='w-full max-w-sm'
                    >
                        <h1 className='text-[32px] font-semibold tracking-display text-center'>
                            {isSignUp ? "Create Account" : "Login"}
                        </h1>
                        <p className='text-muted text-sm text-center mt-2 mb-8'>
                            {isSignUp
                                ? "Enter your details to start practising"
                                : "Enter your email and password to login"}
                        </p>

                        <Alert message={error} onClose={() => setError("")} className='mb-5' />

                        <form onSubmit={handleEmailAuth} className='flex flex-col gap-3.5'>
                            {isSignUp && (
                                <input
                                    id='name'
                                    type='text'
                                    value={form.name}
                                    onChange={updateField("name")}
                                    placeholder='Full name'
                                    aria-label='Full name'
                                    autoComplete='name'
                                    disabled={busy}
                                    className={fieldClass}
                                />
                            )}

                            <input
                                id='email'
                                type='email'
                                value={form.email}
                                onChange={updateField("email")}
                                placeholder='Email'
                                aria-label='Email'
                                autoComplete='email'
                                disabled={busy}
                                className={fieldClass}
                            />

                            <div className='relative'>
                                <input
                                    id='password'
                                    type={showPassword ? "text" : "password"}
                                    value={form.password}
                                    onChange={updateField("password")}
                                    placeholder='Password'
                                    aria-label='Password'
                                    autoComplete={isSignUp ? "new-password" : "current-password"}
                                    disabled={busy}
                                    className={`${fieldClass} pr-12`}
                                />
                                <button
                                    type='button'
                                    onClick={() => setShowPassword((visible) => !visible)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    className='absolute right-4 top-1/2 -translate-y-1/2 text-faint hover:text-muted transition'
                                >
                                    {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                                </button>
                            </div>

                            {isSignUp && (
                                <p className='text-xs text-faint -mt-1'>
                                    At least {MIN_PASSWORD_LENGTH} characters.
                                </p>
                            )}

                            <button
                                type='submit'
                                disabled={busy}
                                className='w-full h-12 bg-ink text-on-ink text-sm font-semibold rounded-xl hover:bg-ink/90 transition disabled:opacity-60 mt-2'
                            >
                                {submitting
                                    ? (isSignUp ? "Creating account…" : "Signing in…")
                                    : (isSignUp ? "Create Account" : "Sign In")}
                            </button>
                        </form>

                        <div className='flex items-center gap-3 my-7'>
                            <span className='h-px flex-1 bg-line' />
                            <span className='eyebrow'>or continue with</span>
                            <span className='h-px flex-1 bg-line' />
                        </div>

                        <button
                            type='button'
                            onClick={handleGoogleAuth}
                            disabled={busy}
                            className='w-full h-12 flex items-center justify-center gap-2.5 bg-surface border border-line hover:border-line-strong rounded-xl text-sm font-medium transition disabled:opacity-60'
                        >
                            <FcGoogle size={18} />
                            {signingIn ? "Signing in…" : "Google"}
                        </button>

                        <p className='text-center text-xs text-faint leading-relaxed mt-8'>
                            Your resume and answers are used only to generate your
                            interview. {isSignUp && "You start with 100 free credits."}
                        </p>
                    </motion.div>
                </div>
            </div>
        </div>
    )
}

export default Auth
