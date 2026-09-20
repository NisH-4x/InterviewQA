import React from 'react'
import Navbar from '../components/Navbar'
import { useSelector } from 'react-redux'
import { motion } from "motion/react";
import {
  FiArrowRight, FiFileText, FiMic, FiBarChart2, FiZap,
  FiDownload, FiTrendingUp, FiClipboard, FiPlayCircle,
} from "react-icons/fi";
import { BsStars } from "react-icons/bs";
import { Link, useNavigate } from 'react-router-dom';
import Footer from '../components/Footer';

/**
 * The three tints used for feature tiles. They identify a feature, never a
 * state — nothing here should read as good or bad, which is why the score
 * palette (green/amber/red) is kept well away from this set.
 */
const HIGHLIGHTS = [
  {
    icon: <FiFileText size={22} />,
    tint: "from-violet to-grad-via",
    label: "Resume-aware",
    title: "Questions built from your own projects",
  },
  {
    icon: <FiMic size={22} />,
    tint: "from-sky to-[#0084d1]",
    label: "Voice first",
    title: "Say your answers out loud, not in your head",
  },
  {
    icon: <FiBarChart2 size={22} />,
    tint: "from-pink to-[#e60076]",
    label: "Instant scoring",
    title: "Per-answer feedback the moment you finish",
  },
]

const STEPS = [
  {
    icon: <FiClipboard size={18} />,
    title: "Set up",
    desc: "Pick a role and experience, or upload a resume and let it fill them in.",
  },
  {
    icon: <FiPlayCircle size={18} />,
    title: "Interview",
    desc: "An AI interviewer asks out loud. Speak or type your answer.",
  },
  {
    icon: <FiZap size={18} />,
    title: "Get scored",
    desc: "Each answer is scored on communication, correctness and confidence.",
  },
  {
    icon: <FiDownload size={18} />,
    title: "Take the report",
    desc: "Download a written breakdown and track it against past attempts.",
  },
]

/**
 * Illustrative figures for the report preview on this page. They average to the
 * 6/10 the preview's chip shows — the panel is a mock, but a mock whose numbers
 * contradict each other is the kind of detail that makes a page feel unfinished.
 */
const SAMPLE_SCORES = [
  { label: "Communication", value: 8, tone: "bg-good-fill", text: "text-good" },
  { label: "Correctness", value: 6, tone: "bg-warn-fill", text: "text-warn" },
  { label: "Confidence", value: 4, tone: "bg-danger-fill", text: "text-danger" },
]

// Shared reveal — short, quick, runs once.
const reveal = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
}

function Home() {
  const { userData } = useSelector((state) => state.user)
  const navigate = useNavigate()

  // Signed-out visitors go to /login and come straight back to the interview.
  const startInterview = () => {
    if (!userData) {
      navigate("/login", { state: { from: { pathname: "/interview" } } })
      return
    }
    navigate("/interview")
  }

  const cta = userData ? "Start interview" : "Start free"

  return (
    <div className='min-h-screen flex flex-col'>

      {/* Graph paper behind the hero only, faded out by the radial mask so it
          never collides with the sections below. */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-0 h-[780px] -z-10 bg-grid bg-grid-fade'
      />

      <Navbar />

      <main className='flex-1'>

        {/* ============================== HERO ============================== */}
        <section className='max-w-5xl mx-auto px-5 sm:px-6 pt-16 pb-20 md:pt-20 md:pb-24 text-center'>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className='badge'>
              <BsStars size={14} className='text-accent' />
              AI-powered interview practice
            </span>

            <h1 className='display display-1 mt-8'>
              Practise Before
              <br />
              <span className='gradient-text'>It Actually Counts</span>
            </h1>

            <p className='text-[17px] sm:text-[19px] leading-relaxed max-w-2xl mx-auto mt-6'>
              Intervexa runs a real mock interview — out loud, on a timer — then
              scores every answer on communication, correctness and confidence.
            </p>

            <div className='flex flex-wrap justify-center gap-3 mt-9'>
              <button
                onClick={startInterview}
                className='group w-full sm:w-auto h-12 px-7 bg-accent hover:bg-accent-hover text-white text-[15px] font-bold rounded-full transition-colors inline-flex items-center justify-center gap-2'
              >
                {cta}
                <FiArrowRight size={16} className='group-hover:translate-x-0.5 transition-transform' />
              </button>

              <Link
                to='/pricing'
                className='w-full sm:w-auto h-12 px-7 bg-white border border-line hover:border-line-strong text-ink text-[15px] font-bold rounded-full transition-colors inline-flex items-center justify-center'
              >
                See pricing
              </Link>
            </div>

            <div className='flex flex-wrap justify-center items-center gap-x-7 gap-y-2 mt-8 text-sm font-semibold'>
              <span className='inline-flex items-center gap-2'>
                <BsStars size={15} className='text-accent' />
                100 free credits
              </span>
              <span className='inline-flex items-center gap-2'>
                <FiZap size={15} className='text-accent' />
                No card required
              </span>
            </div>
          </motion.div>
        </section>

        {/* ========================== HIGHLIGHT ROW ========================== */}
        <section className='max-w-6xl mx-auto px-5 sm:px-6 pb-20 md:pb-28'>
          <div className='grid md:grid-cols-3 gap-5'>
            {HIGHLIGHTS.map((item, index) => (
              <motion.div
                key={item.title}
                {...reveal}
                transition={{ ...reveal.transition, delay: index * 0.08 }}
                className='card p-6 flex items-start gap-4'
              >
                <span className={`w-12 h-12 shrink-0 rounded-2xl grid place-items-center text-white bg-gradient-to-br ${item.tint}`}>
                  {item.icon}
                </span>

                <div>
                  <p className='text-sm font-bold text-accent mb-1'>{item.label}</p>
                  <p className='text-[15px] font-bold text-ink leading-snug'>{item.title}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* =========================== CAPABILITIES =========================== */}
        <section className='max-w-6xl mx-auto px-5 sm:px-6 pb-20 md:pb-28'>
          <motion.div {...reveal} className='text-center mb-14'>
            <span className='badge'>
              <BsStars size={14} className='text-orange' />
              What you get
            </span>

            <h2 className='display display-2 mt-7'>
              Feedback specific enough
              <br />
              <span className='gradient-text'>to actually act on</span>
            </h2>

            <p className='text-[17px] leading-relaxed max-w-xl mx-auto mt-5'>
              Not a score out of ten and a shrug. Every answer comes back with the
              reasoning behind its marks.
            </p>
          </motion.div>

          {/* One wide card over two — the reference's rhythm, and it matches the
              content: answer evaluation is the feature, the other two support it. */}
          <motion.div
            {...reveal}
            className='rounded-3xl border border-accent-ring bg-gradient-to-br from-accent-soft to-white p-6 sm:p-10 grid lg:grid-cols-2 gap-9 items-center mb-5 [&>*]:min-w-0'
          >
            <div>
              <span className='inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-accent-ring text-accent text-xs font-bold'>
                <FiBarChart2 size={12} />
                Answer evaluation
              </span>

              <h3 className='display display-3 mt-5'>
                Marked like a real panel would
              </h3>

              <p className='text-[15px] leading-relaxed mt-4 max-w-md'>
                Every answer is scored on communication, correctness and
                confidence — each with the reasoning written out, so you know
                which of the three is costing you the offer.
              </p>
            </div>

            {/* A miniature of the real report. It used to be grey skeleton bars,
                which is the universal signal for "still loading" — on a finished
                marketing card that reads as broken. Showing the actual shape of
                a report also makes the claim above it concrete: the three scores
                and the sentence explaining them. */}
            <div className='card rounded-2xl p-5 shadow-[0_18px_40px_-20px_rgb(16_24_40/0.25)]'>
              <div className='flex items-start justify-between gap-3 mb-5'>
                <div className='min-w-0'>
                  <p className='eyebrow'>Question 3 of 5</p>
                  <p className='text-[13px] font-bold text-ink mt-1'>
                    Frontend Engineer · Technical
                  </p>
                </div>

                <span className='shrink-0 text-xs font-bold text-white bg-ink px-2.5 py-1 rounded-lg tabular-nums'>
                  6/10
                </span>
              </div>

              <div className='space-y-3.5'>
                {SAMPLE_SCORES.map((row) => (
                  <div key={row.label}>
                    <div className='flex justify-between items-baseline text-xs font-semibold mb-1.5'>
                      <span className='text-ink'>{row.label}</span>
                      <span className={`tabular-nums ${row.text}`}>{row.value}<span className='text-faint'>/10</span></span>
                    </div>
                    <div className='h-2 rounded-full bg-sunken overflow-hidden'>
                      <span className={`block h-full rounded-full ${row.tone}`} style={{ width: `${row.value * 10}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className='mt-5 pt-4 border-t border-line'>
                <p className='eyebrow mb-1.5'>Feedback</p>
                <p className='text-[13px] leading-relaxed'>
                  Clear structure, and you named the trade-off unprompted — but you
                  spent 20 seconds restating the question before answering it.
                </p>
              </div>
            </div>
          </motion.div>

          <div className='grid md:grid-cols-2 gap-5'>
            <motion.div {...reveal} className='card p-7 sm:p-8'>
              <span className='w-11 h-11 rounded-2xl grid place-items-center text-white bg-gradient-to-br from-sky to-[#0084d1]'>
                <FiFileText size={19} />
              </span>

              <h3 className='display text-[22px] mt-5'>Resume-aware questions</h3>
              <p className='text-[15px] leading-relaxed mt-2.5'>
                Upload a PDF and you get the questions an interviewer who had
                actually read it would ask — about your projects, by name.
              </p>

              <div className='mt-6 rounded-2xl bg-raised border border-line p-4'>
                <p className='eyebrow mb-2'>Generated from your resume</p>

                <p className='text-[13px] leading-relaxed text-ink'>
                  “You put a Redis session store on the payments service — what made
                  you pick it over Postgres?”
                </p>

                <div className='flex flex-wrap gap-2 mt-3.5'>
                  {["React", "Node", "Redis"].map((tag) => (
                    <span key={tag} className='text-xs font-bold text-accent bg-accent-ring px-2.5 py-1 rounded-full'>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>

            <motion.div {...reveal} transition={{ ...reveal.transition, delay: 0.08 }} className='card p-7 sm:p-8'>
              <span className='w-11 h-11 rounded-2xl grid place-items-center text-white bg-gradient-to-br from-pink to-[#e60076]'>
                <FiTrendingUp size={19} />
              </span>

              <h3 className='display text-[22px] mt-5'>History and trend</h3>
              <p className='text-[15px] leading-relaxed mt-2.5'>
                Every interview is kept with its charts and written feedback, so
                you can see which of the three scores is actually moving.
              </p>

              <div className='mt-6 rounded-2xl bg-raised border border-line p-4'>
                <div className='flex items-end gap-2 h-20'>
                  {[38, 52, 46, 68, 74, 88].map((h, i) => (
                    <span
                      key={i}
                      className='flex-1 rounded-t-md bg-gradient-to-t from-grad-from to-grad-via'
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ============================== PROCESS ============================== */}
        <section className='max-w-6xl mx-auto px-5 sm:px-6 pb-20 md:pb-28'>
          <motion.div {...reveal} className='text-center mb-14'>
            <h2 className='display display-2'>
              How Intervexa Sharpens
              <br />
              <span className='gradient-text'>Your Interview</span>
            </h2>

            <p className='text-[17px] leading-relaxed max-w-xl mx-auto mt-5'>
              From a cold start to a written report, in four steps.
            </p>
          </motion.div>

          <div className='grid sm:grid-cols-2 lg:grid-cols-4 gap-5'>
            {STEPS.map((step, index) => (
              <motion.div
                key={step.title}
                {...reveal}
                transition={{ ...reveal.transition, delay: index * 0.07 }}
                className='card p-6 flex flex-col'
              >
                <div className='flex items-center gap-3 mb-4'>
                  <span className='w-10 h-10 rounded-xl bg-sunken text-ink grid place-items-center shrink-0'>
                    {step.icon}
                  </span>
                  <h3 className='text-[15px] font-bold text-ink'>{step.title}</h3>
                </div>

                <p className='text-sm leading-relaxed flex-1'>{step.desc}</p>

                {/* Staggered so the four bars fill in sequence — see
                    .step-bar and @keyframes step-fill in index.css. */}
                <div className='h-1.5 rounded-full bg-sunken mt-6 overflow-hidden' aria-hidden='true'>
                  <span
                    className='step-bar block h-full w-full rounded-full bg-gradient-to-r from-grad-from to-grad-via'
                    style={{ animationDelay: `${index}s` }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ============================ CLOSING CTA ============================ */}
        <section className='max-w-6xl mx-auto px-5 sm:px-6 pb-20 md:pb-28'>
          <motion.div
            {...reveal}
            className='relative overflow-hidden rounded-3xl px-7 py-16 md:py-20 text-center bg-gradient-to-br from-grad-from via-grad-via to-grad-to'
          >
            {/* A light wash to keep the middle of the panel from going flat. */}
            <div
              aria-hidden='true'
              className='pointer-events-none absolute -top-1/3 left-1/2 -translate-x-1/2 w-[36rem] h-[36rem] rounded-full bg-white/20 blur-3xl'
            />

            <div className='relative'>
              <h2 className='display display-2 text-white max-w-2xl mx-auto'>
                Your next interview shouldn't be your first attempt
              </h2>

              <p className='text-white/85 text-[16px] leading-relaxed max-w-md mx-auto mt-5'>
                Start with 100 free credits — two full interviews, scored, with a
                written report at the end of each.
              </p>

              <button
                onClick={startInterview}
                className='group h-12 px-8 bg-white text-accent text-[15px] font-bold rounded-full hover:bg-white/90 transition-colors inline-flex items-center gap-2 mt-9'
              >
                {cta}
                <FiArrowRight size={16} className='group-hover:translate-x-0.5 transition-transform' />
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
