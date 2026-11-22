import React, { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { motion } from "motion/react"
import { HiOutlineLogout } from "react-icons/hi";
import { FiChevronDown, FiMenu, FiX } from "react-icons/fi";
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import api, { clearToken } from '../utils/api';
import { setUserData } from '../redux/userSlice';
import Wordmark from './Wordmark';
import { EVENTS, track } from '../utils/analytics';

const NAV_LINKS = [
    { to: "/interview", label: "Interview" },
    { to: "/history", label: "History" },
    { to: "/pricing", label: "Pricing" },
]

function Navbar() {
    const { userData } = useSelector((state) => state.user)
    const [menuOpen, setMenuOpen] = useState(false)
    const [mobileOpen, setMobileOpen] = useState(false)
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

    // The mobile sheet covers the page, so it must not survive a route change.
    useEffect(() => {
        setMenuOpen(false)
        setMobileOpen(false)
    }, [location.pathname])

    // Stop the page scrolling underneath the open mobile sheet.
    useEffect(() => {
        document.body.style.overflow = mobileOpen ? "hidden" : ""
        return () => { document.body.style.overflow = "" }
    }, [mobileOpen])

    const handleLogout = async () => {
        // Captured while still identified. AnalyticsTracker resets PostHog
        // once userData clears below.
        track(EVENTS.LOGGED_OUT, { source: "navbar" })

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
            setMobileOpen(false)
            navigate("/")
        }
    }

    // Send the user back where they were once they finish signing in.
    const goToAuth = (path = "/login") => () => {
        setMobileOpen(false)
        navigate(path, { state: { from: location } })
    }

    const initial = userData?.name?.slice(0, 1).toUpperCase()

    const avatar = (size, text = 'text-xs') => (
        <span className={`${size} ${text} rounded-full overflow-hidden shrink-0 grid place-items-center font-bold text-white bg-gradient-to-br from-grad-from to-grad-to`}>
            {userData?.avatar
                // ph-no-capture: a photo of the user, kept out of replays and
                // autocapture (its src is the whole image as a data URL).
                ? <img src={userData.avatar} alt='' className='ph-no-capture w-full h-full object-cover' />
                : initial}
        </span>
    )

    return (
        // A pill floating clear of the page rather than a bar pinned to its top
        // edge — the page background runs underneath it, which is what keeps the
        // hero's grid reading as continuous behind the header.
        <header className='sticky top-0 z-50 pt-4 px-4'>
            <nav className='max-w-5xl mx-auto h-16 pl-5 pr-3 flex items-center justify-between gap-4 bg-white/85 backdrop-blur-md border border-line rounded-2xl shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)]'>

                <div className='flex items-center gap-5 min-w-0'>
                    <Link to='/' className='shrink-0 py-1 hover:opacity-80 transition-opacity'>
                        <Wordmark />
                    </Link>

                    <span className='hidden md:block w-px h-6 bg-line' />

                    <div className='hidden md:flex items-center gap-1'>
                        {NAV_LINKS.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                className={({ isActive }) => `px-3 py-2 text-sm font-semibold rounded-lg transition-colors ${
                                    isActive
                                        ? "text-accent bg-accent-soft"
                                        : "text-muted hover:text-ink hover:bg-raised"
                                }`}
                            >
                                {link.label}
                            </NavLink>
                        ))}
                    </div>
                </div>

                <div className='flex items-center gap-2 shrink-0'>
                    {userData ? (
                        <>
                            <Link
                                to='/pricing'
                                title='Credits remaining'
                                className='hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-accent-soft text-accent text-sm font-bold hover:bg-accent-ring transition-colors'
                            >
                                {userData.credits ?? 0}
                                <span className='font-semibold text-accent/70'>credits</span>
                            </Link>

                            <div className='relative hidden md:block' ref={menuRef}>
                                <button
                                    onClick={() => setMenuOpen((open) => !open)}
                                    aria-haspopup='menu'
                                    aria-expanded={menuOpen}
                                    className='flex items-center gap-1 pl-1 pr-1.5 h-10 rounded-full hover:bg-raised transition-colors'
                                >
                                    {avatar('w-8 h-8')}
                                    <FiChevronDown size={14} className='text-faint' />
                                </button>

                                {menuOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.14 }}
                                        role='menu'
                                        className='absolute right-0 mt-2.5 w-60 bg-white border border-line rounded-2xl shadow-[0_12px_32px_-12px_rgb(16_24_40/0.2)] p-1.5'
                                    >
                                        <div className='px-2.5 py-2.5 mb-1 border-b border-line flex items-center gap-2.5'>
                                            {avatar('w-9 h-9', 'text-sm')}

                                            <div className='ph-sensitive min-w-0'>
                                                <p className='text-sm font-bold text-ink truncate'>{userData.name}</p>
                                                <p className='text-xs text-faint truncate'>{userData.email}</p>
                                            </div>
                                        </div>

                                        <Link to='/profile' role='menuitem' className='block px-2.5 py-2 text-sm font-semibold text-muted rounded-lg hover:bg-raised hover:text-ink transition-colors'>
                                            Profile
                                        </Link>
                                        <Link to='/history' role='menuitem' className='block px-2.5 py-2 text-sm font-semibold text-muted rounded-lg hover:bg-raised hover:text-ink transition-colors'>
                                            Interview history
                                        </Link>

                                        <button
                                            onClick={handleLogout}
                                            role='menuitem'
                                            className='w-full text-left px-2.5 py-2 text-sm font-semibold text-danger rounded-lg hover:bg-danger-soft transition-colors flex items-center gap-2'
                                        >
                                            <HiOutlineLogout size={15} />
                                            Sign out
                                        </button>
                                    </motion.div>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className='hidden md:flex items-center gap-1'>
                            <button
                                onClick={goToAuth("/login")}
                                className='h-10 px-4 text-sm font-semibold text-muted hover:text-ink transition-colors'
                            >
                                Sign in
                            </button>
                            <button
                                onClick={goToAuth("/signup")}
                                className='h-10 px-5 bg-accent hover:bg-accent-hover text-white text-sm font-bold rounded-full transition-colors'
                            >
                                Get started
                            </button>
                        </div>
                    )}

                    {/* Mobile trigger. Below md the links above are hidden, so
                        without this there is no way to navigate on a phone. */}
                    <button
                        onClick={() => setMobileOpen((open) => !open)}
                        aria-label={mobileOpen ? "Close menu" : "Open menu"}
                        aria-expanded={mobileOpen}
                        className='md:hidden w-10 h-10 rounded-xl hover:bg-raised transition-colors grid place-items-center text-ink'
                    >
                        {mobileOpen ? <FiX size={20} /> : <FiMenu size={20} />}
                    </button>
                </div>
            </nav>

            {/* Mobile sheet. Fixed and full-bleed below the header so no page
                content shows through behind it.

                It fades rather than slides: the sheet starts exactly at the
                header's bottom edge, so a -8px entrance offset drew it over the
                floating pill's border for the length of the animation. */}
            {mobileOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.16 }}
                    className='md:hidden fixed left-0 right-0 bottom-0 top-[var(--spacing-header)] bg-canvas overflow-y-auto'
                >
                    <div className='px-5 py-5 space-y-1.5'>
                        {NAV_LINKS.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                className={({ isActive }) => `block px-4 py-3.5 text-[15px] font-bold rounded-xl transition-colors ${
                                    isActive ? "bg-accent-soft text-accent" : "text-muted hover:bg-raised"
                                }`}
                            >
                                {link.label}
                            </NavLink>
                        ))}

                        {userData ? (
                            <>
                                <NavLink to='/profile' className='block px-4 py-3.5 text-[15px] font-bold text-muted rounded-xl hover:bg-raised transition-colors'>
                                    Profile
                                </NavLink>

                                <div className='pt-4 mt-3 border-t border-line flex items-center justify-between'>
                                    <span className='inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-accent-soft text-accent text-sm font-bold'>
                                        {userData.credits ?? 0}
                                        <span className='font-semibold text-accent/70'>credits</span>
                                    </span>

                                    <button
                                        onClick={handleLogout}
                                        className='text-sm font-bold text-danger flex items-center gap-2 px-3 py-2'
                                    >
                                        <HiOutlineLogout size={15} />
                                        Sign out
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className='pt-4 mt-3 border-t border-line space-y-2.5'>
                                <button
                                    onClick={goToAuth("/signup")}
                                    className='w-full h-12 bg-accent hover:bg-accent-hover text-white text-sm font-bold rounded-full transition-colors'
                                >
                                    Get started
                                </button>
                                <button
                                    onClick={goToAuth("/login")}
                                    className='w-full h-12 border border-line text-ink text-sm font-bold rounded-full hover:bg-raised transition-colors'
                                >
                                    Sign in
                                </button>
                            </div>
                        )}
                    </div>
                </motion.div>
            )}
        </header>
    )
}

export default Navbar
