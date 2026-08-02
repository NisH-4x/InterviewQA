import express from "express"
import dotenv from "dotenv"
import mongoose from "mongoose"
import connectDb from "./config/connectDb.js"
import cookieParser from "cookie-parser"
dotenv.config()
import cors from "cors"
import authRouter from "./routes/auth.route.js"
import userRouter from "./routes/user.route.js"
import interviewRouter from "./routes/interview.route.js"
import paymentRouter from "./routes/payment.route.js"

const app = express()

// Comma-separated list of allowed frontend origins. See .env.example.
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)

const isDevelopment = process.env.NODE_ENV !== "production"
const LOCALHOST_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/

app.use(cors({
    origin: (origin, callback) => {
        // No Origin header at all: curl, uptime pingers, same-origin requests.
        if (!origin) return callback(null, true)

        if (allowedOrigins.includes(origin)) return callback(null, true)

        // Vite moves to the next free port when 5173 is taken, so in development
        // accept any localhost port instead of pinning one in CLIENT_URL.
        if (isDevelopment && LOCALHOST_ORIGIN.test(origin)) return callback(null, true)

        // Reject by omitting the header — passing an Error would turn a blocked
        // origin into a 500.
        return callback(null, false)
    },
    credentials:true
}))

app.use(express.json())
app.use(cookieParser())

// Cheap liveness probe. No auth, no database query, no CORS requirement — it
// exists so an uptime pinger can keep the free-tier instance from sleeping.
app.get("/api/health", (req, res) => {
    return res.status(200).json({
        status: "ok",
        uptime: Math.round(process.uptime()),
        db: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    })
})

app.use("/api/auth" , authRouter)
app.use("/api/user", userRouter)
app.use("/api/interview" , interviewRouter)
app.use("/api/payment" , paymentRouter)

const PORT = process.env.PORT || 8000
app.listen(PORT , ()=>{
    console.log(`Server running on port ${PORT}`)
    connectDb()
})
