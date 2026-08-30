/**
 * Turns an axios failure into something worth showing a user.
 *
 * The API returns `{ message }` on every error path, so that is preferred.
 * Network failures have no response at all — those get a message that explains
 * the free-tier cold start rather than a bare "Network Error".
 */
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
    const serverMessage = error?.response?.data?.message

    if (typeof serverMessage === "string" && serverMessage.trim()) {
        return serverMessage
    }

    const status = error?.response?.status

    if (status === 401) {
        return "Your session has expired. Please sign in again."
    }

    if (status === 413) {
        return "That file is too large. Please upload a PDF under 5 MB."
    }

    if (status >= 500) {
        return "The server ran into a problem. Please try again in a moment."
    }

    // Waited the full timeout and heard nothing back.
    if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
        return "The server took too long to respond. Please try again in a moment."
    }

    // No response — request never landed.
    if (error?.request) {
        return "Can't reach the server. It may still be waking up — wait a few seconds and try again."
    }

    return fallback
}
