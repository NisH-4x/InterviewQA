import posthog from "posthog-js"

/**
 * PostHog: product analytics, autocapture and session replay.
 *
 * This runs beside the GA4 / Google Tag Manager snippet in index.html, not in
 * place of it. Nothing here touches window.dataLayer, so the two never see
 * each other's events.
 *
 * Without VITE_POSTHOG_PROJECT_TOKEN the module is inert: init is skipped and
 * every export below is a no-op, so a checkout with no token set just runs
 * without analytics instead of logging SDK errors.
 *
 * Privacy, in one place:
 *  - Replay never records the sign-in screens or the profile page
 *    (REPLAY_EXCLUDED_PATHS). Elsewhere every input value is masked.
 *  - Mark any element that shows personal or resume-derived text with the
 *    `ph-sensitive` class. Autocapture then drops its text and attributes, and
 *    replay masks it, so the one class covers both.
 *  - Mark images and file inputs that must not appear at all with
 *    `ph-no-capture`. Replay draws an empty block in their place.
 *  - Replay keeps no network headers or bodies: the API's carry the bearer
 *    token, passwords, resume text and interview answers.
 *  - Custom events carry ids, counts, enums and scores only. Never put names,
 *    emails, free text the user typed, or payment ids into one.
 *  - The signed-in user's name and email are set once as person properties
 *    by identifyUser(), so the Persons view can label them. That is the only
 *    place they are sent.
 */

const token = (import.meta.env.VITE_POSTHOG_PROJECT_TOKEN || "").trim()
const host = (import.meta.env.VITE_POSTHOG_HOST || "https://us.i.posthog.com").trim()

export const analyticsEnabled = Boolean(token)

/** Custom event names. Keep the list here so it stays one reviewable catalogue. */
export const EVENTS = {
    SIGNED_UP: "user_signed_up",                       // { method: "email" | "google" }
    LOGGED_IN: "user_logged_in",                       // { method: "email" | "google" }
    LOGGED_OUT: "user_logged_out",                     // { source: "navbar" | "profile" }

    RESUME_ANALYZED: "resume_analyzed",                // { projects_count, skills_count, file_size_kb }
    RESUME_ANALYSIS_FAILED: "resume_analysis_failed",  // { status, file_size_kb }

    INTERVIEW_STARTED: "interview_started",            // { mode, question_count, used_resume }
    INTERVIEW_START_FAILED: "interview_start_failed",  // { mode, status }
    ANSWER_SUBMITTED: "interview_answer_submitted",    // { question_number, difficulty, timed_out, ... }
    INTERVIEW_COMPLETED: "interview_completed",        // { final_score, question_count }
    REPORT_DOWNLOADED: "interview_report_downloaded",  // { final_score, question_count }

    CHECKOUT_STARTED: "checkout_started",              // { plan_id, credits, amount_inr, currency }
    CHECKOUT_FAILED: "checkout_failed",                // { plan_id, stage, status | code + reason }
    PURCHASE_COMPLETED: "purchase_completed",          // { plan_id, credits, amount_inr, currency }
}

// Routes replay never records. The auth screens hold credentials, and the
// profile page is almost nothing but the user's name, email and photo.
const REPLAY_EXCLUDED_PATHS = ["/login", "/signup", "/auth", "/profile"]

// React Router matches paths case-insensitively and ignores a trailing slash,
// so /Login/ renders the login screen too. The check has to agree with it.
const isReplayExcluded = (pathname = "/") => {
    const path = pathname.toLowerCase().replace(/\/+$/, "") || "/"
    return REPLAY_EXCLUDED_PATHS.includes(path)
}

// Whether replay is currently paused for an excluded route. Starts out
// matching the URL the app loaded on, which is what init is told below.
let replayPaused = false

/**
 * Starts PostHog. Called once from main.jsx, before the first render, so the
 * initial pageview and the replay both begin with the page itself.
 */
export function initAnalytics() {
    if (!analyticsEnabled) {
        if (import.meta.env.DEV) {
            console.info("[analytics] VITE_POSTHOG_PROJECT_TOKEN is not set. PostHog is off.")
        }
        return
    }

    replayPaused = isReplayExcluded(window.location.pathname)

    posthog.init(token, {
        api_host: host,
        defaults: "2026-08-30",

        // Already the default under `defaults`, spelled out because it is the
        // one setting that keeps React Router pageviews correct. PostHog sends a
        // $pageview whenever the History API changes the pathname, which covers
        // <Link>, navigate(), redirects and Back/Forward. Nothing else in the
        // app captures $pageview by hand, so no navigation is counted twice.
        // A change to only the hash or the query string doesn't count.
        capture_pageview: "history_change",
        autocapture: true,

        // Opening the app directly on an excluded route must not record even
        // the first frame. AnalyticsTracker takes over from here on.
        disable_session_recording: replayPaused,

        session_recording: {
            maskAllInputs: true,
            maskInputOptions: { password: true },
            maskTextSelector: ".ph-sensitive",

            // Keep URL, method, status and timing, which is what makes the
            // network tab useful. Drop headers and bodies.
            maskCapturedNetworkRequestFn: (request) => ({
                ...request,
                requestHeaders: undefined,
                requestBody: null,
                responseHeaders: undefined,
                responseBody: null,
            }),
        },
    })
}

/**
 * Pauses replay on excluded routes and resumes it on the way out. Pageviews
 * and custom events carry on regardless; only the recording stops.
 *
 * Only acts on a change, so a re-render on the same route does nothing.
 */
export function syncReplayWithRoute(pathname) {
    if (!analyticsEnabled) return

    const exclude = isReplayExcluded(pathname)
    if (exclude === replayPaused) return

    replayPaused = exclude

    if (exclude) {
        posthog.stopSessionRecording()
    } else {
        // No override, so the project's sampling and trigger settings still apply.
        posthog.startSessionRecording()
    }
}

// Last identity sent this page load, so the Auth handlers and AnalyticsTracker
// (which both see the same sign-in) don't send it twice.
let lastIdentifyKey = null

/**
 * Ties this browser's events to the account and labels the PostHog person.
 *
 * distinct_id is the account's database id: stable across sessions and
 * devices, and unchanged if the user edits their name. The email is never the
 * distinct_id.
 *
 * name and email go on the *person* (as $set via identify), so the Persons
 * view can show who someone is. They are never added to event properties.
 *
 * Takes the user object already returned by the auth endpoints and
 * /current-user; nothing is fetched here.
 */
export function identifyUser(user) {
    if (!analyticsEnabled || !user?._id) return

    const distinctId = String(user._id)

    const personProperties = {}
    if (user.email) personProperties.email = user.email
    if (user.name) personProperties.name = user.name

    // Re-sends when the name changes (e.g. edited on the profile page), and once
    // per page load for a restored session so accounts identified before
    // these properties existed get them too.
    const key = JSON.stringify([distinctId, personProperties.email, personProperties.name])
    if (key === lastIdentifyKey) return
    lastIdentifyKey = key

    // When this browser is already identified as distinctId, posthog-js turns
    // this into a person-property update instead of a new identify.
    posthog.identify(distinctId, personProperties)
}

/**
 * Drops the identified user once the app knows nobody is signed in, whether
 * after Sign out or a session that expired since the last visit. A visitor
 * who was never identified is left alone; resetting them on every page load
 * would split one anonymous visitor into many.
 */
export function forgetUserIfIdentified() {
    if (!analyticsEnabled) return

    lastIdentifyKey = null

    if (posthog.get_property("$user_state") === "identified") {
        posthog.reset()
    }
}

/** posthog.capture, but a no-op when analytics is off. */
export function track(event, properties) {
    if (!analyticsEnabled) return
    posthog.capture(event, properties)
}
