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

            <div className='w-full max-w-6xl bg-surface border border-line rounded-2xl sm:rounded-3xl grid md:grid-cols-2 overflow-hidden'>

                <motion.div
                    initial={{ x: -80, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.7 }}
                    className='relative bg-gradient-to-br from-raised to-surface border-r border-line p-6 sm:p-10 lg:p-12 flex flex-col justify-center'>

                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-ink mb-4 sm:mb-6">
                        Start Your AI Interview
                    </h2>

                    <p className="text-sm sm:text-base text-muted mb-6 sm:mb-10">
                        Practice real interview scenarios powered by AI.
                        Improve communication, technical skills, and confidence.
                    </p>

                    <div className='space-y-5'>

                        {
                            [
                                {
                                    icon: <FaUserTie className="text-accent text-xl" />,
                                    text: "Choose Role & Experience",
                                },
                                {
                                    icon: <FaMicrophoneAlt className="text-accent text-xl" />,
                                    text: "Smart Voice Interview",
                                },
                                {
                                    icon: <FaChartLine className="text-accent text-xl" />,
                                    text: "Performance Analytics",
                                },
                            ].map((item, index) => (
                                <motion.div key={index}
                                    initial={{ y: 30, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    transition={{ delay: 0.3 + index * 0.15 }}
                                    whileHover={{ scale: 1.03 }}
                                    className='flex items-center space-x-4 bg-surface border border-line p-4 rounded-xl cursor-pointer'>
                                    {item.icon}
                                    <span className='text-ink font-medium'>{item.text}</span>

                                </motion.div>
                            ))
                        }
                    </div>



                </motion.div>



                <motion.div
                    initial={{ x: 80, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.7 }}
                    className="p-6 sm:p-10 lg:p-12 bg-surface">

                    <h2 className='text-xl sm:text-2xl lg:text-3xl font-bold text-ink mb-6 sm:mb-8'>
                        Interview SetUp
                    </h2>


                    <div className='space-y-6'>

                        <div className='relative'>
                            <FaUserTie className='absolute top-4 left-4 text-faint' />

                            <input type='text' placeholder='Enter role'
                                className='w-full pl-12 pr-4 py-3 border border-line rounded-xl focus:ring-2 focus:ring-accent/40 focus:border-line-strong outline-none transition'
                                onChange={(e) => setRole(e.target.value)} value={role} />
                        </div>


                        <div className='relative'>
                            <FaBriefcase className='absolute top-4 left-4 text-faint' />

                            <input type='text' placeholder='Experience (e.g. 2 years)'
                                className='w-full pl-12 pr-4 py-3 border border-line rounded-xl focus:ring-2 focus:ring-accent/40 focus:border-line-strong outline-none transition'
                                onChange={(e) => setExperience(e.target.value)} value={experience} />



                        </div>

                        <select value={mode}
                            onChange={(e) => setMode(e.target.value)}
                            className='w-full py-3 px-4 border border-line rounded-xl focus:ring-2 focus:ring-accent/40 focus:border-line-strong outline-none transition'>

                            <option value="Technical">Technical Interview</option>
                            <option value="HR">HR Interview</option>

                        </select>

                        {!analysisDone && (
                            <motion.div
                                whileHover={{ scale: 1.02 }}
                                onClick={() => document.getElementById("resumeUpload").click()}
                                className='border-2 border-dashed border-line-strong rounded-xl p-8 text-center cursor-pointer hover:border-accent hover:bg-accent-soft transition'>

                                <FaFileUpload className='text-4xl mx-auto text-accent mb-3' />

                                <input type="file"
                                    accept="application/pdf"
                                    id="resumeUpload"
                                    className='hidden'
                                    onChange={(e) => handleSelectResume(e.target.files[0])} />

                                <p className='text-muted font-medium'>
                                    {resumeFile ? resumeFile.name : "Click to upload resume (Optional)"}
                                </p>

                                {analyzing && (
                                    <p className='mt-3 text-sm text-muted'>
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

                                            className='bg-ink text-on-ink px-5 py-2 rounded-lg hover:bg-ink/90 transition'>
                                            Retry Analysis
                                        </motion.button>

                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setResumeSkipped(true);
                                            }}
                                            className='text-sm text-muted underline hover:text-ink transition'>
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
                                className='bg-raised border border-line rounded-xl p-5 space-y-4'>
                                <h3 className='text-lg font-semibold text-ink'>
                                    Resume Analysis Result</h3>

                                {projects.length > 0 && (
                                    <div>
                                        <p className='font-medium text-ink mb-1'>
                                            Projects:</p>

                                        <ul className='list-disc list-inside text-muted space-y-1'>
                                            {projects.map((p, i) => (
                                                <li key={i}>{p}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {skills.length > 0 && (
                                    <div>
                                        <p className='font-medium text-ink mb-1'>
                                            Skills:</p>

                                        <div className='flex flex-wrap gap-2'>
                                            {skills.map((s, i) => (
                                                <span key={i} className='bg-accent-soft text-accent px-3 py-1 rounded-full text-sm'>{s}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                            </motion.div>
                        )}


                        <Alert message={error} onClose={() => setError("")} />

                        {awaitingAnalysis && !analyzing && (
                            <p className='text-sm text-warn'>
                                Your resume hasn't been read yet. Retry the analysis so the questions
                                match it, or continue without it.
                            </p>
                        )}

                        <motion.button
                        onClick={handleStart}
                            disabled={!role || !experience || loading || awaitingAnalysis}
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.95 }}
                            className='w-full disabled:opacity-50 disabled:cursor-not-allowed bg-accent hover:bg-accent/90 text-on-ink py-3 rounded-full text-lg font-semibold transition duration-300'>
                            {loading ? "Starting..." : analyzing ? "Reading resume..." : "Start Interview"}


                        </motion.button>
                    </div>

                </motion.div>
            </div>

        </motion.div>
    )
}

export default Step1SetUp
