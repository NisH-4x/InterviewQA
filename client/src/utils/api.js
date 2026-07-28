import axios from "axios"

// Backend base URL. Set VITE_SERVER_URL in client/.env (see .env.example).
export const ServerUrl = import.meta.env.VITE_SERVER_URL || "http://localhost:8000"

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
