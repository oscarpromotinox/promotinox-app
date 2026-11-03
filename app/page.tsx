import { redirect } from 'next/navigation'
import { MOCK_MODE } from '@/lib/mock'

export default async function HomePage() {
  if (MOCK_MODE) {
    redirect('/proyectos')
  }
  // With Supabase: check session and redirect
  const { createClient } = await import('@/lib/supabase/server')
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  redirect(user ? '/proyectos' : '/login')
}
