import React from 'react'
import Navbar from '../components/Navbar'
import { useSelector } from 'react-redux'
import { motion } from "motion/react";
import { BsRobot, BsMic, BsClock } from "react-icons/bs";
import { FiArrowRight, FiBarChart2, FiFileText, FiDownload, FiTrendingUp } from "react-icons/fi";
import { Link, useNavigate } from 'react-router-dom';
import hrImg from "../assets/HR.png";
import techImg from "../assets/tech.png";
import confidenceImg from "../assets/confi.png";
import creditImg from "../assets/credit.png";
import evalImg from "../assets/ai-ans.png";
import resumeImg from "../assets/resume.png";
import pdfImg from "../assets/pdf.png";
import analyticsImg from "../assets/history.png";
import Footer from '../components/Footer';

const STEPS = [
  {
    icon: <BsRobot size={18} />,
    title: "Pick your role and experience",
    desc: "Upload a resume and questions are written around your actual projects, not a generic bank.",
  },
  {
    icon: <BsMic size={18} />,
    title: "Sit the voice interview",
    desc: "The AI interviewer asks out loud. Speak your answer or type it — whichever you'd do on the day.",
  },
  {
    icon: <BsClock size={18} />,
    title: "Get scored while the clock runs",
    desc: "A timed difficulty ramp, then per-answer scoring on communication, correctness and confidence.",
  },
]

const CAPABILITIES = [
  {
    image: evalImg,
    icon: <FiBarChart2 size={16} />,
    title: "AI answer evaluation",
    desc: "Every answer scored on communication, correctness and confidence — with the reasoning behind each score.",
  },
  {
    image: resumeImg,
    icon: <FiFileText size={16} />,
    title: "Resume-aware questions",
    desc: "Upload your resume and get project-specific questions an interviewer would actually ask you.",
  },
  {
    image: pdfImg,
    icon: <FiDownload size={16} />,
    title: "Downloadable PDF report",
    desc: "Score breakdown, per-question feedback and written advice you can review offline.",
  },
  {
    image: analyticsImg,
    icon: <FiTrendingUp size={16} />,
    title: "History and analytics",
    desc: "Revisit past interviews with score charts and full feedback to see what's improving.",
  },
]

const MODES = [
  { img: hrImg, title: "HR interview", desc: "Behavioural and communication-based evaluation." },
  { img: techImg, title: "Technical interview", desc: "Deep technical questioning based on your selected role." },
  { img: confidenceImg, title: "Confidence scoring", desc: "How clear and assured your answers read to an interviewer." },
  { img: creditImg, title: "Credits system", desc: "Start with 100 free credits. Each interview costs 50." },
]

// Shared reveal — small offset, quick, runs once. Restraint reads as premium;
// long slides on every block read as a template.
const reveal = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5 },
}

function Home() {
  const { userData } = useSelector((state) => state.user)
  const navigate = useNavigate()

  // Signed-out visitors go to /auth and come straight back to the interview.
  const startInterview = () => {
    if (!userData) {
      navigate("/login", { state: { from: { pathname: "/interview" } } })
      return
    }
    navigate("/interview")
  }

  return (
    <div className='min-h-screen flex flex-col relative'>

      {/* Decorative only — a fixed-height band behind the hero, faded out by
          the radial mask so the grid never reaches the sections below. */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-0 h-[900px] -z-10 bg-grid bg-grid-fade'
      />

      <Navbar />

      <main className='flex-1'>

        {/* Hero */}
        <section className='max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-24 md:pt-28 md:pb-32 text-center'>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className='inline-flex items-center gap-2 h-7 px-3 rounded-full border border-line bg-surface mb-8'>
              <span className='w-1.5 h-1.5 rounded-full bg-accent' />
              <span className='text-xs font-medium text-muted'>AI-powered interview practice</span>
            </div>

            <h1 className='text-[32px] sm:text-[44px] leading-[1.1] md:text-[64px] md:leading-[1.08] font-semibold tracking-display max-w-3xl mx-auto'>
              Practice interviews with
              <span className='text-accent'> AI intelligence</span>
            </h1>

            <p className='text-muted mt-5 sm:mt-6 max-w-xl mx-auto text-[15px] sm:text-[17px] leading-relaxed'>
              Role-based mock interviews with resume-aware questions, a timed
              difficulty ramp and instant per-answer scoring.
            </p>

            <div className='flex flex-wrap justify-center gap-3 mt-10'>
              <button
                onClick={startInterview}
                className='group h-11 px-6 bg-ink text-on-ink text-sm font-medium rounded-lg hover:bg-ink/90 transition inline-flex items-center gap-2'
              >
                {userData ? "Start interview" : "Start free"}
                <FiArrowRight size={15} className='group-hover:translate-x-0.5 transition-transform' />
              </button>

              <Link
                to='/pricing'
                className='h-11 px-6 bg-surface border border-line hover:border-line-strong text-sm font-medium rounded-lg transition inline-flex items-center'
              >
                See pricing
              </Link>
            </div>

            <p className='text-xs text-faint mt-6'>
              100 free credits on sign-up · No card required
            </p>
          </motion.div>
        </section>

        {/* How it works */}
        <section>
          <div className='max-w-6xl mx-auto px-4 sm:px-6 py-20 md:py-24'>
            <motion.div {...reveal} className='mb-14'>
              <p className='eyebrow mb-3'>How it works</p>
              <h2 className='text-[24px] sm:text-[28px] md:text-[36px] font-semibold tracking-display max-w-lg'>
                Three steps from cold to interview-ready
              </h2>
            </motion.div>

            <div className='grid md:grid-cols-3 gap-px bg-line border border-line rounded-2xl overflow-hidden'>
              {STEPS.map((step, index) => (
                <motion.div
                  key={step.title}
                  {...reveal}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                  className='bg-surface p-8'
                >
                  <div className='flex items-center gap-3 mb-5'>
                    <span className='w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center'>
                      {step.icon}
                    </span>
                    <span className='text-xs font-medium text-faint tabular-nums'>
                      0{index + 1}
                    </span>
                  </div>

                  <h3 className='font-semibold mb-2.5'>{step.title}</h3>
                  <p className='text-sm text-muted leading-relaxed'>{step.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Capabilities */}
        <section className='max-w-6xl mx-auto px-4 sm:px-6 py-20 md:py-24'>
          <motion.div {...reveal} className='mb-14'>
            <p className='eyebrow mb-3'>Capabilities</p>
            <h2 className='text-[24px] sm:text-[28px] md:text-[36px] font-semibold tracking-display max-w-lg'>
              Feedback specific enough to act on
            </h2>
          </motion.div>

          <div className='grid md:grid-cols-2 gap-5'>
            {CAPABILITIES.map((item, index) => (
              <motion.div
                key={item.title}
                {...reveal}
                transition={{ duration: 0.5, delay: (index % 2) * 0.08 }}
                className='bg-surface border border-line hover:border-line-strong rounded-2xl p-8 transition-colors'
              >
                <div className='bg-raised rounded-xl p-6 mb-7 flex justify-center'>
                  <img
                    src={item.image}
                    alt=''
                    className='w-full h-auto object-contain max-h-44'
                  />
                </div>

                <span className='w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center mb-4'>
                  {item.icon}
                </span>
                <h3 className='font-semibold mb-2'>{item.title}</h3>
                <p className='text-sm text-muted leading-relaxed'>{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Modes */}
        <section>
          <div className='max-w-6xl mx-auto px-4 sm:px-6 py-20 md:py-24'>
            <motion.div {...reveal} className='mb-14'>
              <p className='eyebrow mb-3'>Interview modes</p>
              <h2 className='text-[24px] sm:text-[28px] md:text-[36px] font-semibold tracking-display max-w-lg'>
                Practise the interview you're actually sitting
              </h2>
            </motion.div>

            <div className='grid sm:grid-cols-2 gap-5'>
              {MODES.map((mode, index) => (
                <motion.div
                  key={mode.title}
                  {...reveal}
                  transition={{ duration: 0.5, delay: (index % 2) * 0.08 }}
                  className='bg-surface border border-line hover:border-line-strong rounded-2xl p-7 flex items-center justify-between gap-6 transition-colors'
                >
                  <div>
                    <h3 className='font-semibold mb-2'>{mode.title}</h3>
                    <p className='text-sm text-muted leading-relaxed'>{mode.desc}</p>
                  </div>

                  <img
                    src={mode.img}
                    alt=''
                    className='w-20 h-20 object-contain shrink-0'
                  />
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className='max-w-6xl mx-auto px-4 sm:px-6 py-20 md:py-28'>
          {/* This band used to invert — a near-black panel lifting off a light
              page. On the dark palette that trick is gone, so the emphasis now
              comes from a raised surface and a faint accent halo instead. */}
          <motion.div
            {...reveal}
            className='relative overflow-hidden bg-raised border border-line rounded-3xl px-8 py-16 md:py-20 text-center'
          >
            <div
              aria-hidden='true'
              className='pointer-events-none absolute -top-1/2 left-1/2 -translate-x-1/2 w-[38rem] h-[38rem] rounded-full bg-accent/10 blur-3xl'
            />

            <div className='relative'>
              <h2 className='text-[24px] sm:text-[28px] md:text-[40px] font-semibold tracking-display max-w-xl mx-auto leading-[1.15]'>
                Your next interview shouldn't be your first attempt
              </h2>
              <p className='text-muted mt-5 max-w-md mx-auto text-[15px]'>
                Start with 100 free credits — enough for two full interviews with
                scoring and a report.
              </p>

              <button
                onClick={startInterview}
                className='group h-11 px-6 bg-ink text-on-ink text-sm font-medium rounded-lg hover:bg-ink/90 transition inline-flex items-center gap-2 mt-9'
              >
                {userData ? "Start interview" : "Start free"}
                <FiArrowRight size={15} className='group-hover:translate-x-0.5 transition-transform' />
              </button>
            </div>
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default Home
