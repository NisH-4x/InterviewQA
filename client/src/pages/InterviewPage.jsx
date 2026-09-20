import React from 'react'
import { useLayoutEffect, useState } from 'react'
import { FiCheck } from 'react-icons/fi'
import Navbar from '../components/Navbar'
import Step1SetUp from '../components/Step1SetUp'
import Step2Interview from '../components/Step2Interview'
import Step3Report from '../components/Step3Report'

const STAGES = ["Set up", "Interview", "Report"]

function InterviewPage() {
    const [step, setStep] = useState(1)
    const [interviewData, setInterviewData] = useState(null)

    // The steps swap in place without a route change, so ScrollToTop never
    // fires here — finishing an interview would drop you into the middle of
    // the report. Reset on each step instead.
    useLayoutEffect(() => {
        window.scrollTo(0, 0)
    }, [step])

    return (
        <>
            <Navbar />

            {/* Progress. The flow had no indicator at all before, so there was
                no way to tell how much of it was left. */}
            <nav
                aria-label='Interview progress'
                className='max-w-6xl mx-auto px-5 sm:px-6 pt-8'
            >
                <ol className='flex items-center gap-2 sm:gap-3'>
                    {STAGES.map((stage, index) => {
                        const number = index + 1
                        const isCurrent = number === step
                        const isDone = number < step

                        return (
                            <li key={stage} className='flex items-center gap-2 sm:gap-3 min-w-0'>
                                <span
                                    aria-current={isCurrent ? "step" : undefined}
                                    className={`inline-flex items-center gap-2 h-9 pl-2 rounded-full text-xs sm:text-sm font-bold transition-colors ${
                                        // Only the pill that still shows a label needs the
                                        // right padding; a bare circle would sit lopsided
                                        // inside it.
                                        isCurrent ? "pr-3.5 bg-accent-soft text-accent" : "pr-0 sm:pr-3.5"
                                    } ${
                                        isCurrent ? "" : isDone ? "text-muted" : "text-faint/70"
                                    }`}
                                >
                                    <span
                                        className={`w-6 h-6 rounded-full grid place-items-center text-xs shrink-0 ${
                                            isCurrent
                                                ? "bg-accent text-white"
                                                : isDone
                                                    ? "bg-good-fill text-white"
                                                    : "bg-sunken text-faint"
                                        }`}
                                    >
                                        {isDone ? <FiCheck size={12} strokeWidth={3} /> : number}
                                    </span>

                                    {/* Three labelled pills plus their connectors do not fit
                                        a 320px screen. Below sm only the current stage keeps
                                        its label — the other two stay as numbered circles,
                                        which is enough to show where you are in the run. The
                                        full set is still announced to screen readers. */}
                                    <span className={`truncate ${isCurrent ? "" : "sr-only sm:not-sr-only"}`}>
                                        {stage}
                                    </span>
                                </span>

                                {index < STAGES.length - 1 && (
                                    <span className={`h-px w-4 sm:w-10 shrink-0 ${isDone ? "bg-good-fill" : "bg-line"}`} />
                                )}
                            </li>
                        )
                    })}
                </ol>
            </nav>

            {step === 1 && (
                <Step1SetUp onStart={(data) => {
                    setInterviewData(data);
                    setStep(2)
                }} />
            )}

            {step === 2 && (
                <Step2Interview
                    interviewData={interviewData}
                    onFinish={(report) => {
                        setInterviewData(report);
                        setStep(3)
                    }}
                />
            )}

            {step === 3 && (
                <Step3Report report={interviewData} />
            )}
        </>
    )
}

export default InterviewPage
