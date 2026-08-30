import express from "express"
import dotenv from "dotenv"
import mongoose from "mongoose"
import connectDb from "./config/connectDb.js"
import cookieParser from "cookie-parser"
import { isFirebaseConfigured } from "./config/firebase.js"
dotenv.config()
import cors from "cors"
import authRouter from "./routes/auth.route.js"
import userRouter from "./routes/user.route.js"
import interviewRouter from "./routes/interview.route.js"
import paymentRouter from "./routes/payment.route.js"

const app = express()

// Origins are compared without a trailing slash — CLIENT_URL is hand-edited in
// a dashboard and "https://site.app/" is an easy way to lock yourself out.
const normalizeOrigin = (origin) => origin.trim().replace(/\/+$/, "")

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean)

const isDevelopment = process.env.NODE_ENV !== "production"
const LOCALHOST_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/

// Vercel gives every branch and preview build its own hostname, so pinning the
// list to one production domain breaks the frontend on every rename or preview.
const VERCEL_ORIGIN = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.vercel\.app$/i

const isAllowedOrigin = (origin) => {
    if (allowedOrigins.includes(origin)) return true

    if (VERCEL_ORIGIN.test(origin)) return true

    return isDevelopment && LOCALHOST_ORIGIN.test(origin)
}

app.use(cors({
    origin: (origin, callback) => {
        // Same-origin requests, curl, and health checks send no Origin header.
        if (!origin) return callback(null, true)

        if (isAllowedOrigin(normalizeOrigin(origin))) return callback(null, true)

        // A blocked origin surfaces in the browser as an opaque network error,
        // which is indistinguishable from a sleeping server. Leave a trail in
        // the logs so the next person knows which it was.
        console.warn(`[cors] blocked origin: ${origin}`)

        return callback(null, false)
    },
    credentials: true,
}))
app.use(express.json({ limit: "1mb" }))
app.use(cookieParser())

app.get("/api/health", (req, res) => {
    return res.status(200).json({
        status: "ok",
        uptime: Math.round(process.uptime()),
        db: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
        // Google sign-in fails with a 500 when these are absent, which is
        // otherwise only visible by attempting a real login.
        firebase: isFirebaseConfigured() ? "configured" : "missing",
        env: process.env.NODE_ENV || "undefined",
    })
})

app.use("/api/auth" , authRouter)
app.use("/api/user", userRouter)
app.use("/api/interview" , interviewRouter)
app.use("/api/payment" , paymentRouter)

const PORT = process.env.PORT || 8000
app.listen(PORT , ()=>{
    console.log(`Server running on port ${PORT}`)
    // Printed on every boot: a CORS or cookie problem in production is almost
    // always one of these two values being wrong, and the logs are the only
    // place you can check them without a redeploy.
    console.log(`NODE_ENV=${process.env.NODE_ENV || "undefined"}`)
    console.log(`Allowed origins: ${allowedOrigins.join(", ") || "(none)"} (+ *.vercel.app)`)
    connectDb()
})
