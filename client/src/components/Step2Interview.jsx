import React from 'react'
import maleVideo from "../assets/videos/male-ai.mp4"
import femaleVideo from "../assets/videos/female-ai.mp4"
import Timer from './Timer'
import { motion } from "motion/react"
import { FaMicrophone, FaMicrophoneSlash } from "react-icons/fa";
import { useState } from 'react'
import { useRef } from 'react'
import { useEffect } from 'react'
import api from '../utils/api'
import { getErrorMessage } from '../utils/errorMessage'
import Alert from './Alert'
import { FiArrowRight } from 'react-icons/fi'
import { EVENTS, track } from '../utils/analytics'

const countWords = (text) => text.trim().split(/\s+/).filter(Boolean).length

function Step2Interview({ interviewData, onFinish }) {
  const { interviewId, questions, userName } = interviewData;
  const [isIntroPhase, setIsIntroPhase] = useState(true);

  const [isMicOn, setIsMicOn] = useState(true);
  const recognitionRef = useRef(null);
  const [isAIPlaying, setIsAIPlaying] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [timeLeft, setTimeLeft] = useState(
    questions[0]?.timeLimit || 60
  );
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [voiceGender, setVoiceGender] = useState("female");
  const [subtitle, setSubtitle] = useState("");
  const [error, setError] = useState("");


  const videoRef = useRef(null);

  const currentQuestion = questions[currentIndex];


  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;

      // Try known female voices first
      const femaleVoice =
        voices.find(v =>
          v.name.toLowerCase().includes("zira") ||
          v.name.toLowerCase().includes("samantha") ||
          v.name.toLowerCase().includes("female")
        );

      if (femaleVoice) {
        setSelectedVoice(femaleVoice);
        setVoiceGender("female");
        return;
      }

      // Try known male voices
      const maleVoice =
        voices.find(v =>
          v.name.toLowerCase().includes("david") ||
          v.name.toLowerCase().includes("mark") ||
          v.name.toLowerCase().includes("male")
        );

      if (maleVoice) {
        setSelectedVoice(maleVoice);
        setVoiceGender("male");
        return;
      }

      // Fallback: first voice (assume female)
      setSelectedVoice(voices[0]);
      setVoiceGender("female");
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

  }, [])

  const videoSource = voiceGender === "male" ? maleVideo : femaleVideo;


  /* ---------------- SPEAK FUNCTION ---------------- */
  const speakText = (text) => {
    return new Promise((resolve) => {
      if (!window.speechSynthesis || !selectedVoice) {
        resolve();
        return;
      }

      window.speechSynthesis.cancel();

      // Add natural pauses after commas and periods
      const humanText = text
        .replace(/,/g, ", ... ")
        .replace(/\./g, ". ... ");

      const utterance = new SpeechSynthesisUtterance(humanText);

      utterance.voice = selectedVoice;

      // Human-like pacing
      utterance.rate = 0.92;     // slightly slower than normal
      utterance.pitch = 1.05;    // small warmth
      utterance.volume = 1;

      utterance.onstart = () => {
        setIsAIPlaying(true);
        stopMic()
        videoRef.current?.play();
      };


      utterance.onend = () => {
        videoRef.current?.pause();
        if (videoRef.current) videoRef.current.currentTime = 0;
        setIsAIPlaying(false);



        if (isMicOn) {
          startMic();
        }
        setTimeout(() => {
          setSubtitle("");
          resolve();
        }, 300);
      };


      setSubtitle(text);

      window.speechSynthesis.speak(utterance);
    });
  };


  useEffect(() => {
    if (!selectedVoice) {
      return;
    }
    const runIntro = async () => {
      if (isIntroPhase) {
        await speakText(
          `Hi ${userName}, it's great to meet you today. I hope you're feeling confident and ready.`
        );

        await speakText(
          "I'll ask you a few questions. Just answer naturally, and take your time. Let's begin."
        );

        setIsIntroPhase(false)
      } else if (currentQuestion) {
        await new Promise(r => setTimeout(r, 800));

        // If last question (hard level)
        if (currentIndex === questions.length - 1) {
          await speakText("Alright, this one might be a bit more challenging.");
        }

        await speakText(currentQuestion.question);

        if (isMicOn) {
          startMic();
        }
      }

    }

    runIntro()


  }, [selectedVoice, isIntroPhase, currentIndex])



  useEffect(() => {
    if (isIntroPhase) return;
    if (!currentQuestion) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0;
        }
        return prev - 1

      })
    }, 1000);

    return () => clearInterval(timer)

  }, [isIntroPhase, currentIndex])

  useEffect(() => {
    if (!isIntroPhase && currentQuestion) {
      setTimeLeft(currentQuestion.timeLimit || 60);
    }
  }, [currentIndex]);


  useEffect(() => {
    if (!("webkitSpeechRecognition" in window)) return;

    const recognition = new window.webkitSpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript =
        event.results[event.results.length - 1][0].transcript;

      setAnswer((prev) => prev + " " + transcript);
    };

    recognitionRef.current = recognition;

  }, []);


  const startMic = () => {
    if (recognitionRef.current && !isAIPlaying) {
      try {
        recognitionRef.current.start();
      } catch { }
    }
  };

  const stopMic = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };
  const toggleMic = () => {
    if (isMicOn) {
      stopMic();
    } else {
      startMic();
    }
    setIsMicOn(!isMicOn);
  };


  // timedOut is true when the timer submitted the answer, not the button.
  const submitAnswer = async ({ timedOut = false } = {}) => {
    if (isSubmitting) return;
    stopMic()
    setIsSubmitting(true)
    setError("")

    const timeTaken = currentQuestion.timeLimit - timeLeft

    try {
      const result = await api.post("/api/interview/submit-answer", {
        interviewId,
        questionIndex: currentIndex,
        answer,
        timeTaken,
      })

      // How the answer was given, never what it said.
      track(EVENTS.ANSWER_SUBMITTED, {
        question_number: currentIndex + 1,
        question_count: questions.length,
        difficulty: currentQuestion.difficulty ?? null,
        time_limit_seconds: currentQuestion.timeLimit,
        time_taken_seconds: timeTaken,
        timed_out: timedOut,
        answer_word_count: countWords(answer),
        mic_on: isMicOn,
      })

      setFeedback(result.data.feedback)
      speakText(result.data.feedback)
      setIsSubmitting(false)
    } catch (error) {
      setError(getErrorMessage(error, "We couldn't score that answer. Please try submitting again."))
      setIsSubmitting(false)
    }
  }

  const handleNext = async () => {
    setAnswer("");
    setFeedback("");

    if (currentIndex + 1 >= questions.length) {
      finishInterview();
      return;
    }

    await speakText("Alright, let's move to the next question.");

    setCurrentIndex(currentIndex + 1);
    setTimeout(() => {
      if (isMicOn) startMic();
    }, 500);


  }

  const finishInterview = async () => {
    stopMic()
    setIsMicOn(false)
    setError("")
    try {
      const result = await api.post("/api/interview/finish", { interviewId })

      track(EVENTS.INTERVIEW_COMPLETED, {
        final_score: result.data.finalScore ?? null,
        question_count: questions.length,
      })

      onFinish(result.data)
    } catch (error) {
      setError(getErrorMessage(error, "We couldn't build your report. Your answers are saved — try again from your history."))
    }
  }


  useEffect(() => {
    if (isIntroPhase) return;
    if (!currentQuestion) return;

    if (timeLeft === 0 && !isSubmitting && !feedback) {
      submitAnswer({ timedOut: true })
    }
  }, [timeLeft]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current.abort();
      }

      window.speechSynthesis.cancel();
    };
  }, []);

  const isLastQuestion = currentIndex + 1 >= questions.length
  const progress = ((currentIndex + (feedback ? 1 : 0)) / questions.length) * 100

  return (
    <div className='max-w-6xl mx-auto px-5 sm:px-6 py-8 md:py-10'>
      <div className='grid lg:grid-cols-12 gap-6'>

        {/* ============================= INTERVIEWER ============================= */}
        <aside className='lg:col-span-4 space-y-4'>
          <div className='card rounded-3xl overflow-hidden'>
            <video
              src={videoSource}
              key={videoSource}
              ref={videoRef}
              muted
              playsInline
              preload="auto"
              className="w-full h-auto object-cover block bg-sunken"
            />

            {/* Caption bar at a fixed height, so the panel below never jumps as
                the subtitle appears and clears between questions. */}
            <div className='border-t border-line px-5 py-4 min-h-[84px] flex items-center'>
              {/* ph-sensitive here and below: the greeting has the user's name,
                  and questions and feedback are written from their resume. */}
              {subtitle ? (
                <p className='ph-sensitive text-sm leading-relaxed text-ink'>{subtitle}</p>
              ) : (
                <p className='inline-flex items-center gap-2 text-sm font-bold text-faint'>
                  <span className={`w-2 h-2 rounded-full ${isAIPlaying ? "bg-accent animate-pulse" : "bg-line-strong"}`} />
                  {isAIPlaying ? "Interviewer speaking" : isMicOn ? "Listening" : "Microphone off"}
                </p>
              )}
            </div>
          </div>

          <Timer timeLeft={timeLeft} totalTime={currentQuestion?.timeLimit} />

          <div className='card p-5'>
            <div className='flex items-center justify-between gap-3 mb-3'>
              <p className='eyebrow'>Progress</p>
              <p className='text-sm font-bold text-ink tabular-nums'>
                {currentIndex + 1} / {questions.length}
              </p>
            </div>

            <div className='h-2 rounded-full bg-sunken overflow-hidden'>
              <motion.div
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className='h-full rounded-full bg-gradient-to-r from-grad-from to-grad-via'
              />
            </div>
          </div>
        </aside>

        {/* ============================== ANSWERING ============================== */}
        <div className='lg:col-span-8 card rounded-3xl p-6 sm:p-8 flex flex-col'>

          {isIntroPhase ? (
            <div className='py-12 text-center'>
              <span className='badge'>Introduction</span>

              <h2 className='ph-sensitive display display-3 max-w-md mx-auto mt-6'>
                {userName ? `One moment, ${userName} — ` : "One moment — "}
                your interviewer is <span className='gradient-text'>introducing themselves</span>
              </h2>

              <p className='text-[15px] leading-relaxed max-w-sm mx-auto mt-4'>
                The first question follows straight after. Your microphone starts
                automatically when they finish speaking.
              </p>
            </div>
          ) : (
            <>
              <div className='flex items-center justify-between gap-4 mb-4'>
                <span className='inline-flex items-center h-7 px-3 rounded-full bg-accent-soft text-accent text-xs font-bold'>
                  Question {currentIndex + 1} of {questions.length}
                </span>

                {isLastQuestion && (
                  <span className='inline-flex items-center h-7 px-3 rounded-full bg-warn-soft text-warn text-xs font-bold'>
                    Final question
                  </span>
                )}
              </div>

              <h2 className='ph-sensitive display text-[clamp(1.25rem,4vw,1.6875rem)] leading-snug mb-7'>
                {currentQuestion?.question}
              </h2>
            </>
          )}

          <label htmlFor='answer' className='block text-sm font-bold text-ink mb-2'>
            Your answer
          </label>

          <textarea
            id='answer'
            placeholder={isMicOn ? "Speak — your words appear here — or type instead." : "Type your answer here."}
            onChange={(e) => setAnswer(e.target.value)}
            value={answer}
            className="flex-1 min-h-[220px] bg-raised border border-line rounded-2xl p-4 sm:p-5 resize-none outline-none text-[15px] text-ink leading-relaxed placeholder:text-faint/60 transition-colors hover:border-line-strong focus:border-accent focus:bg-white"
          />

          <Alert message={error} onClose={() => setError("")} className='mt-5' />

          {!feedback ? (
            <div className='flex items-center gap-3 mt-6'>
              <button
                onClick={toggleMic}
                aria-label={isMicOn ? "Turn microphone off" : "Turn microphone on"}
                aria-pressed={isMicOn}
                className={`w-12 h-12 shrink-0 rounded-full grid place-items-center transition-colors ${
                  isMicOn
                    ? "bg-accent text-white hover:bg-accent-hover"
                    : "border border-line text-muted hover:border-line-strong"
                }`}
              >
                {isMicOn ? <FaMicrophone size={17} /> : <FaMicrophoneSlash size={17} />}
              </button>

              <button
                onClick={() => submitAnswer()}
                disabled={isSubmitting}
                className='group flex-1 h-12 rounded-full text-white text-[15px] font-bold transition-opacity inline-flex items-center justify-center gap-2 bg-gradient-to-r from-grad-from to-grad-via hover:opacity-90 disabled:opacity-50'
              >
                {isSubmitting ? "Scoring your answer…" : "Submit answer"}
                {!isSubmitting && (
                  <FiArrowRight size={16} className='group-hover:translate-x-0.5 transition-transform' />
                )}
              </button>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className='mt-6 rounded-2xl border border-accent-ring bg-accent-soft p-5'
            >
              <p className='eyebrow text-accent mb-2.5'>Interviewer's note</p>
              <p className='ph-sensitive text-[15px] leading-relaxed text-ink/85 mb-6'>{feedback}</p>

              <button
                onClick={handleNext}
                className='group w-full h-12 rounded-full text-white text-[15px] font-bold transition-colors inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover'
              >
                {isLastQuestion ? "Finish and build my report" : "Next question"}
                <FiArrowRight size={16} className='group-hover:translate-x-0.5 transition-transform' />
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Step2Interview
