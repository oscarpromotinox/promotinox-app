import { redirect } from 'next/navigation'
import { MOCK_MODE } from '@/lib/mock'
import CambiarPasswordForm from '@/components/ui/CambiarPasswordForm'

export default async function BienvenidaPage() {
  if (MOCK_MODE) redirect('/proyectos')

  const { createClient } = await import('@/lib/supabase/server')
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  if (user.user_metadata?.password_cambiado === true) redirect('/proyectos')

  return (
    <div className="min-h-screen bg-surface">
      <div
        className="bg-navy px-4 pb-6"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1.5rem)' }}
      >
        <div className="max-w-lg mx-auto">
          <h1 className="text-white text-[19px] font-extrabold tracking-tight">Bienvenido</h1>
          <p className="text-white/60 text-[13px] mt-1">
            Antes de empezar, crea tu propia contraseña. La que te dieron es temporal.
          </p>
        </div>
      </div>
      <div className="max-w-lg mx-auto px-4 pt-4 pb-10">
        <CambiarPasswordForm redirectTo="/proyectos" />
      </div>
    </div>
  )
}
