import React from 'react'
import { motion } from "motion/react"
import {
    FaUserTie,
    FaBriefcase,
    FaFileUpload,
    FaMicrophoneAlt,
    FaChartLine,
} from "react-icons/fa";
import { useState } from 'react';
import api from '../utils/api';
import { getErrorMessage } from '../utils/errorMessage';
import Alert from './Alert';
import { useDispatch, useSelector } from 'react-redux';
import { setUserData } from '../redux/userSlice';
function Step1SetUp({ onStart }) {
    const {userData}= useSelector((state)=>state.user)
    const dispatch = useDispatch()
    const [role, setRole] = useState("");
    const [experience, setExperience] = useState("");
    const [mode, setMode] = useState("Technical");
    const [resumeFile, setResumeFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [projects, setProjects] = useState([]);
    const [skills, setSkills] = useState([]);
    const [resumeText, setResumeText] = useState("");
    const [analysisDone, setAnalysisDone] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [resumeSkipped, setResumeSkipped] = useState(false);
    const [error, setError] = useState("");

    // A selected-but-unread resume means the questions would silently ignore it,
    // so hold the interview until the analysis lands (or the user opts out).
    const awaitingAnalysis = Boolean(resumeFile) && !analysisDone && !resumeSkipped;

    const handleUploadResume = async (file = resumeFile) => {
        if (!file || analyzing) return;
        setAnalyzing(true)
        setError("")

        const formdata = new FormData()
        formdata.append("resume", file)

        try {
            const result = await api.post("/api/interview/resume", formdata)

            setRole(result.data.role || "");
            setExperience(result.data.experience || "");
            setProjects(result.data.projects || []);
            setSkills(result.data.skills || []);
            setResumeText(result.data.resumeText || "");
            setAnalysisDone(true);

            setAnalyzing(false);

        } catch (error) {
            setError(getErrorMessage(error, "We couldn't read that resume. Try a different PDF, or continue without it."))
            setAnalyzing(false);
        }
    }

    const handleSelectResume = (file) => {
        if (!file) return;

        // New file, so drop anything carried over from the previous one.
        setResumeFile(file);
        setAnalysisDone(false);
        setResumeSkipped(false);
        setProjects([]);
        setSkills([]);
        setResumeText("");
        setError("");

        handleUploadResume(file);
    }

    const handleStart = async () => {
        if (awaitingAnalysis) return;
        setLoading(true)
        setError("")
        try {
           const result = await api.post("/api/interview/generate-questions" , {role, experience, mode , resumeText, projects, skills })
           if(userData){
            dispatch(setUserData({...userData , credits:result.data.creditsLeft}))
           }
           setLoading(false)
           onStart(result.data)

        } catch (error) {
            setError(getErrorMessage(error, "We couldn't start the interview. Please try again."))
            setLoading(false)
        }
    }
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            className='min-h-below-header flex items-center justify-center px-4 py-10'>

            <div className='w-full max-w-6xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl grid md:grid-cols-2 overflow-hidden'>

                <motion.div
                    initial={{ x: -80, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.7 }}
                    className='relative bg-gradient-to-br from-green-50 to-green-100 p-6 sm:p-10 lg:p-12 flex flex-col justify-center'>

                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-800 mb-4 sm:mb-6">
                        Start Your AI Interview
                    </h2>

                    <p className="text-sm sm:text-base text-gray-600 mb-6 sm:mb-10">
                        Practice real interview scenarios powered by AI.
                        Improve communication, technical skills, and confidence.
                    </p>

                    <div className='space-y-5'>

                        {
                            [
                                {
                                    icon: <FaUserTie className="text-green-600 text-xl" />,
                                    text: "Choose Role & Experience",
                                },
                                {
                                    icon: <FaMicrophoneAlt className="text-green-600 text-xl" />,
                                    text: "Smart Voice Interview",
                                },
                                {
                                    icon: <FaChartLine className="text-green-600 text-xl" />,
                                    text: "Performance Analytics",
                                },
                            ].map((item, index) => (
                                <motion.div key={index}
                                    initial={{ y: 30, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    transition={{ delay: 0.3 + index * 0.15 }}
                                    whileHover={{ scale: 1.03 }}
                                    className='flex items-center space-x-4 bg-white p-4 rounded-xl shadow-sm cursor-pointer'>
                                    {item.icon}
                                    <span className='text-gray-700 font-medium'>{item.text}</span>

                                </motion.div>
                            ))
                        }
                    </div>



                </motion.div>



                <motion.div
                    initial={{ x: 80, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.7 }}
                    className="p-6 sm:p-10 lg:p-12 bg-white">

                    <h2 className='text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-6 sm:mb-8'>
                        Interview SetUp
                    </h2>


                    <div className='space-y-6'>

                        <div className='relative'>
                            <FaUserTie className='absolute top-4 left-4 text-gray-400' />

                            <input type='text' placeholder='Enter role'
                                className='w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition'
                                onChange={(e) => setRole(e.target.value)} value={role} />
                        </div>


                        <div className='relative'>
                            <FaBriefcase className='absolute top-4 left-4 text-gray-400' />

                            <input type='text' placeholder='Experience (e.g. 2 years)'
                                className='w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition'
                                onChange={(e) => setExperience(e.target.value)} value={experience} />



                        </div>

                        <select value={mode}
                            onChange={(e) => setMode(e.target.value)}
                            className='w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition'>

                            <option value="Technical">Technical Interview</option>
                            <option value="HR">HR Interview</option>

                        </select>

                        {!analysisDone && (
                            <motion.div
                                whileHover={{ scale: 1.02 }}
                                onClick={() => document.getElementById("resumeUpload").click()}
                                className='border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-green-500 hover:bg-green-50 transition'>

                                <FaFileUpload className='text-4xl mx-auto text-green-600 mb-3' />

                                <input type="file"
                                    accept="application/pdf"
                                    id="resumeUpload"
                                    className='hidden'
                                    onChange={(e) => handleSelectResume(e.target.files[0])} />

                                <p className='text-gray-600 font-medium'>
                                    {resumeFile ? resumeFile.name : "Click to upload resume (Optional)"}
                                </p>

                                {analyzing && (
                                    <p className='mt-3 text-sm text-gray-500'>
                                        Reading your resume...
                                    </p>
                                )}

                                {resumeFile && !analyzing && (
                                    <div className='mt-4 flex flex-wrap items-center justify-center gap-3'>
                                        <motion.button
                                            whileHover={{ scale: 1.02 }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleUploadResume()
                                            }}

                                            className='bg-gray-900 text-white px-5 py-2 rounded-lg hover:bg-gray-800 transition'>
                                            Retry Analysis
                                        </motion.button>

                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setResumeSkipped(true);
                                            }}
                                            className='text-sm text-gray-500 underline hover:text-gray-700 transition'>
                                            Continue without resume
                                        </button>
                                    </div>
                                )}

                            </motion.div>


                        )}

                        {analysisDone && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className='bg-gray-50 border border-gray-200 rounded-xl p-5 space-y-4'>
                                <h3 className='text-lg font-semibold text-gray-800'>
                                    Resume Analysis Result</h3>

                                {projects.length > 0 && (
                                    <div>
                                        <p className='font-medium text-gray-700 mb-1'>
                                            Projects:</p>

                                        <ul className='list-disc list-inside text-gray-600 space-y-1'>
                                            {projects.map((p, i) => (
                                                <li key={i}>{p}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {skills.length > 0 && (
                                    <div>
                                        <p className='font-medium text-gray-700 mb-1'>
                                            Skills:</p>

                                        <div className='flex flex-wrap gap-2'>
                                            {skills.map((s, i) => (
                                                <span key={i} className='bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm'>{s}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                            </motion.div>
                        )}


                        <Alert message={error} onClose={() => setError("")} />

                        {awaitingAnalysis && !analyzing && (
                            <p className='text-sm text-amber-600'>
                                Your resume hasn't been read yet. Retry the analysis so the questions
                                match it, or continue without it.
                            </p>
                        )}

                        <motion.button
                        onClick={handleStart}
                            disabled={!role || !experience || loading || awaitingAnalysis}
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.95 }}
                            className='w-full disabled:bg-gray-600 disabled:cursor-not-allowed bg-green-600 hover:bg-green-700 text-white py-3 rounded-full text-lg font-semibold transition duration-300 shadow-md'>
                            {loading ? "Starting..." : analyzing ? "Reading resume..." : "Start Interview"}


                        </motion.button>
                    </div>

                </motion.div>
            </div>

        </motion.div>
    )
}

export default Step1SetUp
