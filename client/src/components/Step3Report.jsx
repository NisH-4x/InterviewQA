import React from 'react'
import { FiDownload } from 'react-icons/fi';
import { BsStars } from 'react-icons/bs';
import { motion } from "motion/react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import { CHART, toneFor } from '../utils/score'
import { EVENTS, track } from '../utils/analytics'

const VERDICTS = [
  { min: 8, headline: "Ready for job opportunities.", detail: "Excellent clarity and structured responses." },
  { min: 5, headline: "Needs minor improvement before interviews.", detail: "Good foundation — refine your articulation." },
  { min: 0, headline: "Significant improvement required.", detail: "Work on clarity and confidence." },
]

const ADVICE = [
  { min: 8, text: "Excellent performance. Maintain confidence and structure. Continue refining clarity and supporting answers with strong real-world examples." },
  { min: 5, text: "Good foundation shown. Improve clarity and structure. Practice delivering concise, confident answers with stronger supporting examples." },
  { min: 0, text: "Significant improvement required. Focus on structured thinking, clarity, and confident delivery. Practice answering aloud regularly." },
]

const pick = (table, score) => table.find((entry) => score >= entry.min) ?? table[table.length - 1]

/** jsPDF takes RGB triples, so the palette has to be restated in that form. */
const PDF = {
  ink: [16, 24, 40],
  accent: [152, 16, 250],
  muted: [74, 85, 101],
  rule: [229, 231, 235],
  wash: [250, 245, 255],
}

function Step3Report({ report }) {
  // Renders no-hooks-first by design: the component previously called
  // useNavigate below this guard, so the hook order changed between the
  // loading and loaded renders. Keep this component hook-free, or move any
  // future hook above the guard.
  if (!report) {
    return (
      <div className="min-h-below-header grid place-items-center">
        <p className="text-sm font-semibold text-faint">Loading report…</p>
      </div>
    );
  }

  const {
    finalScore = 0,
    confidence = 0,
    communication = 0,
    correctness = 0,
    questionWiseScore = [],
  } = report;

  const questionScoreData = questionWiseScore.map((score, index) => ({
    name: `Q${index + 1}`,
    score: score.score || 0
  }))

  const skills = [
    { label: "Confidence", value: confidence },
    { label: "Communication", value: communication },
    { label: "Correctness", value: correctness },
  ];

  const verdict = pick(VERDICTS, finalScore)
  const overallTone = toneFor(finalScore)

  const downloadPDF = () => {
    const doc = new jsPDF("p", "mm", "a4");

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    const contentWidth = pageWidth - margin * 2;

    let currentY = 25;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(...PDF.ink);
    doc.text("Interview report", margin, currentY);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...PDF.muted);
    doc.text("INTERVEXA", pageWidth - margin, currentY, { align: "right" });

    currentY += 4;
    doc.setDrawColor(...PDF.accent);
    doc.setLineWidth(0.6);
    doc.line(margin, currentY, pageWidth - margin, currentY);

    currentY += 16;

    // ================= FINAL SCORE =================
    doc.setFontSize(8);
    doc.setTextColor(...PDF.muted);
    doc.text("FINAL SCORE", margin, currentY);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(36);
    doc.setTextColor(...PDF.ink);
    doc.text(`${finalScore}`, margin, currentY + 15);

    doc.setFontSize(13);
    doc.setTextColor(...PDF.muted);
    doc.text("/10", margin + 20, currentY + 15);

    // Skills sit on the same baseline as the score, to its right.
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...PDF.ink);

    const skillRows = [
      `Confidence          ${confidence}/10`,
      `Communication    ${communication}/10`,
      `Correctness         ${correctness}/10`,
    ];
    skillRows.forEach((row, index) => {
      doc.text(row, margin + 70, currentY + 4 + index * 6);
    });

    currentY += 26;

    doc.setDrawColor(...PDF.rule);
    doc.setLineWidth(0.2);
    doc.line(margin, currentY, pageWidth - margin, currentY);

    currentY += 12;

    // ================= ADVICE =================
    const advice = pick(ADVICE, finalScore).text;
    const splitAdvice = doc.splitTextToSize(advice, contentWidth - 16);
    const adviceHeight = splitAdvice.length * 5 + 18;

    doc.setFillColor(...PDF.wash);
    doc.roundedRect(margin, currentY, contentWidth, adviceHeight, 3, 3, "F");

    doc.setFontSize(8);
    doc.setTextColor(...PDF.accent);
    doc.text("ASSESSMENT", margin + 8, currentY + 9);

    doc.setFontSize(10);
    doc.setTextColor(...PDF.ink);
    doc.text(splitAdvice, margin + 8, currentY + 17);

    currentY += adviceHeight + 14;

    // ================= QUESTION TABLE =================
    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [["#", "Question", "Score", "Feedback"]],
      body: questionWiseScore.map((q, i) => [
        `${i + 1}`,
        q.question,
        `${q.score}/10`,
        q.feedback,
      ]),
      theme: "plain",
      styles: {
        fontSize: 9,
        cellPadding: 4,
        valign: "top",
        textColor: PDF.ink,
        lineColor: PDF.rule,
        lineWidth: { bottom: 0.2 },
      },
      headStyles: {
        fontStyle: "bold",
        fontSize: 8,
        textColor: PDF.muted,
        lineColor: PDF.ink,
        lineWidth: { bottom: 0.4 },
      },
      columnStyles: {
        0: { cellWidth: 8 },
        1: { cellWidth: 55 },
        2: { cellWidth: 16 },
        3: { cellWidth: "auto", textColor: PDF.muted },
      },
    });

    doc.save("Intervexa_Interview_Report.pdf");

    // A plain call, not a hook: this component stays hook-free (see above).
    // PostHog's $pathname on the event says whether the download came from
    // the end of an interview (/interview) or from history (/report/:id).
    track(EVENTS.REPORT_DOWNLOADED, {
      final_score: finalScore,
      question_count: questionWiseScore.length,
    })
  };

  return (
    <div className='min-h-below-header'>
      <div className='max-w-6xl mx-auto px-5 sm:px-6 py-10 md:py-12'>

        {/* ============================== MASTHEAD ============================== */}
        <div className='flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5 mb-8'>
          <div>
            <span className='badge'>
              <BsStars size={13} className='text-accent' />
              Interview report
            </span>

            <h1 className='display display-2 mt-6'>
              Your <span className='gradient-text'>performance</span>
            </h1>

            <p className='text-[15px] leading-relaxed mt-3 max-w-md'>
              {questionWiseScore.length} question{questionWiseScore.length === 1 ? "" : "s"} scored on
              communication, correctness and confidence.
            </p>
          </div>

          <button
            onClick={downloadPDF}
            className='h-11 px-5 border border-line hover:border-line-strong text-ink text-sm font-bold rounded-full transition-colors inline-flex items-center justify-center gap-2 shrink-0'
          >
            <FiDownload size={15} />
            Download PDF
          </button>
        </div>

        {/* =========================== HEADLINE FIGURE =========================== */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className='grid lg:grid-cols-12 gap-5'
        >
          {/* The score as the largest thing on the page — it is the one figure
              the reader came for. */}
          <div className='lg:col-span-5 rounded-3xl p-7 sm:p-9 text-white bg-gradient-to-br from-grad-from via-grad-via to-grad-to'>
            <p className='text-xs font-bold uppercase tracking-wider text-white/70'>Final score</p>

            <p className='display text-white text-[clamp(3.5rem,13vw,5.5rem)] leading-none tabular-nums mt-3'>
              {finalScore}<span className='text-white/60 text-[32px]'>/10</span>
            </p>

            <span className='inline-flex items-center h-7 px-3.5 rounded-full bg-white/20 text-white text-xs font-bold mt-5'>
              {overallTone.label}
            </span>

            <div className='mt-7 pt-6 border-t border-white/20'>
              <p className='text-white font-bold text-[17px] leading-snug'>{verdict.headline}</p>
              <p className='text-white/80 text-[15px] leading-relaxed mt-2'>{verdict.detail}</p>
            </div>
          </div>

          <div className='lg:col-span-7 card rounded-3xl p-7 sm:p-9'>
            <h2 className='display text-[20px] mb-7'>Skill breakdown</h2>

            <dl className='space-y-6'>
              {skills.map((skill, index) => {
                const tone = toneFor(skill.value)

                return (
                  <div key={skill.label}>
                    <div className='flex justify-between items-baseline mb-2.5'>
                      <dt className='text-[15px] font-bold text-ink'>{skill.label}</dt>
                      <dd className={`text-[15px] font-bold tabular-nums ${tone.text}`}>
                        {skill.value}<span className='text-faint font-semibold'>/10</span>
                      </dd>
                    </div>

                    <div className='h-2.5 rounded-full bg-sunken overflow-hidden'>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(skill.value / 10) * 100}%` }}
                        transition={{ duration: 0.7, delay: 0.15 + index * 0.08, ease: [0.22, 1, 0.36, 1] }}
                        className={`${tone.bar} h-full rounded-full`}
                      />
                    </div>
                  </div>
                )
              })}
            </dl>
          </div>
        </motion.section>

        {/* ================================ TREND ================================ */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.06 }}
          className='card rounded-3xl p-7 sm:p-9 mt-5'
        >
          <div className='flex flex-wrap items-end justify-between gap-3 mb-7'>
            <div>
              <h2 className='display text-[20px]'>Score per question</h2>
              <p className='text-sm mt-1.5'>
                The difficulty ramps as the interview goes on, so a downward slope
                near the end is normal.
              </p>
            </div>
          </div>

          <div className='h-64'>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={questionScoreData} margin={{ top: 4, right: 4, bottom: 0, left: -26 }}>
                <defs>
                  <linearGradient id='scoreFill' x1='0' y1='0' x2='0' y2='1'>
                    <stop offset='0%' stopColor={CHART.accent} stopOpacity={0.25} />
                    <stop offset='100%' stopColor={CHART.accent} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id='scoreStroke' x1='0' y1='0' x2='1' y2='0'>
                    <stop offset='0%' stopColor={CHART.accent} />
                    <stop offset='100%' stopColor={CHART.gradTo} />
                  </linearGradient>
                </defs>

                <CartesianGrid stroke={CHART.line} vertical={false} />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={{ stroke: CHART.line }}
                  tick={{ fill: CHART.faint, fontSize: 12, fontWeight: 600 }}
                />
                <YAxis
                  domain={[0, 10]}
                  ticks={[0, 5, 10]}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: CHART.faint, fontSize: 12, fontWeight: 600 }}
                />
                <Tooltip
                  cursor={{ stroke: CHART.lineStrong }}
                  contentStyle={{
                    borderRadius: 12,
                    border: `1px solid ${CHART.line}`,
                    backgroundColor: CHART.surface,
                    color: CHART.ink,
                    fontSize: 13,
                    fontWeight: 600,
                    boxShadow: '0 12px 28px -12px rgba(16,24,40,0.25)',
                  }}
                />
                {/* Recharts' entrance animation is the one piece of motion in the
                    app that ignores prefers-reduced-motion — it sweeps a clip path
                    in JS, below the level the CSS media query can reach. The
                    section already fades in as a whole, so the sweep is switched
                    off rather than left as the single animation a motion-sensitive
                    reader cannot turn off. */}
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="score"
                  stroke="url(#scoreStroke)"
                  fill="url(#scoreFill)"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: CHART.accent, strokeWidth: 0 }}
                  activeDot={{ r: 5.5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

        {/* ========================== QUESTION BREAKDOWN ========================== */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className='mt-12'
        >
          <h2 className='display display-3 mb-6'>
            What you were <span className='gradient-text'>asked</span>
          </h2>

          {questionWiseScore.length === 0 ? (
            <div className='card rounded-3xl p-8'>
              <p className='text-[15px]'>
                No per-question scores were recorded for this interview.
              </p>
            </div>
          ) : (
            <div className='grid gap-4'>
              {questionWiseScore.map((q, i) => {
                const value = q.score ?? 0
                const tone = toneFor(value)

                return (
                  <article key={i} className='card rounded-3xl p-6 sm:p-7'>
                    <div className='flex items-start justify-between gap-5 mb-4'>
                      <div className='min-w-0'>
                        <p className='eyebrow mb-2'>Question {i + 1}</p>
                        {/* Questions and feedback are written from the user's
                            resume and answers. */}
                        <h3 className='ph-sensitive text-[17px] font-bold text-ink leading-snug'>
                          {q.question || "Question not available"}
                        </h3>
                      </div>

                      <div className={`shrink-0 w-14 h-14 rounded-2xl grid place-items-center ${tone.soft}`}>
                        <span className={`display text-[20px] tabular-nums ${tone.text}`}>{value}</span>
                      </div>
                    </div>

                    <div className='rounded-2xl bg-raised border border-line px-4 py-3.5'>
                      <p className='eyebrow mb-1.5'>Feedback</p>
                      <p className='ph-sensitive text-[15px] leading-relaxed'>
                        {q.feedback && q.feedback.trim() !== ""
                          ? q.feedback
                          : "No feedback available for this question."}
                      </p>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </motion.section>
      </div>
    </div>
  )
}

export default Step3Report
