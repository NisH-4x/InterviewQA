import React from 'react'
import { BsRobot } from "react-icons/bs";
import { IoSparkles } from "react-icons/io5";
import { motion } from "motion/react"
import { FcGoogle } from "react-icons/fc";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { signInWithPopup } from 'firebase/auth';
import { auth, provider } from '../utils/firebase';
import api, { clearToken, setToken } from '../utils/api';
import { getErrorMessage } from '../utils/errorMessage';
import Alert from '../components/Alert';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { setUserData } from '../redux/userSlice';

// Mirrors MIN_PASSWORD_LENGTH on the server so the round trip can be skipped.
const MIN_PASSWORD_LENGTH = 8

const EMPTY_FORM = { name: "", email: "", password: "" }

function Auth({isModel = false}) {
    const dispatch = useDispatch()
    const [error, setError] = useState("")
    const [signingIn, setSigningIn] = useState(false)
    const [mode, setMode] = useState("login")
    const [form, setForm] = useState(EMPTY_FORM)
    const [showPassword, setShowPassword] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    const isSignUp = mode === "signup"
    const busy = signingIn || submitting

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
            const response = await signInWithPopup(auth,provider)

            // Send the signed Firebase ID token — the server derives the name
            // and email from it after verifying the signature.
            const idToken = await response.user.getIdToken()

            const result = await api.post("/api/auth/google" , {idToken})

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

    const fieldClass = 'w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-100 disabled:opacity-60'

  return (
    <div className={`
      w-full
      ${isModel ? "py-4" : "min-h-screen bg-[#f3f3f3] flex items-center justify-center px-6 py-20"}
    `}>
        <motion.div
        initial={{opacity:0 , y:-40}}
        animate={{opacity:1 , y:0}}
        transition={{duration:1.05}}
        className={`
        w-full
        ${isModel ? "max-w-md p-8 rounded-3xl" : "max-w-lg p-12 rounded-[32px]"}
        bg-white shadow-2xl border border-gray-200
      `}>
            <div className='flex items-center justify-center gap-3 mb-6'>
                <div className='bg-black text-white p-2 rounded-lg'>
                    <BsRobot size={18}/>

                </div>
                <h2 className='font-semibold text-lg'>InterviewIQ.AI</h2>
            </div>

            <h1 className='text-2xl md:text-3xl font-semibold text-center leading-snug mb-4'>
                Continue with
                <span className='bg-green-100 text-green-600 px-3 py-1 rounded-full inline-flex items-center gap-2'>
                    <IoSparkles size={16}/>
                    AI Smart Interview

                </span>
            </h1>

            <p className='text-gray-500 text-center text-sm md:text-base leading-relaxed mb-6'>
                {isSignUp
                    ? "Create an account to start AI-powered mock interviews and track your progress."
                    : "Sign in to start AI-powered mock interviews, track your progress, and unlock detailed performance insights."}
            </p>

            <div className='flex p-1 bg-gray-100 rounded-full mb-6'>
                {[
                    { key: "login", label: "Sign in" },
                    { key: "signup", label: "Sign up" },
                ].map((tab) => (
                    <button
                        key={tab.key}
                        type='button'
                        onClick={() => switchMode(tab.key)}
                        className={`flex-1 py-2 text-sm rounded-full transition ${
                            mode === tab.key
                                ? "bg-white shadow-sm font-medium text-black"
                                : "text-gray-500 hover:text-gray-700"
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <Alert message={error} onClose={() => setError("")} className='mb-5' />

            <form onSubmit={handleEmailAuth} className='flex flex-col gap-4 mb-6'>
                {isSignUp && (
                    <input
                        type='text'
                        value={form.name}
                        onChange={updateField("name")}
                        placeholder='Full name'
                        autoComplete='name'
                        disabled={busy}
                        className={fieldClass}
                    />
                )}

                <input
                    type='email'
                    value={form.email}
                    onChange={updateField("email")}
                    placeholder='Email address'
                    autoComplete='email'
                    disabled={busy}
                    className={fieldClass}
                />

                <div className='relative'>
                    <input
                        type={showPassword ? "text" : "password"}
                        value={form.password}
                        onChange={updateField("password")}
                        placeholder={isSignUp ? `Password (${MIN_PASSWORD_LENGTH}+ characters)` : "Password"}
                        autoComplete={isSignUp ? "new-password" : "current-password"}
                        disabled={busy}
                        className={`${fieldClass} pr-11`}
                    />
                    <button
                        type='button'
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600'
                    >
                        {showPassword ? <FiEyeOff size={17}/> : <FiEye size={17}/>}
                    </button>
                </div>

                <motion.button
                type='submit'
                disabled={busy}
                whileHover={busy ? undefined : {opacity:0.9 , scale:1.03}}
                whileTap={busy ? undefined : {opacity:1 , scale:0.98}}
                className='w-full py-3 bg-black text-white rounded-full shadow-md disabled:opacity-60'>
                    {submitting
                        ? (isSignUp ? "Creating account..." : "Signing in...")
                        : (isSignUp ? "Create account" : "Sign in")}
                </motion.button>
            </form>

            <div className='flex items-center gap-3 mb-6'>
                <span className='h-px flex-1 bg-gray-200'/>
                <span className='text-xs uppercase tracking-wide text-gray-400'>or</span>
                <span className='h-px flex-1 bg-gray-200'/>
            </div>

            <motion.button
            type='button'
            onClick={handleGoogleAuth}
            disabled={busy}
            whileHover={busy ? undefined : {opacity:0.9 , scale:1.03}}
            whileTap={busy ? undefined : {opacity:1 , scale:0.98}}
            className='w-full flex items-center justify-center gap-3 py-3 bg-white text-black border border-gray-300 rounded-full shadow-sm disabled:opacity-60'>
                <FcGoogle size={20}/>
                {signingIn ? "Signing in..." : "Continue with Google"}


            </motion.button>
        </motion.div>


    </div>
  )
}

export default Auth
