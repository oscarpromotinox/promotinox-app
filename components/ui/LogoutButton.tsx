'use client'

import { useRouter } from 'next/navigation'
import { MOCK_MODE } from '@/lib/mock'

export default function LogoutButton() {
  const router = useRouter()

  async function handleLogout() {
    if (MOCK_MODE) {
      router.push('/login')
      return
    }
    const { createClient } = await import('@/lib/supabase/client')
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl border border-red-200 text-red-500 font-semibold text-[14px] hover:bg-red-50 active:bg-red-100 transition-colors"
    >
      <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 001 1h7a1 1 0 100-2H4V5h6a1 1 0 100-2H3zm11.707 4.293a1 1 0 010 1.414L13.414 10l1.293 1.293a1 1 0 01-1.414 1.414l-2-2a1 1 0 010-1.414l2-2a1 1 0 011.414 0z" clipRule="evenodd" />
        <path fillRule="evenodd" d="M13 10a1 1 0 011-1h3a1 1 0 110 2h-3a1 1 0 01-1-1z" clipRule="evenodd" />
      </svg>
      Cerrar sesión
    </button>
  )
}
