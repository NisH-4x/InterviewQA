import React from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'

/**
 * Catch-all for unmatched URLs. Without this, a near-miss like /report (the
 * real route is /report/:id) renders an empty document with no explanation.
 */
function NotFound() {
    return (
        <>
            <Navbar/>

            <div className='min-h-below-header flex items-center justify-center px-6'>
                <div className='text-center max-w-sm'>
                    <p className='eyebrow mb-4'>404</p>

                    <h1 className='text-[28px] font-semibold tracking-display mb-3'>
                        Page not found
                    </h1>

                    <p className='text-muted text-sm leading-relaxed mb-8'>
                        That URL doesn't exist. If you were looking for a specific
                        interview report, open it from your history.
                    </p>

                    <div className='flex flex-wrap justify-center gap-3'>
                        <Link
                            to='/'
                            className='h-11 px-5 bg-ink text-on-ink text-sm font-medium rounded-lg hover:bg-ink/90 transition inline-flex items-center'
                        >
                            Back to home
                        </Link>

                        <Link
                            to='/history'
                            className='h-11 px-5 bg-surface border border-line hover:border-line-strong text-sm font-medium rounded-lg transition inline-flex items-center'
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
