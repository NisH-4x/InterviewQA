import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { MotionConfig } from 'motion/react'
import store from './redux/store.js'

createRoot(document.getElementById('root')).render(
  <StrictMode>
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
  </StrictMode>,
)
