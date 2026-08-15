import { cert, getApps, initializeApp } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"

let adminApp = null

const getAdminApp = () => {
    if (adminApp) return adminApp

    // Reuse an app if one was already initialised (e.g. by nodemon reloading).
    const existing = getApps()
    if (existing.length) {
        adminApp = existing[0]
        return adminApp
    }

    const projectId = process.env.FIREBASE_PROJECT_ID
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
    // Render and most dashboards store the key as a single line with literal \n.
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n")

    if (!projectId || !clientEmail || !privateKey) {
        // Tagged so callers can tell "the server has no credentials" apart from
        // "the browser sent a bad token" — the two need opposite responses.
        const error = new Error(
            "Firebase Admin is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY."
        )
        error.code = "FIREBASE_NOT_CONFIGURED"
        throw error
    }

    adminApp = initializeApp({
        credential: cert({ projectId, clientEmail, privateKey }),
    })

    return adminApp
}

/**
 * Verifies a Firebase ID token issued to the browser by Google sign-in.
 * Throws if the token is missing, malformed, expired, or not issued for this project.
 * Returns the decoded token (email, name, uid, email_verified, ...).
 */
export const verifyFirebaseToken = async (idToken) => {
    if (!idToken || typeof idToken !== "string") {
        throw new Error("No ID token provided")
    }

    return await getAuth(getAdminApp()).verifyIdToken(idToken)
}
