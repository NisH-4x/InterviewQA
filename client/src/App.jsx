import React from 'react'
import { Route, Routes } from 'react-router-dom'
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
      <Routes>
        <Route path='/' element={<Home/>}/>
        <Route path='/auth' element={<Auth/>}/>
        <Route path='/interview' element={<InterviewPage/>}/>
        <Route path='/history' element={<InterviewHistory/>}/>
        <Route path='/pricing' element={<Pricing/>}/>
        <Route path='/report/:id' element={<InterviewReport/>}/>
      </Routes>

      {sessionLoading && isSlow && <ColdStartNotice/>}
    </>
  )
}

export default App
