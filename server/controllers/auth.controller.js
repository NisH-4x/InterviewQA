import bcrypt from "bcryptjs"
import genToken from "../config/token.js"
import { clearCookieOptions, cookieOptions } from "../config/cookie.js"
import { verifyFirebaseToken } from "../config/firebase.js"
import User from "../models/user.model.js"

const MIN_PASSWORD_LENGTH = 8
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const normalizeEmail = (email) =>
    typeof email === "string" ? email.trim().toLowerCase() : ""

/**
 * Sets the session cookie and returns the user plus the raw token.
 *
 * The token is in the body as well as the cookie because the client stores it
 * and sends it as a Bearer header — third-party cookies are blocked in some
 * browsers and the app and API are on different domains.
 */
const sendSession = (res, user, status = 200) => {
    const token = genToken(user._id)

    res.cookie("token", token, cookieOptions())

    const { password, ...safeUser } = user.toObject()

    return res.status(status).json({ user: safeUser, token })
}

export const googleAuth = async (req, res) => {
    try {
        const { idToken } = req.body

        if (!idToken) {
            return res.status(400).json({ message: "idToken is required" })
        }

        // The identity comes from the verified token, never from the request body.
        let decoded
        try {
            decoded = await verifyFirebaseToken(idToken)
        } catch (error) {
            console.error("Firebase token verification failed:", error.message)

            // Missing service-account credentials are a server fault. Reporting
            // it as an invalid token sends the user off to debug their Google
            // account for a problem only a deploy can fix.
            if (error.code === "FIREBASE_NOT_CONFIGURED") {
                return res.status(503).json({
                    message: "Google sign-in is unavailable right now. Use email and password instead.",
                })
            }

            return res.status(401).json({ message: "Invalid or expired sign-in token" })
        }

        const email = normalizeEmail(decoded.email)

        if (!email) {
            return res.status(401).json({ message: "Google account has no email address" })
        }

        if (decoded.email_verified === false) {
            return res.status(401).json({ message: "Google account email is not verified" })
        }

        const name = decoded.name || email.split("@")[0]

        let user = await User.findOne({ email })
        const created = !user

        if (created) {
            user = await User.create({ name, email })
        }

        // 201 on first sign-in, so the client can tell a Google sign-up from a
        // returning Google login, the same way /signup already answers 201.
        return sendSession(res, user, created ? 201 : 200)
    } catch (error) {
        console.error("Google auth error:", error)
        return res.status(500).json({ message: "Google auth failed" })
    }
}

export const signUp = async (req, res) => {
    try {
        const name = typeof req.body?.name === "string" ? req.body.name.trim() : ""
        const email = normalizeEmail(req.body?.email)
        const { password } = req.body

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email and password are required" })
        }

        if (!EMAIL_PATTERN.test(email)) {
            return res.status(400).json({ message: "Please enter a valid email address" })
        }

        if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
            return res
                .status(400)
                .json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` })
        }

        const existing = await User.findOne({ email })

        if (existing) {
            return res.status(409).json({ message: "An account with this email already exists" })
        }

        const hashed = await bcrypt.hash(password, 10)

        const user = await User.create({ name, email, password: hashed })

        return sendSession(res, user, 201)
    } catch (error) {
        // A duplicate key here means two signups raced past the check above.
        if (error?.code === 11000) {
            return res.status(409).json({ message: "An account with this email already exists" })
        }

        console.error("Sign up error:", error)
        return res.status(500).json({ message: "Sign up failed" })
    }
}

export const logIn = async (req, res) => {
    try {
        const email = normalizeEmail(req.body?.email)
        const { password } = req.body

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" })
        }

        // password is select:false on the schema, so it has to be asked for.
        const user = await User.findOne({ email }).select("+password")

        // Same message whether the email is unknown or the password is wrong —
        // otherwise this endpoint tells an attacker which emails are registered.
        if (!user || !user.password) {
            return res.status(401).json({ message: "Incorrect email or password" })
        }

        const matches = await bcrypt.compare(password, user.password)

        if (!matches) {
            return res.status(401).json({ message: "Incorrect email or password" })
        }

        return sendSession(res, user)
    } catch (error) {
        console.error("Login error:", error)
        return res.status(500).json({ message: "Login failed" })
    }
}

export const logOut = async (req, res) => {
    try {
        res.clearCookie("token", clearCookieOptions())
        return res.status(200).json({ message: "LogOut Successfully" })
    } catch (error) {
        console.error("Logout error:", error)
        return res.status(500).json({ message: "Logout failed" })
    }
}
