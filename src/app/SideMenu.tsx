'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { authClient } from '@/lib/auth-client'
import { isPostingAdmin } from '@/lib/posting-admins'

type NavLink = {
  href: string
  label: string
  posterOnly?: boolean
  authOnly?: boolean
  viewerOnly?: boolean
  adminOnly?: boolean
}

const links: NavLink[] = [
  { href: '/', label: 'Calendar' },
  { href: '/your-events', label: 'Your Events' },
  { href: '/past-events', label: 'Past Events' },
  { href: '/request', label: 'Request an Event' },
  { href: '/request-posting', label: 'Request Posting Access', viewerOnly: true },
  { href: '/feedback', label: 'Feedback' },
  { href: '/posterRequests', label: 'Event Requests', posterOnly: true },
  { href: '/post-req-review', label: 'Review Post Requests', adminOnly: true },
]

export default function SideMenu({
  open,
  onClose,
  isPoster: isPosterOverride,
  isSignedIn: isSignedInOverride,
  isAdmin: isAdminOverride,
}: {
  open: boolean
  onClose: () => void
  isPoster?: boolean
  isSignedIn?: boolean
  isAdmin?: boolean
}) {
  const { data: session } = authClient.useSession()
  const isPoster = isPosterOverride ?? session?.user.role === 'poster'
  const isSignedIn = isSignedInOverride ?? Boolean(session)
  const isAdmin = isAdminOverride ?? isPostingAdmin(session?.user?.email)
  const isViewer = isSignedIn && !isPoster && !isAdmin

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const visibleLinks = links.filter((link) => {
    if (link.viewerOnly) return isViewer
    if (link.authOnly) return isSignedIn
    if (link.posterOnly) return isPoster || isAdmin
    if (link.adminOnly) return isAdmin
    return true
  })

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/40 z-[1000] transition-opacity duration-200 ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      <nav
        aria-label="Main menu"
        aria-hidden={!open}
        className={`fixed top-0 left-0 h-full w-72 bg-[#101840] text-white z-[1100] shadow-2xl transition-[transform,visibility] duration-200 ${
          open ? 'translate-x-0 visible' : '-translate-x-full invisible'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-indigo-900">
          <span className="text-lg font-extrabold text-amber-400">Menu</span>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="text-slate-300 hover:text-white text-xl"
          >
            ✕
          </button>
        </div>

        <ul className="p-4 flex flex-col gap-1">
          {visibleLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={onClose}
                className="block px-4 py-3 rounded-lg text-sm font-semibold hover:bg-[#1d296b] hover:text-amber-400 transition"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}
