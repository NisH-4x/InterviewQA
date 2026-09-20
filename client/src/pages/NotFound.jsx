import React from 'react'
import { Link } from 'react-router-dom'
import { FiArrowRight } from 'react-icons/fi'
import Navbar from '../components/Navbar'

/**
 * Catch-all for unmatched URLs. Without this, a near-miss like /report (the
 * real route is /report/:id) renders an empty document with no explanation.
 */
function NotFound() {
    return (
        <>
            <div
                aria-hidden='true'
                className='pointer-events-none absolute inset-x-0 top-0 h-[600px] -z-10 bg-grid bg-grid-fade'
            />

            <Navbar />

            <div className='min-h-below-header grid place-items-center px-5 py-20'>
                <div className='text-center max-w-md'>
                    <span className='badge'>Error 404</span>

                    <h1 className='display display-1 mt-7'>
                        Page <span className='gradient-text'>not found</span>
                    </h1>

                    <p className='text-[16px] leading-relaxed mt-5'>
                        That URL doesn't exist. If you were looking for a specific
                        interview report, open it from your history — every report you
                        have is kept there.
                    </p>

                    <div className='flex flex-wrap justify-center gap-3 mt-9'>
                        <Link
                            to='/'
                            className='group h-12 px-7 bg-accent hover:bg-accent-hover text-white text-[15px] font-bold rounded-full transition-colors inline-flex items-center gap-2'
                        >
                            Back to home
                            <FiArrowRight size={16} className='group-hover:translate-x-0.5 transition-transform' />
                        </Link>

                        <Link
                            to='/history'
                            className='h-12 px-7 bg-white border border-line hover:border-line-strong text-ink text-[15px] font-bold rounded-full transition-colors inline-flex items-center'
                        >
                            View history
                        </Link>
                    </div>
                </div>
            </div>
        </>
    )
}

export default NotFound
