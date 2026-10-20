'use client'

import { useEffect, useRef, useState } from 'react'
import { authClient } from '@/lib/auth-client'

export default function ProfileButton() {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const { data: session } = authClient.useSession()

  // Close the dropdown when clicking outside of it
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="bg-slate-200 text-[#101840] rounded-full w-10 h-10 flex items-center justify-center overflow-hidden hover:bg-white transition"
        aria-label="Profile"
      >
        {session?.user.image ? (
          <img
            src={session.user.image}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
          </svg>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-3 w-72 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 p-5 z-[60]">
          {session ? (
            <>
              <p className="font-bold text-[#101840]">{session.user.name}</p>
              <p className="text-sm text-slate-500 mb-4">{session.user.email}</p>
              <button
                onClick={() => authClient.signOut()}
                className="w-full bg-slate-100 hover:bg-slate-200 text-[#101840] font-bold text-sm rounded-full py-2 transition"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <p className="font-bold text-[#101840] mb-1">Sign in</p>
              <p className="text-sm text-slate-500 mb-4">
                Use your UCSC Google account to sign in.
              </p>
              <button
                onClick={() =>
                  authClient.signIn.social({ provider: 'google', callbackURL: '/' })
                }
                className="w-full bg-[#101840] hover:bg-[#1d296b] text-amber-400 font-bold text-sm rounded-full py-2 transition"
              >
                Sign in with Google
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}