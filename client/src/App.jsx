import React from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Auth from './pages/Auth'
import { useEffect, useState } from 'react'
import api from './utils/api'
import { useDispatch } from 'react-redux'
import { setUserData } from './redux/userSlice'
import InterviewPage from './pages/InterviewPage'
import InterviewHistory from './pages/InterviewHistory'
import Pricing from './pages/Pricing'
import InterviewReport from './pages/InterviewReport'
import ColdStartNotice from './components/ColdStartNotice'
import NotFound from './pages/NotFound'
import Profile from './pages/Profile'
import RequireAuth from './components/RequireAuth'
import ScrollToTop from './components/ScrollToTop'
import AnalyticsTracker from './components/AnalyticsTracker'

// How long the session check may take before we explain the delay to the user.
const SLOW_START_MS = 3500

function App() {

  const dispatch = useDispatch()
  const [sessionLoading, setSessionLoading] = useState(true)
  const [isSlow, setIsSlow] = useState(false)

  useEffect(()=>{
    // The page renders immediately; this only controls the "waking up" notice.
    const slowTimer = setTimeout(() => setIsSlow(true), SLOW_START_MS)

    const getUser = async () => {
      try {
        const result = await api.get("/api/user/current-user")
        dispatch(setUserData(result.data))
      } catch {
        // A 401 here just means "not signed in" — nothing to show the user.
        dispatch(setUserData(null))
      } finally {
        clearTimeout(slowTimer)
        setIsSlow(false)
        setSessionLoading(false)
      }
    }
    getUser()

    return () => clearTimeout(slowTimer)

  },[dispatch])
  return (
    <>
      <ScrollToTop/>
      <AnalyticsTracker/>

      <Routes>
        <Route path='/' element={<Home/>}/>
        <Route path='/login' element={<Auth mode='login'/>}/>
        <Route path='/signup' element={<Auth mode='signup'/>}/>
        {/* The screen used to live at /auth. Kept as a redirect so older links
            and any bookmarked URL still land somewhere real. */}
        <Route path='/auth' element={<Navigate to='/login' replace/>}/>
        <Route path='/pricing' element={<Pricing/>}/>

        {/* Everything below needs a session; RequireAuth sends signed-out
            visitors to /auth and returns them here afterwards. */}
        <Route path='/interview' element={<RequireAuth><InterviewPage/></RequireAuth>}/>
        <Route path='/history' element={<RequireAuth><InterviewHistory/></RequireAuth>}/>
        <Route path='/profile' element={<RequireAuth><Profile/></RequireAuth>}/>
        <Route path='/report/:id' element={<RequireAuth><InterviewReport/></RequireAuth>}/>

        <Route path='*' element={<NotFound/>}/>
      </Routes>

      {sessionLoading && isSlow && <ColdStartNotice/>}
    </>
  )
}

export default App
