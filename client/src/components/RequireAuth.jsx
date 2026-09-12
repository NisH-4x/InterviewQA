import React from 'react'
import { useSelector } from 'react-redux'
import { Navigate, useLocation } from 'react-router-dom'

/**
 * Gates a route behind a signed-in session and remembers where the user was
 * headed, so Auth can return them there instead of dumping them on the home
 * page.
 *
 * Renders nothing until the initial session check settles — redirecting on a
 * merely-unknown session would sign the user out on every hard refresh.
 */
function RequireAuth({ children }) {
    const { userData, sessionChecked } = useSelector((state) => state.user)
    const location = useLocation()

    if (!sessionChecked) return null

    if (!userData) {
        return <Navigate to='/login' state={{ from: location }} replace />
    }

    return children
}

export default RequireAuth
