import React from 'react'
import { Link } from 'react-router-dom'
import Wordmark from './Wordmark'

const COLUMNS = [
  {
    heading: "Product",
    links: [
      { to: "/interview", label: "Start an interview" },
      { to: "/history", label: "Interview history" },
      { to: "/pricing", label: "Pricing" },
    ],
  },
  {
    heading: "Account",
    links: [
      { to: "/profile", label: "Profile" },
      { to: "/login", label: "Sign in" },
      { to: "/signup", label: "Create account" },
    ],
  },
]

function Footer() {
  return (
    <footer className='border-t border-line bg-raised'>
      <div className='max-w-6xl mx-auto px-5 sm:px-6'>

        <div className='grid gap-10 md:grid-cols-12 py-14'>
          <div className='md:col-span-6'>
            <Link to='/' className='inline-block py-1 hover:opacity-80 transition-opacity'>
              <Wordmark size='lg' />
            </Link>

            <p className='text-[15px] leading-relaxed max-w-xs mt-4'>
              AI mock interviews, scored on the three things a real panel is
              listening for: communication, correctness and confidence.
            </p>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.heading} className='md:col-span-3'>
              <p className='eyebrow mb-4'>{column.heading}</p>

              {/* The anchors carry the vertical padding rather than the list
                  carrying gaps: on a phone that turns each row into a ~46px
                  target instead of an 18px line of text. */}
              <ul className='space-y-0 sm:space-y-1'>
                {column.links.map((link) => (
                  <li key={link.to + link.label}>
                    <Link
                      to={link.to}
                      className='block py-3.5 sm:py-1.5 text-sm font-medium hover:text-accent transition-colors'
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className='border-t border-line py-6 flex flex-wrap items-center justify-between gap-3'>
          <p className='text-sm text-faint'>
            © {new Date().getFullYear()} Intervexa. All rights reserved.
          </p>
          <p className='text-sm text-faint'>
            Practise before it counts
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
