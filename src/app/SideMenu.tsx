'use client'

import Link from 'next/link'
import { useEffect } from 'react'

type NavLink = { href: string; label: string; posterOnly?: boolean }

const links: NavLink[] = [
  { href: '/', label: 'Calendar' },
  { href: '/your-events', label:'Your Events'},
  { href: '/past-events', label: 'Past Events' },
  { href: '/request', label: 'Request an Event' },
  { href: '/feedback', label: 'Feedback' },
  { href: '/posterRequests', label: 'Event Requests', posterOnly: true },
]

export default function SideMenu({
  open,
  onClose,
  isPoster = false,
}: {
  open: boolean
  onClose: () => void
  isPoster?: boolean
}) {
  // Close with the Escape key
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const visibleLinks = links.filter((link) => !link.posterOnly || isPoster)

  return (
    <>
      {/* Dimmed backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/40 z-[1000] transition-opacity duration-200 ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Drawer */}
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
