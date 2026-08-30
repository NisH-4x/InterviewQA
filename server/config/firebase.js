import { cert, getApps, initializeApp } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"

let adminApp = null

/**
 * Service-account keys get mangled on the way into a hosting dashboard. Between
 * .env quoting, copy-paste and multiline textarea fields, the same key arrives
 * wrapped in quotes, padded with whitespace, with literal \n escapes, with real
 * newlines, or with CRLF endings — and OpenSSL rejects most of those with an
 * error that says nothing useful. Normalise all of them to one real PEM.
 */
const normalizePrivateKey = (raw) => {
    if (!raw) return undefined

    let key = raw.trim()

    // dotenv strips surrounding quotes locally; dashboards pass them verbatim.
    if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
        key = key.slice(1, -1)
    }

    return key
        .replace(/\n/g, "\n")
        .replace(/\r\n/g, "\n")
        .trim()
}

/** Whether all three service-account values are present. Reported by /api/health. */
export const isFirebaseConfigured = () =>
    Boolean(
        process.env.FIREBASE_PROJECT_ID?.trim() &&
        process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
        normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY)
    )

const getAdminApp = () => {
    if (adminApp) return adminApp

    // Reuse an app if one was already initialised (e.g. by nodemon reloading).
    const existing = getApps()
    if (existing.length) {
        adminApp = existing[0]
        return adminApp
    }

    const projectId = process.env.FIREBASE_PROJECT_ID?.trim()
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim()
    const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY)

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
