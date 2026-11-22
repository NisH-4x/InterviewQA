import React, { useRef, useState } from 'react'
import { motion } from "motion/react"
import { FiArrowRight, FiUploadCloud, FiFileText, FiCheck, FiCpu, FiUser } from "react-icons/fi";
import api from '../utils/api';
import { getErrorMessage } from '../utils/errorMessage';
import Alert from './Alert';
import { useDispatch, useSelector } from 'react-redux';
import { setUserData } from '../redux/userSlice';
import { EVENTS, track } from '../utils/analytics';

const MODES = [
    {
        value: "Technical",
        label: "Technical",
        hint: "Role-specific questions, scored on correctness.",
        icon: <FiCpu size={17} />,
    },
    {
        value: "HR",
        label: "HR",
        hint: "Behavioural questions, scored on structure.",
        icon: <FiUser size={17} />,
    },
]

const fieldClass = 'w-full h-12 bg-white border border-line rounded-xl px-4 text-[15px] text-ink outline-none transition-colors placeholder:text-faint/60 hover:border-line-strong focus:border-accent'

function Step1SetUp({ onStart }) {
    const { userData } = useSelector((state) => state.user)
    const dispatch = useDispatch()
    const fileInputRef = useRef(null)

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

        // Counts and size only. What the resume says never leaves for PostHog.
        const fileSizeKb = Math.round(file.size / 1024)

        try {
            const result = await api.post("/api/interview/resume", formdata)

            setRole(result.data.role || "");
            setExperience(result.data.experience || "");
            setProjects(result.data.projects || []);
            setSkills(result.data.skills || []);
            setResumeText(result.data.resumeText || "");
            setAnalysisDone(true);

            setAnalyzing(false);

            track(EVENTS.RESUME_ANALYZED, {
                projects_count: result.data.projects?.length ?? 0,
                skills_count: result.data.skills?.length ?? 0,
                file_size_kb: fileSizeKb,
            })

        } catch (error) {
            track(EVENTS.RESUME_ANALYSIS_FAILED, {
                status: error.response?.status ?? null,
                file_size_kb: fileSizeKb,
            })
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
            const result = await api.post("/api/interview/generate-questions", { role, experience, mode, resumeText, projects, skills })
            if (userData) {
                dispatch(setUserData({ ...userData, credits: result.data.creditsLeft }))
            }

            // Role and experience are typed by the user, so they stay out.
            // Mode is one of two fixed values.
            track(EVENTS.INTERVIEW_STARTED, {
                mode,
                question_count: result.data.questions?.length ?? 0,
                used_resume: Boolean(resumeText),
            })

            setLoading(false)
            onStart(result.data)

        } catch (error) {
            // A 400 here is usually "not enough credits".
            track(EVENTS.INTERVIEW_START_FAILED, {
                mode,
                status: error.response?.status ?? null,
            })
            setError(getErrorMessage(error, "We couldn't start the interview. Please try again."))
            setLoading(false)
        }
    }

    const disabled = !role || !experience || loading || awaitingAnalysis || analyzing

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className='max-w-6xl mx-auto px-5 sm:px-6 py-10 md:py-14'
        >
            <div className='max-w-2xl'>
                <h1 className='display display-2'>
                    Set up your <span className='gradient-text'>interview</span>
                </h1>
                <p className='text-[16px] leading-relaxed mt-4'>
                    The role and experience shape the questions. Add a resume and
                    they'll be written around your actual projects instead of a
                    generic bank.
                </p>
            </div>

            <div className='grid lg:grid-cols-12 gap-6 mt-10'>

                {/* ================================ FORM ================================ */}
                <div className='lg:col-span-8 card rounded-3xl p-6 sm:p-8 space-y-7'>

                    <div className='grid sm:grid-cols-2 gap-5'>
                        <div>
                            <label htmlFor='role' className='block text-sm font-bold text-ink mb-2'>Role</label>
                            <input
                                id='role'
                                type='text'
                                placeholder='Frontend Engineer'
                                className={fieldClass}
                                onChange={(e) => setRole(e.target.value)}
                                value={role}
                            />
                        </div>

                        <div>
                            <label htmlFor='experience' className='block text-sm font-bold text-ink mb-2'>Experience</label>
                            <input
                                id='experience'
                                type='text'
                                placeholder='2 years'
                                className={fieldClass}
                                onChange={(e) => setExperience(e.target.value)}
                                value={experience}
                            />
                        </div>
                    </div>

                    {/* Two options shown as two choices rather than hidden inside a
                        select — a dropdown that only ever holds two items costs a
                        click and hides the difference between them, which here is
                        the whole decision. */}
                    <fieldset>
                        <legend className='text-sm font-bold text-ink mb-2'>Interview type</legend>

                        <div className='grid sm:grid-cols-2 gap-3'>
                            {MODES.map((option) => {
                                const selected = mode === option.value

                                return (
                                    <label
                                        key={option.value}
                                        className={`cursor-pointer rounded-2xl border p-4 transition-colors ${
                                            selected
                                                ? "border-accent bg-accent-soft"
                                                : "border-line hover:border-line-strong"
                                        }`}
                                    >
                                        <input
                                            type='radio'
                                            name='mode'
                                            value={option.value}
                                            checked={selected}
                                            onChange={(e) => setMode(e.target.value)}
                                            className='sr-only'
                                        />

                                        <span className='flex items-center gap-2.5'>
                                            <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${
                                                selected ? "bg-accent text-white" : "bg-sunken text-muted"
                                            }`}>
                                                {option.icon}
                                            </span>

                                            <span className={`text-[15px] font-bold ${selected ? "text-accent" : "text-ink"}`}>
                                                {option.label}
                                            </span>

                                            {selected && (
                                                <span className='ml-auto w-5 h-5 rounded-full bg-accent text-white grid place-items-center shrink-0'>
                                                    <FiCheck size={12} strokeWidth={3} />
                                                </span>
                                            )}
                                        </span>

                                        <span className='block text-sm leading-relaxed mt-2.5'>{option.hint}</span>
                                    </label>
                                )
                            })}
                        </div>
                    </fieldset>

                    {/* =============================== RESUME =============================== */}
                    <div>
                        <p className='text-sm font-bold text-ink mb-2'>
                            Resume <span className='font-medium text-faint'>· optional</span>
                        </p>

                        {/* ph-no-capture: replay masks every input except file
                            inputs, whose value (the file name) it records as is. */}
                        <input
                            ref={fileInputRef}
                            type='file'
                            accept='application/pdf'
                            className='ph-no-capture hidden'
                            onChange={(e) => handleSelectResume(e.target.files[0])}
                        />

                        {!analysisDone ? (
                            <div className='rounded-2xl border-2 border-dashed border-line'>
                                <button
                                    type='button'
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={analyzing}
                                    className='w-full px-6 py-8 text-center rounded-2xl hover:bg-raised transition-colors disabled:opacity-60'
                                >
                                    <span className='w-12 h-12 mx-auto rounded-2xl grid place-items-center text-white bg-gradient-to-br from-grad-from to-grad-via'>
                                        <FiUploadCloud size={21} />
                                    </span>

                                    {/* File names are often the user's full name. */}
                                    <span className='ph-sensitive block text-[15px] font-bold text-ink mt-4'>
                                        {resumeFile ? resumeFile.name : "Attach a PDF resume"}
                                    </span>

                                    <span className='block text-sm mt-1'>
                                        {analyzing
                                            ? "Reading it now…"
                                            : resumeFile
                                                ? "Not read yet — retry below, or continue without it."
                                                : "Questions will reference your projects by name."}
                                    </span>
                                </button>

                                {resumeFile && !analyzing && (
                                    <div className='flex flex-wrap items-center justify-center gap-3 px-6 pb-6'>
                                        <button
                                            type='button'
                                            onClick={() => handleUploadResume()}
                                            className='h-10 px-5 bg-accent hover:bg-accent-hover text-white text-sm font-bold rounded-full transition-colors'
                                        >
                                            Retry analysis
                                        </button>

                                        <button
                                            type='button'
                                            onClick={() => setResumeSkipped(true)}
                                            className='h-10 px-5 border border-line hover:border-line-strong text-ink text-sm font-bold rounded-full transition-colors'
                                        >
                                            Continue without it
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                className='rounded-2xl border border-good/25 bg-good-soft p-5'
                            >
                                <div className='flex items-center justify-between gap-3 mb-4'>
                                    <span className='inline-flex items-center gap-2 text-sm font-bold text-good'>
                                        <FiCheck size={15} strokeWidth={3} />
                                        Resume read
                                    </span>

                                    <button
                                        type='button'
                                        onClick={() => fileInputRef.current?.click()}
                                        className='text-sm font-bold text-muted hover:text-ink transition-colors'
                                    >
                                        Replace
                                    </button>
                                </div>

                                {/* Projects and skills come straight out of the resume. */}
                                {projects.length > 0 && (
                                    <div className='ph-sensitive mb-4'>
                                        <p className='eyebrow mb-2'>Projects found</p>
                                        <ul className='space-y-1.5'>
                                            {projects.map((p, i) => (
                                                <li key={i} className='flex items-start gap-2.5 text-sm'>
                                                    <FiFileText size={14} className='mt-0.5 shrink-0 text-good' />
                                                    {p}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {skills.length > 0 && (
                                    <div className='ph-sensitive'>
                                        <p className='eyebrow mb-2'>Skills found</p>
                                        <div className='flex flex-wrap gap-1.5'>
                                            {skills.map((s, i) => (
                                                <span key={i} className='text-xs font-bold text-ink bg-white border border-line px-2.5 py-1 rounded-full'>
                                                    {s}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </div>

                    <Alert message={error} onClose={() => setError("")} />

                    {awaitingAnalysis && !analyzing && (
                        <p className='text-sm font-semibold text-warn leading-relaxed'>
                            Your resume hasn't been read yet. Retry the analysis so the
                            questions match it, or continue without it.
                        </p>
                    )}
                </div>

                {/* =============================== SUMMARY =============================== */}
                <aside className='lg:col-span-4'>
                    <div className='card rounded-3xl p-6 sm:p-7 lg:sticky lg:top-24'>
                        <h2 className='display text-[19px] mb-5'>Before you start</h2>

                        <dl className='space-y-3.5'>
                            {[
                                { k: "Questions", v: "5" },
                                { k: "Cost", v: "50 credits" },
                                { k: "You have", v: `${userData?.credits ?? 0} credits` },
                            ].map((row) => (
                                <div key={row.k} className='flex items-center justify-between gap-4 text-sm'>
                                    <dt>{row.k}</dt>
                                    <dd className='font-bold text-ink tabular-nums'>{row.v}</dd>
                                </div>
                            ))}
                        </dl>

                        <button
                            onClick={handleStart}
                            disabled={disabled}
                            className='group w-full h-12 mt-7 text-white text-[15px] font-bold rounded-full transition-opacity inline-flex items-center justify-center gap-2 bg-gradient-to-r from-grad-from to-grad-via hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed'
                        >
                            {loading ? "Generating questions…" : analyzing ? "Reading resume…" : "Start interview"}
                            {!loading && !analyzing && (
                                <FiArrowRight size={16} className='group-hover:translate-x-0.5 transition-transform' />
                            )}
                        </button>

                        <p className='text-xs text-faint leading-relaxed mt-4'>
                            50 credits are deducted when the questions are generated.
                        </p>
                    </div>
                </aside>
            </div>
        </motion.div>
    )
}

export default Step1SetUp
