import axios from "axios"

// Backend base URL. Set VITE_SERVER_URL in client/.env (see .env.example) for
// local work; the deployed value comes from .env.production or the hosting
// dashboard. Trailing slashes are stripped so `${ServerUrl}/api/...` never
// produces a double slash.
const configuredUrl = (import.meta.env.VITE_SERVER_URL || "").trim().replace(/\/+$/, "")

export const ServerUrl = configuredUrl || "http://localhost:8000"

// A production build pointing at localhost can never work: the browser either
// refuses the mixed-content request or connects to nothing. That used to fail
// as a bare "network error", which reads exactly like a sleeping server and
// sends you looking in the wrong place. Say what is actually wrong.
if (import.meta.env.PROD && /^https?:\/\/(localhost|127\.0\.0\.1)/.test(ServerUrl)) {
    console.error(
        `[config] VITE_SERVER_URL is "${ServerUrl}" in a production build. ` +
        "Set it to the deployed API URL in your hosting environment variables " +
        "and redeploy — every request will fail until you do."
    )
}

// The API sleeps on the free tier and takes ~50s to wake. Anything past that is
// a real failure, not a cold start, so requests get cut off rather than hanging
// forever on a page that looks frozen.
const REQUEST_TIMEOUT_MS = 90000

const TOKEN_KEY = "interviewiq_token"

export const getToken = () => {
    try {
        return localStorage.getItem(TOKEN_KEY)
    } catch {
        // localStorage can throw in private-mode Safari.
        return null
    }
}

export const setToken = (token) => {
    if (!token) return
    try {
        localStorage.setItem(TOKEN_KEY, token)
    } catch {
        // Fall back to the session cookie if storage is unavailable.
    }
}

export const clearToken = () => {
    try {
        localStorage.removeItem(TOKEN_KEY)
    } catch {
        // Nothing to do.
    }
}

const api = axios.create({
    baseURL: ServerUrl,
    withCredentials: true,
    timeout: REQUEST_TIMEOUT_MS,
})

// Send the stored token as a Bearer header. The httpOnly cookie is still sent
// alongside it; the header is what keeps auth working in browsers that block
// cross-site cookies (the API and the app are on different domains).
api.interceptors.request.use((config) => {
    const token = getToken()

    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }

    return config
})

// A rejected session is worthless — drop it so the next load starts clean.
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            clearToken()
        }

        return Promise.reject(error)
    }
)

export default api
