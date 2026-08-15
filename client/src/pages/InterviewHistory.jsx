import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { getErrorMessage } from '../utils/errorMessage'
import Alert from '../components/Alert'
import Navbar from '../components/Navbar'
function InterviewHistory() {
    const [interviews, setInterviews] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")
    const navigate = useNavigate()

    useEffect(() => {
        const getMyInterviews = async () => {
            try {
                const result = await api.get("/api/interview/get-interview")

                setInterviews(result.data)

            } catch (error) {
                setError(getErrorMessage(error, "We couldn't load your interview history."))
            } finally {
                setLoading(false)
            }

        }

        getMyInterviews()

    }, [])


    return (
        <>
            <Navbar/>

            <div className='min-h-below-header bg-linear-to-br from-gray-50 to-emerald-50 py-10' >
                <div className='max-w-5xl mx-auto px-4 sm:px-6'>

                {/* No back button — the header handles navigation now. */}
                <div className='mb-8 sm:mb-10 w-full'>
                    <h1 className='text-2xl sm:text-3xl font-bold text-gray-800'>
                        Interview History
                    </h1>
                    <p className='text-gray-500 mt-2 text-sm sm:text-base'>
                        Track your past interviews and performance reports
                    </p>
                </div>


                <Alert message={error} onClose={() => setError("")} className='mb-6' />

                {loading ?
                    <div className='bg-white p-10 rounded-2xl shadow text-center'>
                        <p className='text-gray-500'>Loading your interviews...</p>
                    </div>

                    : interviews.length === 0 ?
                    <div className='bg-white p-10 rounded-2xl shadow text-center'>
                        <p className='text-gray-500'>
                            {error
                                ? "We couldn't load your history. Please refresh to try again."
                                : "No interviews found. Start your first interview."}
                        </p>

                    </div>

                    :

                    <div className='grid gap-6'>
                        {interviews.map((item, index) => (
                            <div key={index}
                            onClick={()=>navigate(`/report/${item._id}`)}
                             className='bg-white p-6 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer border border-gray-100'>
                                <div className='flex flex-col md:flex-row md:items-center md:justify-between gap-4'>
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-800">
                                            {item.role}
                                        </h3>

                                        <p className="text-gray-500 text-sm mt-1">
                                            {item.experience} • {item.mode}
                                        </p>

                                        <p className="text-xs text-gray-400 mt-2">
                                            {new Date(item.createdAt).toLocaleDateString()}
                                        </p>
                                    </div>

                                    <div className='flex items-center gap-6'>

                                        {/* SCORE */}
                                        <div className="text-right">
                                            <p className="text-xl font-bold text-emerald-600">
                                                {item.finalScore || 0}/10
                                            </p>
                                            <p className="text-xs text-gray-400">
                                                Overall Score
                                            </p>
                                        </div>

                                        {/* STATUS BADGE */}
                                        <span
                                            className={`px-4 py-1 rounded-full text-xs font-medium ${item.status === "completed"
                                                    ? "bg-emerald-100 text-emerald-700"
                                                    : "bg-yellow-100 text-yellow-700"
                                                }`}
                                        >
                                            {item.status}
                                        </span>


                                    </div>
                                </div>

                            </div>

                        ))
                        }

                    </div>
                }
                </div>
            </div>
        </>
    )
}

export default InterviewHistory
