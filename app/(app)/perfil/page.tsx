import { MOCK_MODE, mockUser } from '@/lib/mock'
import LogoutButton from '@/components/ui/LogoutButton'
import CambiarPasswordForm from '@/components/ui/CambiarPasswordForm'

export default async function PerfilPage() {
  let nombre = mockUser.nombre
  let email = mockUser.email
  let role = mockUser.role

  if (!MOCK_MODE) {
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase.from('profiles').select('nombre, email, role').eq('id', user.id).single()
      email = profile?.email ?? user.email ?? ''
      nombre = profile?.nombre ?? email
      role = profile?.role ?? 'vendedor'
    }
  }

  return (
    <>
      {/* Header */}
      <div className="bg-navy px-4 pt-6 pb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xl font-extrabold">
              {nombre.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <h1 className="text-white text-[18px] font-extrabold tracking-tight">{nombre}</h1>
            <p className="text-white/50 text-[12px] mt-0.5">{email}</p>
            <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1.5
              ${role === 'administrador' ? 'bg-primary/20 text-primary' : 'bg-white/10 text-white/60'}`}>
              {role === 'administrador' ? 'Administrador' : 'Vendedor'}
            </span>
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 pb-6 flex flex-col gap-4">
        {/* App info */}
        <div className="card p-4 flex flex-col gap-3">
          <p className="text-[11px] font-semibold text-fg3 uppercase tracking-wide">Aplicación</p>
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-fg2">Versión</span>
            <span className="text-[13px] font-semibold text-fg">1.0.0</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-fg2">Modo</span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${MOCK_MODE ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
              {MOCK_MODE ? 'Demo' : 'Producción'}
            </span>
          </div>
        </div>

        {/* Cambiar contraseña */}
        {!MOCK_MODE && <CambiarPasswordForm />}

        {/* Logout */}
        <LogoutButton />
      </div>
    </>
  )
}
