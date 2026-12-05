import Link from 'next/link'
import Image from 'next/image'
import { MOCK_MODE, mockUser } from '@/lib/mock'

export const dynamic = 'force-dynamic'

function Modulo({ href, titulo, texto, icono }: { href: string; titulo: string; texto: string; icono: React.ReactNode }) {
  return (
    <Link href={href} className="block active:scale-[0.99] transition-transform">
      <div className="card p-5 flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-primary-pale text-primary flex items-center justify-center flex-shrink-0">
          {icono}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[19px] font-extrabold text-fg leading-tight">{titulo}</p>
          <p className="text-[13px] text-fg2 mt-1 leading-snug">{texto}</p>
        </div>
        <svg className="w-5 h-5 text-fg3 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M7.3 14.7a1 1 0 010-1.4L10.6 10 7.3 6.7a1 1 0 011.4-1.4l4 4a1 1 0 010 1.4l-4 4a1 1 0 01-1.4 0z" clipRule="evenodd" />
        </svg>
      </div>
    </Link>
  )
}

export default async function InicioPage() {
  let nombre = mockUser.nombre

  if (!MOCK_MODE) {
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase.from('profiles').select('nombre').eq('id', user.id).single()
      nombre = profile?.nombre ?? user.email ?? ''
    }
  }

  const primerNombre = nombre.split(' ')[0]

  return (
    <>
      <div className="bg-navy px-4 pt-6 pb-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-white/50 text-[12px] font-medium">Bienvenido</p>
            <h1 className="text-white text-[22px] font-extrabold tracking-tight leading-tight">Hola, {primerNombre}</h1>
          </div>
          <div className="w-11 h-11 rounded-full overflow-hidden flex-shrink-0">
            <Image src="/icon-192.webp" alt="Promotinox" width={44} height={44} className="w-full h-full object-cover" />
          </div>
        </div>
        <p className="text-white/60 text-[13px] mt-3">¿Qué necesitas hoy?</p>
      </div>

      <div className="px-4 pt-4 pb-6 flex flex-col gap-3">
        <Modulo
          href="/proyectos"
          titulo="Proyectos"
          texto="Evidencia de proyectos: fotos, firma de entrega y encuesta."
          icono={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-7 h-7">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2" />
            </svg>
          }
        />
        <Modulo
          href="/precios"
          titulo="Precios"
          texto="Material, equipo de restaurante y productos fabricados. Precios SIN IVA."
          icono={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-7 h-7">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" />
              <circle cx="7.5" cy="7.5" r="1.5" fill="currentColor" stroke="none" />
            </svg>
          }
        />
      </div>
    </>
  )
}
