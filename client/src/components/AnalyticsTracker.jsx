import { useEffect, useLayoutEffect } from 'react'
import { useSelector } from 'react-redux'
import { useLocation } from 'react-router-dom'
import { forgetUserIfIdentified, identifyUser, syncReplayWithRoute } from '../utils/analytics'

/**
 * Keeps PostHog in step with the router and the signed-in user.
 *
 * Pageviews are not sent from here. PostHog captures them itself on every
 * History API change (see capture_pageview in utils/analytics.js), and
 * sending them here as well would count every navigation twice.
 *
 * Mounted once inside the router; renders nothing.
 */
function AnalyticsTracker() {
    const { pathname } = useLocation()
    const { userData, sessionChecked } = useSelector((state) => state.user)
    const userId = userData?._id
    const email = userData?.email
    const name = userData?.name

    // Layout effect so recording stops before the browser paints an excluded
    // page. A passive effect could run after replay had already taken in the
    // new page's DOM.
    useLayoutEffect(() => {
        syncReplayWithRoute(pathname)
    }, [pathname])

    // Waits for the initial session check, because userData is null on a hard
    // refresh until /current-user answers. Treating that moment as "signed
    // out" would reset the user on every reload.
    // This is also what labels a restored session (hard refresh) with the
    // name and email from /current-user.
    // Keyed on id, email and name only: userData also changes when credits or
    // the avatar do, and neither of those matters to PostHog. A name edited on
    // the profile page does, so it re-identifies.
    useEffect(() => {
        if (!sessionChecked) return

        if (userId) {
            identifyUser({ _id: userId, email, name })
        } else {
            forgetUserIfIdentified()
        }
    }, [sessionChecked, userId, email, name])

    return null
}

export default AnalyticsTracker
