'use client'

import { useState } from 'react'
import SideMenu from '@/app/SideMenu'
import { authClient } from '@/lib/auth-client'

export default function PageHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { data: session } = authClient.useSession()
  const isPoster = session?.user.role === 'poster'

  return (
    <>
      <SideMenu open={menuOpen} onClose={() => setMenuOpen(false)} isPoster={isPoster} />
      <header className="bg-[#101840] text-white px-6 py-4 flex items-center shadow-md">
        <button
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          className="text-amber-400 hover:opacity-80 focus:outline-none"
        >
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <h1 className="ml-4 text-2xl font-extrabold tracking-wide text-amber-400">
          UCSC Events Calendar
        </h1>
      </header>
    </>
  )
}
