import React from 'react'
import { FiAlertCircle, FiCheckCircle, FiInfo, FiX } from 'react-icons/fi'

const VARIANTS = {
    error: {
        wrapper: 'bg-red-50 border-red-200 text-red-700',
        icon: <FiAlertCircle size={18} className='text-red-500 shrink-0 mt-0.5' />,
    },
    success: {
        wrapper: 'bg-emerald-50 border-emerald-200 text-emerald-700',
        icon: <FiCheckCircle size={18} className='text-emerald-600 shrink-0 mt-0.5' />,
    },
    info: {
        wrapper: 'bg-gray-50 border-gray-200 text-gray-700',
        icon: <FiInfo size={18} className='text-gray-500 shrink-0 mt-0.5' />,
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
