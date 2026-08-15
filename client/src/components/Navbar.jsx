import React, { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { motion } from "motion/react"
import { BsRobot } from "react-icons/bs";
import { HiOutlineLogout } from "react-icons/hi";
import { FiChevronDown } from "react-icons/fi";
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import api, { clearToken } from '../utils/api';
import { setUserData } from '../redux/userSlice';

const NAV_LINKS = [
    { to: "/interview", label: "Interview" },
    { to: "/history", label: "History" },
    { to: "/pricing", label: "Pricing" },
]

function Navbar() {
    const { userData } = useSelector((state) => state.user)
    const [menuOpen, setMenuOpen] = useState(false)
    const navigate = useNavigate()
    const location = useLocation()
    const dispatch = useDispatch()
    const menuRef = useRef(null)

    // Close the account menu on an outside click or Escape. Without this the
    // menu stays open behind whatever the user clicks next.
    useEffect(() => {
        if (!menuOpen) return

        const onPointerDown = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setMenuOpen(false)
            }
        }
        const onKeyDown = (event) => {
            if (event.key === "Escape") setMenuOpen(false)
        }

        document.addEventListener("mousedown", onPointerDown)
        document.addEventListener("keydown", onKeyDown)

        return () => {
            document.removeEventListener("mousedown", onPointerDown)
            document.removeEventListener("keydown", onKeyDown)
        }
    }, [menuOpen])

    // Route changes should never leave the menu hanging open.
    useEffect(() => setMenuOpen(false), [location.pathname])

    const handleLogout = async () => {
        try {
            await api.get("/api/auth/logout")
        } catch (error) {
            // Signing out must succeed locally even if the request fails,
            // otherwise the user stays apparently signed in.
            console.error(error)
        } finally {
            clearToken()
            dispatch(setUserData(null))
            setMenuOpen(false)
            navigate("/")
        }
    }

    // Send the user back where they were once they finish signing in.
    const goToAuth = () => navigate("/auth", { state: { from: location } })

    return (
        <header className='sticky top-0 z-50 bg-canvas/80 backdrop-blur-md border-b border-line'>
            <nav className='max-w-6xl mx-auto px-6 h-header flex items-center justify-between gap-6'>

                <Link to='/' className='flex items-center gap-2.5 shrink-0'>
                    <div className='bg-ink text-white w-8 h-8 rounded-lg flex items-center justify-center'>
                        <BsRobot size={16} />
                    </div>
                    <span className='font-semibold tracking-display'>InterviewIQ</span>
                </Link>

                <div className='hidden md:flex items-center gap-1'>
                    {NAV_LINKS.map((link) => (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            className={({ isActive }) => `px-3.5 py-2 text-sm rounded-lg transition ${
                                isActive
                                    ? "text-ink font-medium bg-raised"
                                    : "text-muted hover:text-ink"
                            }`}
                        >
                            {link.label}
                        </NavLink>
                    ))}
                </div>

                <div className='flex items-center gap-3'>
                    {userData ? (
                        <>
                            <Link
                                to='/pricing'
                                title='Credits remaining'
                                className='hidden sm:flex items-center gap-2 h-9 px-3.5 rounded-lg border border-line hover:border-line-strong transition text-sm'
                            >
                                <span className='w-1.5 h-1.5 rounded-full bg-accent' />
                                <span className='font-medium tabular-nums'>{userData.credits ?? 0}</span>
                                <span className='text-muted'>credits</span>
                            </Link>

                            <div className='relative' ref={menuRef}>
                                <button
                                    onClick={() => setMenuOpen((open) => !open)}
                                    aria-haspopup='menu'
                                    aria-expanded={menuOpen}
                                    className='flex items-center gap-1.5 pl-1 pr-2 h-9 rounded-lg hover:bg-raised transition'
                                >
                                    <span className='w-7 h-7 bg-ink text-white rounded-md flex items-center justify-center text-xs font-semibold'>
                                        {userData.name?.slice(0, 1).toUpperCase()}
                                    </span>
                                    <FiChevronDown size={14} className='text-muted' />
                                </button>

                                {menuOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.14 }}
                                        role='menu'
                                        className='absolute right-0 mt-2 w-56 bg-surface border border-line rounded-xl shadow-lg shadow-black/5 p-1.5'
                                    >
                                        <div className='px-2.5 py-2 border-b border-line mb-1.5'>
                                            <p className='text-sm font-medium truncate'>{userData.name}</p>
                                            <p className='text-xs text-muted truncate'>{userData.email}</p>
                                        </div>

                                        <Link
                                            to='/history'
                                            role='menuitem'
                                            className='block px-2.5 py-2 text-sm rounded-lg hover:bg-raised transition'
                                        >
                                            Interview history
                                        </Link>
                                        <Link
                                            to='/pricing'
                                            role='menuitem'
                                            className='block px-2.5 py-2 text-sm rounded-lg hover:bg-raised transition sm:hidden'
                                        >
                                            {userData.credits ?? 0} credits · Buy more
                                        </Link>

                                        <button
                                            onClick={handleLogout}
                                            role='menuitem'
                                            className='w-full text-left px-2.5 py-2 text-sm rounded-lg hover:bg-raised transition flex items-center gap-2 text-red-600'
                                        >
                                            <HiOutlineLogout size={15} />
                                            Sign out
                                        </button>
                                    </motion.div>
                                )}
                            </div>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={goToAuth}
                                className='hidden sm:block px-3.5 py-2 text-sm text-muted hover:text-ink transition'
                            >
                                Sign in
                            </button>
                            <button
                                onClick={goToAuth}
                                className='h-9 px-4 bg-ink text-white text-sm font-medium rounded-lg hover:bg-ink/90 transition'
                            >
                                Get started
                            </button>
                        </>
                    )}
                </div>
            </nav>
        </header>
    )
}

export default Navbar
