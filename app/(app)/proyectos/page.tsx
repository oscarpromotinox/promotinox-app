import Link from 'next/link'
import { MOCK_MODE, mockProyectos, mockUser } from '@/lib/mock'
import type { Proyecto } from '@/lib/types'
import StatusBadge from '@/components/ui/StatusBadge'

function formatDate(d?: string) {
  if (!d) return null
  return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
}

function EvidenceChips({ fotos, firma }: { fotos: number; firma: boolean }) {
  return (
    <div className="flex items-center gap-2 mt-1.5">
      <span className={`flex items-center gap-1 text-[11px] font-semibold ${fotos === 0 ? 'text-fg3' : 'text-fg2'}`}>
        <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
        </svg>
        {fotos} {fotos === 1 ? 'foto' : 'fotos'}
      </span>
      <span className={`flex items-center gap-1 text-[11px] font-semibold ${firma ? 'text-st-ent' : 'text-fg3'}`}>
        <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
          <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
        </svg>
        {firma ? 'Firmado' : 'Sin firma'}
      </span>
    </div>
  )
}

function ProjectCard({ p }: { p: Proyecto }) {
  const date = formatDate(p.fecha_entrega)
  return (
    <Link href={`/proyectos/${p.id}`} className="block active:scale-[0.99] transition-transform">
      <div className="card mx-4 mb-3">
        <div className="px-4 py-3.5">
          {/* Row 1: cotización + status */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-bold text-primary tracking-wide font-mono">
              {p.numero_cotizacion}
            </span>
            <StatusBadge estatus={p.estatus} size="sm" />
          </div>

          {/* Row 2: client name */}
          <p className="text-[16px] font-bold text-fg mt-1 leading-tight">{p.nombre_cliente}</p>

          {/* Row 3: vendor + date */}
          <div className="flex items-center justify-between mt-1">
            <span className="text-[12px] text-fg2">{p.vendedor_nombre}</span>
            {date && <span className="text-[11px] text-fg3">{date}</span>}
          </div>

          {/* Row 4: evidence chips */}
          <EvidenceChips fotos={p.fotos_count ?? 0} firma={p.firma_capturada ?? false} />
        </div>

        {/* Tap indicator */}
        <div className="h-0.5 bg-gradient-to-r from-transparent via-c-border to-transparent" />
        <div className="flex items-center justify-end px-4 py-2">
          <span className="text-[11px] text-fg3 flex items-center gap-1">
            Ver detalle
            <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  )
}

export default async function ProyectosPage() {
  let proyectos: Proyecto[] = []
  let userName = mockUser.nombre
  let userRole = mockUser.role

  if (MOCK_MODE) {
    proyectos = mockProyectos
  } else {
    // TODO: fetch from Supabase
    // const { createClient } = await import('@/lib/supabase/server')
    // const supabase = createClient()
    // const { data: { user } } = await supabase.auth.getUser()
    // ...
    proyectos = mockProyectos
  }

  const total = proyectos.length
  const pendFirma = proyectos.filter(p => !p.firma_capturada).length

  return (
    <>
      {/* Header */}
      <div className="bg-navy px-4 pt-6 pb-5">
        <div className="flex items-center justify-between mb-1">
          <div>
            <p className="text-white/50 text-[12px] font-medium">Bienvenido</p>
            <h1 className="text-white text-[19px] font-extrabold tracking-tight leading-tight">
              {userRole === 'administrador' ? 'Todos los proyectos' : 'Mis proyectos'}
            </h1>
          </div>
          {/* Gear logo small */}
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="#00AEEF" className="w-5 h-5">
              <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94L14.4 2.81A.49.49 0 0013.92 2.4H9.84a.49.49 0 00-.47.41L9.01 5.35A9 9 0 007.39 6.29L5 5.33c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.22-.07.47.12.61l2.03 1.58C4.84 11.36 4.8 11.69 4.8 12s.02.64.07.94L2.84 14.52c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>
            </svg>
          </div>
        </div>

        {/* Summary chips */}
        <div className="flex gap-2 mt-3">
          <div className="flex-1 bg-white/10 rounded-lg px-3 py-2 text-center">
            <div className="text-white text-[22px] font-extrabold leading-none">{total}</div>
            <div className="text-white/50 text-[10px] font-semibold mt-0.5">proyectos</div>
          </div>
          <div className="flex-1 bg-white/10 rounded-lg px-3 py-2 text-center">
            <div className="text-amber-300 text-[22px] font-extrabold leading-none">{pendFirma}</div>
            <div className="text-white/50 text-[10px] font-semibold mt-0.5">sin firma</div>
          </div>
          <div className="flex-1 bg-white/10 rounded-lg px-3 py-2 text-center">
            <div className="text-emerald-300 text-[22px] font-extrabold leading-none">
              {proyectos.filter(p => p.firma_capturada).length}
            </div>
            <div className="text-white/50 text-[10px] font-semibold mt-0.5">firmados</div>
          </div>
        </div>
      </div>

      {/* List */}
      <div className="pt-4">
        <p className="section-title">Proyectos ({total})</p>
        {proyectos.map(p => <ProjectCard key={p.id} p={p} />)}
        {proyectos.length === 0 && (
          <div className="text-center py-16 text-fg3">
            <svg className="w-12 h-12 mx-auto mb-3 opacity-30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <p className="font-semibold">Sin proyectos todavía</p>
            <p className="text-sm mt-1">Crea el primero con el botón +</p>
          </div>
        )}
      </div>
    </>
  )
}
