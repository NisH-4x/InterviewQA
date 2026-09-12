import React from 'react'
import { FiLoader } from 'react-icons/fi'

/**
 * The API is hosted on a free tier that sleeps when idle, so the very first
 * request of a session can take ~30 seconds. Rather than let the app sit there
 * looking broken, say what is happening. Shown only once the wait is long
 * enough to be noticeable.
 */
function ColdStartNotice() {
  return (
    <div className='fixed bottom-5 left-1/2 -translate-x-1/2 z-[1000] w-[92%] max-w-md'>
      <div className='flex items-start gap-3 bg-surface border border-line shadow-xl rounded-2xl px-5 py-4'>
        <FiLoader size={18} className='text-accent shrink-0 mt-0.5 animate-spin' />

        <div>
          <p className='text-sm font-medium text-ink'>
            Waking up the server
          </p>
          <p className='text-xs text-muted mt-1 leading-relaxed'>
            The API sleeps when idle on the free tier. This first load can take
            up to 30 seconds — everything is fast after that.
          </p>
        </div>
      </div>
    </div>
  )
}

export default ColdStartNotice
