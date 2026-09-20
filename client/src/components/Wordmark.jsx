import React from 'react'
import { FiMic } from 'react-icons/fi'

const SIZES = {
    sm: { tile: 'w-7 h-7 rounded-lg', icon: 13, text: 'text-[17px]' },
    md: { tile: 'w-9 h-9 rounded-xl', icon: 16, text: 'text-[20px]' },
    lg: { tile: 'w-11 h-11 rounded-2xl', icon: 19, text: 'text-[24px]' },
}

/**
 * The lockup: a tile carrying a mic, then the name set at the display weight.
 * A mic rather than a generic robot glyph — what actually makes this product
 * unusual is that you answer out loud.
 *
 * `onInk` is for the gradient panels. The tile's own gradient is the same one
 * those panels are painted with, so on top of one it vanishes into the
 * background; reversed out, it becomes a solid white chip instead.
 */
function Wordmark({ size = 'md', onInk = false, className = '' }) {
    const s = SIZES[size] ?? SIZES.md

    return (
        <span className={`inline-flex items-center gap-2.5 ${className}`}>
            <span
                className={`${s.tile} shrink-0 grid place-items-center ${
                    onInk
                        ? 'bg-white text-accent'
                        : 'text-white bg-gradient-to-br from-grad-from via-grad-via to-grad-to'
                }`}
            >
                <FiMic size={s.icon} strokeWidth={2.4} />
            </span>

            <span className={`display ${s.text} ${onInk ? 'text-white' : ''}`}>
                Intervexa
            </span>
        </span>
    )
}

export default Wordmark
