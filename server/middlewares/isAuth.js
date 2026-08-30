import jwt from "jsonwebtoken"

/**
 * Accepts the session token from either an Authorization: Bearer header
 * (used when the client keeps the token in localStorage) or the httpOnly
 * cookie. The header wins so that browsers which block cross-site cookies
 * still authenticate.
 */
const extractToken = (req) => {
    const header = req.headers.authorization || ""

    if (header.startsWith("Bearer ")) {
        const bearer = header.slice(7).trim()
        if (bearer) return bearer
    }

    return req.cookies?.token || null
}

const isAuth = async (req, res, next) => {
    const token = extractToken(req)

    if (!token) {
        return res.status(401).json({ message: "Not authenticated" })
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET)

        if (!payload?.userId) {
            return res.status(401).json({ message: "Invalid session token" })
        }

        req.userId = payload.userId
        return next()
    } catch (error) {
        // Do not echo the verification error back to the client.
        return res.status(401).json({ message: "Session expired or invalid" })
    }
}

export default isAuth
