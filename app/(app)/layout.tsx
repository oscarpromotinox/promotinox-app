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
    if (user.user_metadata?.password_cambiado !== true) redirect('/bienvenida')

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    role = profile?.role ?? 'vendedor'
  }

  return (
    <div className="min-h-screen bg-surface overflow-x-hidden">
      {/* Fills the status bar area with navy on iPhone PWA */}
      <div
        className="fixed top-0 inset-x-0 bg-navy pointer-events-none z-30"
        style={{ height: 'env(safe-area-inset-top, 0px)' }}
      />
      <main
        className="max-w-lg mx-auto"
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingBottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))',
        }}
      >
        {children}
      </main>
      <BottomNav role={role} />
    </div>
  )
}
