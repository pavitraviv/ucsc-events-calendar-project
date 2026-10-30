'use client'

import { useState } from 'react'
import { authClient } from '@/lib/auth-client'

export default function RoleChooser() {
  const { data: session } = authClient.useSession()
  const [saving, setSaving] = useState(false)

  // Only show for signed-in users who haven't picked yet
  if (!session || session.user.role) return null

  const choose = async (role: 'attendee' | 'poster') => {
    setSaving(true)
    const { error } = await authClient.updateUser({ role })
    if (error) {
      console.error('Could not save role:', error)
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <h2 className="text-2xl font-bold text-[#101840]">What brings you here?</h2>
        <p className="mt-1 mb-6 text-sm text-slate-500">
          Pick one to get started. You can only choose once for now.
        </p>
        <div className="flex flex-col gap-3">
          <button
            disabled={saving}
            onClick={() => choose('attendee')}
            className="rounded-xl border-2 border-[#101840] p-4 text-left transition hover:bg-slate-50 disabled:opacity-50"
          >
            <p className="font-bold text-[#101840]">I&apos;m looking for events</p>
            <p className="text-sm text-slate-500">Browse and find things to attend.</p>
          </button>
          <button
            disabled={saving}
            onClick={() => choose('poster')}
            className="rounded-xl bg-[#101840] p-4 text-left transition hover:bg-[#1d296b] disabled:opacity-50"
          >
            <p className="font-bold text-amber-400">I want to post events</p>
            <p className="text-sm text-slate-200">Add events for others to see.</p>
          </button>
        </div>
      </div>
    </div>
  )
}