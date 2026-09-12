import React from 'react'
import { FiAlertCircle, FiCheckCircle, FiInfo, FiX } from 'react-icons/fi'

const VARIANTS = {
    error: {
        wrapper: 'bg-danger-soft border-danger/30 text-danger',
        icon: <FiAlertCircle size={18} className='text-danger shrink-0 mt-0.5' />,
    },
    success: {
        wrapper: 'bg-accent-soft border-accent/30 text-accent',
        icon: <FiCheckCircle size={18} className='text-accent shrink-0 mt-0.5' />,
    },
    info: {
        wrapper: 'bg-raised border-line text-muted',
        icon: <FiInfo size={18} className='text-faint shrink-0 mt-0.5' />,
    },
}

/**
 * Inline message block. Renders nothing when there is no message, so callers can
 * drop it in unconditionally and just manage a string in state.
 */
function Alert({ message, variant = 'error', onClose, className = '' }) {
    if (!message) return null

    const { wrapper, icon } = VARIANTS[variant] ?? VARIANTS.error

    return (
        <div
            role={variant === 'error' ? 'alert' : 'status'}
            className={`flex items-start gap-3 border rounded-xl px-4 py-3 text-sm ${wrapper} ${className}`}
        >
            {icon}
            <p className='flex-1 leading-relaxed'>{message}</p>

            {onClose && (
                <button
                    type='button'
                    onClick={onClose}
                    aria-label='Dismiss'
                    className='shrink-0 opacity-60 hover:opacity-100 transition'
                >
                    <FiX size={16} />
                </button>
            )}
        </div>
    )
}

export default Alert
