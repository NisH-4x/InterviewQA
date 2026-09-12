import React from 'react'
import { FiDownload } from 'react-icons/fi';
import { motion } from "motion/react"
import { buildStyles, CircularProgressbar } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"

/**
 * Recharts and react-circular-progressbar want concrete colour values, so the
 * tokens in index.css can't reach them. These mirror that file — if a colour
 * changes there, change it here too.
 */
const CHART = {
  accent: "#34d399",
  warn: "#fbbf24",
  danger: "#f87171",
  grid: "#1e1e22",
  cursor: "#34343c",
  axis: "#6e6e78",
  surface: "#0b0b0d",
  ink: "#f7f7f8",
}

/**
 * Scores are out of 10 throughout. One scale, three bands — used for the ring,
 * the skill bars and the per-question badges so a number means the same thing
 * wherever it appears.
 */
const toneFor = (value) => {
  if (value >= 8) return { text: "text-accent", soft: "bg-accent-soft", bar: "bg-accent", hex: CHART.accent }
  if (value >= 5) return { text: "text-warn", soft: "bg-warn-soft", bar: "bg-warn", hex: CHART.warn }
  return { text: "text-danger", soft: "bg-danger-soft", bar: "bg-danger", hex: CHART.danger }
}

const VERDICTS = [
  { min: 8, headline: "Ready for job opportunities.", detail: "Excellent clarity and structured responses." },
  { min: 5, headline: "Needs minor improvement before interviews.", detail: "Good foundation — refine your articulation." },
  { min: 0, headline: "Significant improvement required.", detail: "Work on clarity and confidence." },
]

function Step3Report({ report }) {
  // Renders no-hooks-first by design: the component previously called
  // useNavigate below this guard, so the hook order changed between the
  // loading and loaded renders. Keep this component hook-free, or move any
  // future hook above the guard.
  if (!report) {
    return (
      <div className="min-h-below-header flex items-center justify-center">
        <p className="text-muted text-sm">Loading report…</p>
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

  const verdict = VERDICTS.find((entry) => finalScore >= entry.min) ?? VERDICTS.at(-1)
  const overallTone = toneFor(finalScore)
  const percentage = (finalScore / 10) * 100;


  const downloadPDF = () => {
  const doc = new jsPDF("p", "mm", "a4");

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;

  let currentY = 25;

  // ================= TITLE =================
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(34, 197, 94);
  doc.text("AI Interview Performance Report", pageWidth / 2, currentY, {
    align: "center",
  });

  currentY += 5;

  // underline
  doc.setDrawColor(34, 197, 94);
  doc.line(margin, currentY + 2, pageWidth - margin, currentY + 2);

  currentY += 15;

  // ================= FINAL SCORE BOX =================
  doc.setFillColor(240, 253, 244);
  doc.roundedRect(margin, currentY, contentWidth, 20, 4, 4, "F");

  doc.setFontSize(14);
  doc.setTextColor(0, 0, 0);
  doc.text(
    `Final Score: ${finalScore}/10`,
    pageWidth / 2,
    currentY + 12,
    { align: "center" }
  );

  currentY += 30;

  // ================= SKILLS BOX =================
  doc.setFillColor(249, 250, 251);
  doc.roundedRect(margin, currentY, contentWidth, 30, 4, 4, "F");

  doc.setFontSize(12);

  doc.text(`Confidence: ${confidence}`, margin + 10, currentY + 10);
  doc.text(`Communication: ${communication}`, margin + 10, currentY + 18);
  doc.text(`Correctness: ${correctness}`, margin + 10, currentY + 26);

  currentY += 45;

  // ================= ADVICE =================
  let advice = "";

  if (finalScore >= 8) {
    advice =
      "Excellent performance. Maintain confidence and structure. Continue refining clarity and supporting answers with strong real-world examples.";
  } else if (finalScore >= 5) {
    advice =
      "Good foundation shown. Improve clarity and structure. Practice delivering concise, confident answers with stronger supporting examples.";
  } else {
    advice =
      "Significant improvement required. Focus on structured thinking, clarity, and confident delivery. Practice answering aloud regularly.";
  }

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(220);
  doc.roundedRect(margin, currentY, contentWidth, 35, 4, 4);

  doc.setFont("helvetica", "bold");
  doc.text("Professional Advice", margin + 10, currentY + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);

  const splitAdvice = doc.splitTextToSize(advice, contentWidth - 20);
  doc.text(splitAdvice, margin + 10, currentY + 20);

  currentY += 50;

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
  styles: {
    fontSize: 9,
    cellPadding: 5,
    valign: "top",
  },
  headStyles: {
    fillColor: [34, 197, 94],
    textColor: 255,
    halign: "center",
  },
  columnStyles: {
    0: { cellWidth: 10, halign: "center" }, // index
    1: { cellWidth: 55 }, // question
    2: { cellWidth: 20, halign: "center" }, // score
    3: { cellWidth: "auto" }, // feedback
  },
  alternateRowStyles: {
    fillColor: [249, 250, 251],
  },
});


  doc.save("AI_Interview_Report.pdf");
};

  const card = 'bg-surface border border-line rounded-2xl'

  return (
    <div className='min-h-below-header'>
      <div className='max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12'>

        <div className='flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5 mb-8 sm:mb-10'>
          <div>
            <p className='eyebrow mb-3'>Interview report</p>
            <h1 className='text-[24px] sm:text-[28px] md:text-[36px] font-semibold tracking-display leading-tight'>
              Your performance breakdown
            </h1>
            <p className='text-muted text-sm mt-2.5'>
              {questionWiseScore.length} question{questionWiseScore.length === 1 ? "" : "s"} scored on
              communication, correctness and confidence.
            </p>
          </div>

          <button
            onClick={downloadPDF}
            className='group h-11 px-5 bg-ink text-on-ink text-sm font-medium rounded-lg hover:bg-ink/90 transition inline-flex items-center justify-center gap-2 shrink-0'
          >
            <FiDownload size={15} />
            Download PDF
          </button>
        </div>

        <div className='grid grid-cols-1 lg:grid-cols-3 gap-5'>

          <div className='space-y-5'>

            {/* Overall score */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className={`${card} p-6 sm:p-8 text-center`}
            >
              <p className='eyebrow mb-7'>Overall</p>

              <div className='w-28 h-28 mx-auto'>
                <CircularProgressbar
                  value={percentage}
                  text={`${finalScore}`}
                  strokeWidth={7}
                  styles={buildStyles({
                    textSize: "28px",
                    pathColor: overallTone.hex,
                    textColor: CHART.ink,
                    trailColor: CHART.grid,
                    pathTransitionDuration: 0.8,
                  })}
                />
              </div>

              <p className='text-xs text-faint mt-4'>out of 10</p>

              <div className='mt-6 pt-6 border-t border-line'>
                <p className='font-medium text-sm'>{verdict.headline}</p>
                <p className='text-muted text-sm mt-1.5 leading-relaxed'>{verdict.detail}</p>
              </div>
            </motion.div>

            {/* Skills */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className={`${card} p-6 sm:p-7`}
            >
              <p className='eyebrow mb-7'>Skill evaluation</p>

              <div className='space-y-6'>
                {skills.map((skill) => {
                  const tone = toneFor(skill.value)

                  return (
                    <div key={skill.label}>
                      <div className='flex justify-between items-baseline mb-2.5'>
                        <span className='text-sm'>{skill.label}</span>
                        <span className={`text-sm font-semibold tabular-nums ${tone.text}`}>
                          {skill.value}
                          <span className='text-faint font-normal'>/10</span>
                        </span>
                      </div>

                      <div className='bg-raised h-1.5 rounded-full overflow-hidden'>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${skill.value * 10}%` }}
                          transition={{ duration: 0.6, delay: 0.2 }}
                          className={`${tone.bar} h-full rounded-full`}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </motion.div>
          </div>

          <div className='lg:col-span-2 space-y-5'>

            {/* Trend */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.04 }}
              className={`${card} p-6 sm:p-7`}
            >
              <p className='eyebrow mb-7'>Score per question</p>

              <div className='h-64'>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={questionScoreData} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
                    <defs>
                      <linearGradient id='scoreFill' x1='0' y1='0' x2='0' y2='1'>
                        <stop offset='0%' stopColor={CHART.accent} stopOpacity={0.22} />
                        <stop offset='100%' stopColor={CHART.accent} stopOpacity={0} />
                      </linearGradient>
                    </defs>

                    <CartesianGrid stroke={CHART.grid} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: CHART.axis, fontSize: 12 }}
                    />
                    <YAxis
                      domain={[0, 10]}
                      ticks={[0, 5, 10]}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: CHART.axis, fontSize: 12 }}
                    />
                    <Tooltip
                      cursor={{ stroke: CHART.cursor }}
                      contentStyle={{
                        borderRadius: 10,
                        border: `1px solid ${CHART.grid}`,
                        backgroundColor: CHART.surface,
                        color: CHART.ink,
                        fontSize: 13,
                        boxShadow: '0 8px 28px rgb(0 0 0 / 0.6)',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke={CHART.accent}
                      fill="url(#scoreFill)"
                      strokeWidth={2}
                      dot={{ r: 3, fill: CHART.accent, strokeWidth: 0 }}
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Per-question breakdown */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.12 }}
              className={`${card} p-6 sm:p-7`}
            >
              <p className='eyebrow mb-7'>Question breakdown</p>

              {questionWiseScore.length === 0 ? (
                <p className='text-sm text-muted'>No per-question scores were recorded for this interview.</p>
              ) : (
                <div className='divide-y divide-line -my-5'>
                  {questionWiseScore.map((q, i) => {
                    const value = q.score ?? 0
                    const tone = toneFor(value)

                    return (
                      <div key={i} className='py-5'>
                        <div className='flex justify-between items-start gap-4 mb-3'>
                          <div className='min-w-0'>
                            <p className='text-xs text-faint mb-1 tabular-nums'>
                              Question {i + 1}
                            </p>
                            <p className='font-medium text-sm leading-relaxed'>
                              {q.question || "Question not available"}
                            </p>
                          </div>

                          <span className={`shrink-0 text-xs font-semibold tabular-nums px-2.5 py-1 rounded-full ${tone.soft} ${tone.text}`}>
                            {value}/10
                          </span>
                        </div>

                        <div className='bg-raised rounded-lg px-4 py-3'>
                          <p className='text-[11px] font-medium text-faint uppercase tracking-wider mb-1.5'>
                            AI feedback
                          </p>
                          <p className='text-sm text-muted leading-relaxed'>
                            {q.feedback && q.feedback.trim() !== ""
                              ? q.feedback
                              : "No feedback available for this question."}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Step3Report
