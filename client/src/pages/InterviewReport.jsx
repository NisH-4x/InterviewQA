import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../utils/api';
import { getErrorMessage } from '../utils/errorMessage';
import Alert from '../components/Alert';
import Navbar from '../components/Navbar';
import Step3Report from '../components/Step3Report';

function InterviewReport() {
  const {id} = useParams()
  const navigate = useNavigate()
  const [report,setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(()=>{
    const fetchReport = async () => {
      setError("")
      setReport(null)

      try {
        const result = await api.get("/api/interview/report/" + id)

        setReport(result.data)
      } catch (error) {
        setError(getErrorMessage(error, "We couldn't load this report."))
      }
    }

    fetchReport()
  },[id])

  // The header renders in every state, so the page never appears chromeless
  // while loading or after a failure.
  return (
    <>
      <Navbar/>

      {error ? (
        <div className='min-h-below-header flex items-center justify-center px-6'>
          <div className='w-full max-w-sm text-center'>
            <Alert message={error} className='text-left mb-5' />

            <button
              onClick={() => navigate("/history")}
              className='h-11 px-5 bg-ink text-on-ink text-sm font-medium rounded-lg hover:bg-ink/90 transition'
            >
              Back to history
            </button>
          </div>
        </div>
      ) : (
        <Step3Report report={report}/>
      )}
    </>
  )
}

export default InterviewReport
