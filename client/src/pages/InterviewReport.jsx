import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../utils/api';
import { getErrorMessage } from '../utils/errorMessage';
import Alert from '../components/Alert';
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


  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="w-full max-w-md space-y-4">
          <Alert message={error} />
          <button
            onClick={() => navigate("/history")}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-semibold transition"
          >
            Back to history
          </button>
        </div>
      </div>
    );
  }

    if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500 text-lg">
          Loading Report...
        </p>
      </div>
    );
  }

  return <Step3Report report={report}/>
}

export default InterviewReport
