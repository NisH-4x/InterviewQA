import React from 'react'
import { useLayoutEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import Step1SetUp from '../components/Step1SetUp'
import Step2Interview from '../components/Step2Interview'
import Step3Report from '../components/Step3Report'

function InterviewPage() {
    const [step,setStep] = useState(1)
    const [interviewData,setInterviewData] = useState(null)

    // The steps swap in place without a route change, so ScrollToTop never
    // fires here — finishing an interview would drop you into the middle of
    // the report. Reset on each step instead.
    useLayoutEffect(()=>{
        window.scrollTo(0,0)
    },[step])

  return (
    <>
        <Navbar/>

        {step===1 && (
            <Step1SetUp onStart={(data)=>{
                setInterviewData(data);
            setStep(2)}}/>
        )}

         {step===2 && (
            <Step2Interview interviewData={interviewData}
            onFinish={(report)=>{setInterviewData(report);
                setStep(3)
            }}
            />
        )}

          {step===3 && (
            <Step3Report report={interviewData}/>
        )}
    </>
  )
}

export default InterviewPage
