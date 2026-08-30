import { cert, getApps, initializeApp } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"

let adminApp = null

const PEM_ENVELOPE = /-----BEGIN ([A-Z ]+?)-----([\s\S]*?)-----END \1-----/

/**
 * Service-account keys get mangled on the way into a hosting dashboard. The
 * same key arrives wrapped in quotes, padded with whitespace, with literal \n
 * escapes, with real newlines, with CRLF endings, or with the two mixed — and
 * OpenSSL answers every one of those with "Failed to parse private key", which
 * tells you nothing about which one you are looking at.
 *
 * Rather than guess the mangling, throw the original line breaks away: take the
 * base64 body, strip every space inside it, and re-wrap at the 64 columns PEM
 * expects. Any input whose body survived intact yields the same valid key.
 */
const normalizePrivateKey = (raw) => {
    if (!raw) return undefined

    let key = raw.trim()

    // dotenv strips surrounding quotes locally; dashboards pass them verbatim.
    if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
        key = key.slice(1, -1)
    }

    key = key.replace(/\\n/g, "\n").replace(/\r/g, "").trim()

    const match = key.match(PEM_ENVELOPE)

    // No recognisable envelope. Hand it back untouched so the caller reports a
    // real parse failure instead of us substituting something invented.
    if (!match) return key

    const [, label, body] = match
    // Keep only base64 characters. This drops real newlines, stray spaces from
    // a wrapped textarea, and any literal \n the step above did not catch.
    const base64 = body.replace(/[^A-Za-z0-9+/=]/g, "")

    if (!base64) return key

    return `-----BEGIN ${label}-----\n${base64.match(/.{1,64}/g).join("\n")}\n-----END ${label}-----\n`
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
