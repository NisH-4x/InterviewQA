import React from 'react'
import { FiAlertCircle, FiCheckCircle, FiInfo, FiX } from 'react-icons/fi'

const VARIANTS = {
    error: {
        wrap: 'bg-danger-soft border-danger/20',
        icon: <FiAlertCircle size={17} className='text-danger shrink-0 mt-px' />,
    },
    success: {
        wrap: 'bg-good-soft border-good/20',
        icon: <FiCheckCircle size={17} className='text-good shrink-0 mt-px' />,
    },
    info: {
        wrap: 'bg-raised border-line',
        icon: <FiInfo size={17} className='text-faint shrink-0 mt-px' />,
    },
}

/**
 * Inline message block. Renders nothing when there is no message, so callers can
 * drop it in unconditionally and just manage a string in state.
 */
function Alert({ message, variant = 'error', onClose, className = '' }) {
    if (!message) return null

    const { wrap, icon } = VARIANTS[variant] ?? VARIANTS.error

    return (
        <div
            role={variant === 'error' ? 'alert' : 'status'}
            className={`flex items-start gap-3 border rounded-2xl px-4 py-3.5 text-sm ${wrap} ${className}`}
        >
            {icon}

            <p className='flex-1 leading-relaxed font-medium text-ink/85'>{message}</p>

            {onClose && (
                <button
                    type='button'
                    onClick={onClose}
                    aria-label='Dismiss'
                    className='shrink-0 -m-2 p-2 text-faint hover:text-ink transition-colors'
                >
                    <FiX size={15} />
                </button>
            )}
        </div>
    )
}

export default Alert
