'use client'

import { useState } from 'react'
import SideMenu from '@/app/SideMenu'
import ProfileButton from '@/app/ProfileButton'
import { authClient } from '@/lib/auth-client'
import { isPostingAdmin } from '@/lib/posting-admins'

type PageHeaderProps = {
  isPoster?: boolean
}

export default function PageHeader({ isPoster: isPosterOverride }: PageHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { data: session } = authClient.useSession()
  const isPoster = isPosterOverride ?? session?.user.role === 'poster'
  const isSignedIn = Boolean(session)
  const isAdmin = isPostingAdmin(session?.user?.email)

  return (
    <>
      <SideMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        isPoster={isPoster}
        isSignedIn={isSignedIn}
        isAdmin={isAdmin}
      />
      <header className="bg-[#101840] text-white px-6 py-4 flex justify-between items-center shadow-md">
        <button
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          className="text-amber-400 hover:opacity-80 focus:outline-none"
        >
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-wide text-amber-400 font-sans">
          UCSC Events Calendar
        </h1>

        <ProfileButton />
      </header>
    </>
  )
}
