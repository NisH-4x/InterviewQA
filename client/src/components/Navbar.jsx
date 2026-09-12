import React, { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { motion } from "motion/react"
import { BsRobot } from "react-icons/bs";
import { HiOutlineLogout } from "react-icons/hi";
import { FiChevronDown, FiMenu, FiX } from "react-icons/fi";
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

    return (
        // Transparent wrapper: the page background (and its grid) runs straight
        // underneath, so the pill reads as floating rather than as a bar.
        <header className='sticky top-0 z-50 pt-4 px-4'>
            <nav className='max-w-5xl mx-auto h-16 pl-5 pr-3 flex items-center justify-between gap-3 bg-surface/90 backdrop-blur-md border border-line rounded-2xl shadow-sm shadow-black/[0.03]'>

                <div className='flex items-center gap-5 min-w-0'>
                    <Link to='/' className='flex items-center gap-2.5 shrink-0'>
                        <div className='bg-ink text-on-ink w-8 h-8 rounded-lg flex items-center justify-center'>
                            <BsRobot size={16} />
                        </div>
                        <span className='font-semibold tracking-display'>Intervexa</span>
                    </Link>

                    <span className='hidden md:block w-px h-6 bg-line' />

                    <div className='hidden md:flex items-center gap-1'>
                        {NAV_LINKS.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                className={({ isActive }) => `px-3 py-2 text-sm rounded-lg transition ${
                                    isActive ? "text-ink font-medium" : "text-muted hover:text-ink"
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
                                className='hidden sm:flex items-center gap-2 h-9 px-3.5 rounded-lg border border-line hover:border-line-strong transition text-sm'
                            >
                                <span className='w-1.5 h-1.5 rounded-full bg-accent' />
                                <span className='font-medium tabular-nums'>{userData.credits ?? 0}</span>
                                <span className='text-muted'>credits</span>
                            </Link>

                            <div className='relative hidden md:block' ref={menuRef}>
                                <button
                                    onClick={() => setMenuOpen((open) => !open)}
                                    aria-haspopup='menu'
                                    aria-expanded={menuOpen}
                                    className='flex items-center gap-1.5 pl-1 pr-2 h-9 rounded-lg hover:bg-raised transition'
                                >
                                    <span className='w-7 h-7 bg-ink text-on-ink rounded-md overflow-hidden flex items-center justify-center text-xs font-semibold'>
                                        {userData.avatar
                                            ? <img src={userData.avatar} alt='' className='w-full h-full object-cover' />
                                            : userData.name?.slice(0, 1).toUpperCase()}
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
                                        <div className='px-2.5 py-2 border-b border-line mb-1.5 flex items-center gap-2.5'>
                                            <span className='w-8 h-8 bg-ink text-on-ink rounded-lg overflow-hidden flex items-center justify-center text-xs font-semibold shrink-0'>
                                                {userData.avatar
                                                    ? <img src={userData.avatar} alt='' className='w-full h-full object-cover' />
                                                    : userData.name?.slice(0, 1).toUpperCase()}
                                            </span>

                                            <div className='min-w-0'>
                                                <p className='text-sm font-medium truncate'>{userData.name}</p>
                                                <p className='text-xs text-muted truncate'>{userData.email}</p>
                                            </div>
                                        </div>

                                        <Link to='/profile' role='menuitem' className='block px-2.5 py-2 text-sm rounded-lg hover:bg-raised transition'>
                                            Profile
                                        </Link>
                                        <Link to='/history' role='menuitem' className='block px-2.5 py-2 text-sm rounded-lg hover:bg-raised transition'>
                                            Interview history
                                        </Link>

                                        <button
                                            onClick={handleLogout}
                                            role='menuitem'
                                            className='w-full text-left px-2.5 py-2 text-sm rounded-lg hover:bg-raised transition flex items-center gap-2 text-danger'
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
                                className='h-10 px-4 text-sm text-muted hover:text-ink transition'
                            >
                                Sign in
                            </button>
                            <button
                                onClick={goToAuth("/signup")}
                                className='h-10 px-5 bg-ink text-on-ink text-sm font-medium rounded-xl hover:bg-ink/90 transition'
                            >
                                Create account
                            </button>
                        </div>
                    )}

                    {/* Mobile trigger. Below md the links above are hidden, so
                        without this there is no way to navigate on a phone. */}
                    <button
                        onClick={() => setMobileOpen((open) => !open)}
                        aria-label={mobileOpen ? "Close menu" : "Open menu"}
                        aria-expanded={mobileOpen}
                        className='md:hidden w-10 h-10 rounded-lg hover:bg-raised transition flex items-center justify-center'
                    >
                        {mobileOpen ? <FiX size={20} /> : <FiMenu size={20} />}
                    </button>
                </div>
            </nav>

            {/* Mobile sheet. Fixed and full-bleed below the header so no page
                content shows through behind it. */}
            {mobileOpen && (
                <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16 }}
                    className='md:hidden fixed left-0 right-0 bottom-0 top-[var(--spacing-header)] bg-canvas overflow-y-auto'
                >
                    <div className='px-6 py-6 space-y-1'>
                        {NAV_LINKS.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                className={({ isActive }) => `block px-1 py-3 text-[15px] transition ${
                                    isActive ? "text-ink font-medium" : "text-muted"
                                }`}
                            >
                                {link.label}
                            </NavLink>
                        ))}

                        {userData ? (
                            <>
                                <Link to='/profile' className='block px-1 py-3 text-[15px] text-muted'>
                                    Profile
                                </Link>

                                <button
                                    onClick={handleLogout}
                                    className='w-full text-left px-1 py-3 text-[15px] text-danger flex items-center gap-2'
                                >
                                    <HiOutlineLogout size={16} />
                                    Sign out
                                </button>
                            </>
                        ) : (
                            <div className='pt-3 space-y-2'>
                                <button
                                    onClick={goToAuth("/signup")}
                                    className='w-full h-11 bg-ink text-on-ink text-sm font-medium rounded-xl'
                                >
                                    Create account
                                </button>
                                <button
                                    onClick={goToAuth("/login")}
                                    className='w-full h-11 border border-line text-sm font-medium rounded-xl'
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
