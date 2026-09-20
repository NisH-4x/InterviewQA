import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../utils/api';
import { getErrorMessage } from '../utils/errorMessage';
import Alert from '../components/Alert';
import Navbar from '../components/Navbar';
import Step3Report from '../components/Step3Report';

function InterviewReport() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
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
  }, [id])

  // The header renders in every state, so the page never appears chromeless
  // while loading or after a failure.
  return (
    <>
      <Navbar />

      {error ? (
        <div className='min-h-below-header grid place-items-center px-5 py-20'>
          <div className='card rounded-3xl p-8 sm:p-10 w-full max-w-md text-center'>
            <h1 className='display text-[26px] mb-4'>
              We couldn't open this report
            </h1>

            <Alert message={error} className='text-left mb-7' />

            <button
              onClick={() => navigate("/history")}
              className='h-11 px-6 bg-accent hover:bg-accent-hover text-white text-sm font-bold rounded-full transition-colors'
            >
              Back to history
            </button>
          </div>
        </div>
      ) : (
        <Step3Report report={report} />
      )}
    </>
  )
}

export default InterviewReport
