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
      <div className='flex items-start gap-3.5 bg-white border border-line rounded-2xl px-5 py-4 shadow-[0_16px_40px_-12px_rgb(16_24_40/0.25)]'>
        <span className='w-9 h-9 shrink-0 rounded-xl grid place-items-center text-white bg-gradient-to-br from-grad-from to-grad-via'>
          <FiLoader size={16} className='animate-spin' />
        </span>

        <div>
          <p className='text-sm font-bold text-ink'>Waking up the server</p>
          <p className='text-sm mt-1 leading-relaxed'>
            The API sleeps when idle on the free tier. This first load can take up
            to 30 seconds — everything is fast after that.
          </p>
        </div>
      </div>
    </div>
  )
}

export default ColdStartNotice
