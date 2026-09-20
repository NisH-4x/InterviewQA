import React from 'react'

/**
 * Question countdown.
 *
 * Was a circular progress ring — the default dashboard widget, and a poor fit
 * for a number you have to read at a glance while talking. A ring encodes the
 * remaining time as an angle you then have to decode; a large figure over a
 * depleting bar gives you the number directly and the proportion in your
 * peripheral vision, which is the only thing the ring was ever for.
 */
function Timer({ timeLeft = 0, totalTime = 60 }) {
  const safeTotal = totalTime > 0 ? totalTime : 60
  const remaining = Math.max(0, Math.min(timeLeft, safeTotal))
  const ratio = remaining / safeTotal

  // Two thresholds, matching how the number actually feels while answering:
  // under a quarter left is a warning, the last ten seconds are urgent.
  const urgent = remaining <= 10
  const low = ratio <= 0.25

  const text = urgent ? 'text-danger' : low ? 'text-warn' : 'text-ink'
  const fill = urgent
    ? 'bg-danger-fill'
    : low
      ? 'bg-warn-fill'
      : 'bg-gradient-to-r from-grad-from to-grad-via'

  return (
    <div
      className='card p-5'
      role='timer'
      aria-live='off'
      aria-label={`${remaining} seconds remaining`}
    >
      <div className='flex items-baseline justify-between gap-3 mb-3'>
        <p className='eyebrow'>Time left</p>

        <p className={`display text-[30px] leading-none tabular-nums transition-colors ${text}`}>
          {remaining}
          <span className='text-faint text-base font-bold'>s</span>
        </p>
      </div>

      <div className='h-2 rounded-full bg-sunken overflow-hidden'>
        <div
          className={`h-full rounded-full ${fill} transition-[width] duration-1000 ease-linear`}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  )
}

export default Timer
