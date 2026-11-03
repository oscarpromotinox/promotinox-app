import { redirect } from 'next/navigation'
import { MOCK_MODE, mockUser } from '@/lib/mock'
import BottomNav from '@/components/nav/BottomNav'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  let role = mockUser.role

  if (!MOCK_MODE) {
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    role = profile?.role ?? 'vendedor'
  }

  return (
    <div className="min-h-screen bg-surface overflow-x-hidden">
      <main className="pb-20 max-w-lg mx-auto">
        {children}
      </main>
      <BottomNav role={role} />
    </div>
  )
}
