import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { MotionConfig } from 'motion/react'
import posthog from 'posthog-js'
import { PostHogProvider } from '@posthog/react'
import store from './redux/store.js'
import { initAnalytics } from './utils/analytics.js'

// PostHog starts here, once, at module scope rather than in an effect, so
// StrictMode's double-invoked effects can never initialise it twice. It has to
// run before the first render or the initial pageview is lost. Options and
// privacy rules are in utils/analytics.js.
initAnalytics()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PostHogProvider client={posthog}>
      <BrowserRouter>
        <Provider store={store}>
          {/* index.css turns off CSS transitions under prefers-reduced-motion,
              but motion/react drives its animations from JS and never sees that
              rule — every reveal and fade-in still played. reducedMotion="user"
              is what actually carries the preference through to them. */}
          <MotionConfig reducedMotion='user'>
            <App />
          </MotionConfig>
        </Provider>
      </BrowserRouter>
    </PostHogProvider>
  </StrictMode>,
)
