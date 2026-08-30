const isProduction = () => process.env.NODE_ENV === "production"

/**
 * Session cookie attributes.
 *
 * In production the frontend (Vercel) and API (Render) are on different sites,
 * so the cookie has to be SameSite=None, which browsers only accept with Secure.
 * Locally both run on localhost — same-site — so Lax works over plain http.
 */
export const cookieOptions = () => ({
    httpOnly: true,
    secure: isProduction(),
    sameSite: isProduction() ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
})

/**
 * clearCookie only removes a cookie when the attributes match the ones it was
 * set with, so this must stay in sync with cookieOptions(). maxAge is dropped
 * because Express sets its own expiry when clearing.
 */
export const clearCookieOptions = () => {
    const { maxAge, ...attributes } = cookieOptions()
    return attributes
}
