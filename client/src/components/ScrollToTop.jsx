import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

/**
 * Resets the window scroll on navigation.
 *
 * React Router leaves the scroll position untouched between routes, so moving
 * from the bottom of a long page (Pricing) to another one lands you mid-page.
 *
 * Back and forward are deliberately excluded: on a POP the browser restores the
 * position the user left, which is what those buttons are expected to do.
 * A hash target wins over both — that is the one case where a link means
 * "somewhere other than the top".
 *
 * Mounted once inside the router; renders nothing.
 */
function ScrollToTop() {
    const { pathname, hash } = useLocation()
    const navigationType = useNavigationType()

    // Layout effect rather than effect: this runs before paint, so the new page
    // never flashes at the old scroll position.
    useLayoutEffect(() => {
        if (navigationType === "POP") return

        if (hash) {
            const target = document.getElementById(decodeURIComponent(hash.slice(1)))

            if (target) {
                target.scrollIntoView()
                return
            }
        }

        window.scrollTo(0, 0)
    }, [pathname, hash, navigationType])

    return null
}

export default ScrollToTop
