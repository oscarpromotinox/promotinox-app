import Link from 'next/link'
import Image from 'next/image'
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
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase.from('profiles').select('role, nombre').eq('id', user.id).single()
      userRole = profile?.role ?? 'vendedor'
      userName = profile?.nombre ?? ''

      const { data } = await supabase
        .from('proyectos')
        .select('id, numero_cotizacion, nombre_cliente, autorizo_entrega, vendedor_id, instaladores, fecha_entrega, observaciones, estatus, created_at, profiles!vendedor_id(nombre), fotos(id), firmas(id)')
        .order('created_at', { ascending: false })

      proyectos = (data ?? []).map((p: any) => ({
        id: p.id,
        numero_cotizacion: p.numero_cotizacion,
        nombre_cliente: p.nombre_cliente,
        autorizo_entrega: p.autorizo_entrega,
        vendedor_id: p.vendedor_id,
        vendedor_nombre: p.profiles?.nombre ?? '',
        instaladores: p.instaladores,
        fecha_entrega: p.fecha_entrega,
        observaciones: p.observaciones,
        estatus: p.estatus,
        created_at: p.created_at,
        fotos_count: p.fotos?.length ?? 0,
        firma_capturada: Array.isArray(p.firmas) ? p.firmas.length > 0 : !!p.firmas,
      }))
    }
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
          {/* Logo → perfil */}
          <Link href="/perfil" className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 active:opacity-70 transition-opacity">
            <Image src="/icon-192.webp" alt="Promotinox" width={40} height={40} className="w-full h-full object-cover" />
          </Link>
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
