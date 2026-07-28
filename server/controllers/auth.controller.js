import genToken from "../config/token.js"
import { clearCookieOptions, cookieOptions } from "../config/cookie.js"
import { verifyFirebaseToken } from "../config/firebase.js"
import User from "../models/user.model.js"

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
            return res.status(401).json({ message: "Invalid or expired sign-in token" })
        }

        const email = decoded.email

        if (!email) {
            return res.status(401).json({ message: "Google account has no email address" })
        }

        if (decoded.email_verified === false) {
            return res.status(401).json({ message: "Google account email is not verified" })
        }

        const name = decoded.name || email.split("@")[0]

        let user = await User.findOne({ email })

        if (!user) {
            user = await User.create({ name, email })
        }

        const token = genToken(user._id)

        res.cookie("token", token, cookieOptions())

        // token is also returned so the client can store it and send it as a
        // Bearer header when third-party cookies are blocked.
        return res.status(200).json({ user, token })
    } catch (error) {
        console.error("Google auth error:", error)
        return res.status(500).json({ message: "Google auth failed" })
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
