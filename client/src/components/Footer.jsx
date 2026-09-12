import React from 'react'
import { BsRobot } from 'react-icons/bs'
import { Link } from 'react-router-dom'

const LINKS = [
  { to: "/interview", label: "Interview" },
  { to: "/history", label: "History" },
  { to: "/pricing", label: "Pricing" },
]

function Footer() {
  return (
    <footer className='border-t border-line'>
      <div className='max-w-6xl mx-auto px-4 sm:px-6 py-12 flex flex-col md:flex-row md:items-center justify-between gap-8'>

        <div className='max-w-sm'>
          <Link to='/' className='flex items-center gap-2.5 mb-3'>
            <div className='bg-ink text-on-ink w-7 h-7 rounded-lg flex items-center justify-center'>
              <BsRobot size={14} />
            </div>
            <span className='font-semibold tracking-display text-sm'>Intervexa</span>
          </Link>

          <p className='text-sm text-muted leading-relaxed'>
            AI-powered interview preparation — built to improve communication,
            technical depth and confidence before the day itself.
          </p>
        </div>

        <nav className='flex items-center gap-6'>
          {LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className='text-sm text-muted hover:text-ink transition'
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className='border-t border-line'>
        <div className='max-w-6xl mx-auto px-4 sm:px-6 py-5'>
          <p className='text-xs text-faint'>
            © {new Date().getFullYear()} Intervexa
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
