import Link from 'next/link'
import Image from 'next/image'
import { MOCK_MODE, mockProyectos, mockUser } from '@/lib/mock'
import { MESES, type Proyecto } from '@/lib/types'
import StatusBadge from '@/components/ui/StatusBadge'
import FiltrosProyectos from '@/components/ui/FiltrosProyectos'

function formatDate(d?: string) {
  if (!d) return null
  return new Date(d + 'T12:00:00').toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })
}

function hoyTijuana() {
  const [a, m] = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Tijuana' }).split('-')
  return { anio: Number(a), mes: Number(m) }
}

function ProjectCard({ p, mostrarVendedor }: { p: Proyecto; mostrarVendedor: boolean }) {
  const fotos = p.fotos_count ?? 0
  return (
    <Link href={`/proyectos/${p.id}`} className="block active:scale-[0.99] transition-transform">
      <div className="card px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-bold text-primary tracking-wide font-mono truncate">
            {p.numero_cotizacion}
          </span>
          <StatusBadge estatus={p.estatus} size="sm" />
        </div>
        <p className="text-[15px] font-bold text-fg mt-1 leading-tight">{p.nombre_cliente}</p>
        <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px] font-semibold text-fg3">
          <span className="truncate">
            {mostrarVendedor && p.vendedor_nombre ? `${p.vendedor_nombre} · ` : ''}
            {fotos} {fotos === 1 ? 'foto' : 'fotos'}
            {p.firma_capturada && <span className="text-st-ent"> · Firmado</span>}
          </span>
          {p.fecha_apertura && <span className="flex-shrink-0">{formatDate(p.fecha_apertura)}</span>}
        </div>
      </div>
    </Link>
  )
}

export default async function ProyectosPage({
  searchParams,
}: {
  searchParams: { sucursal?: string; anio?: string; mes?: string }
}) {
  const hoy = hoyTijuana()
  const anio = Number(searchParams.anio) || hoy.anio
  const mes = searchParams.mes === 'todos' ? 'todos' : String(Number(searchParams.mes) || hoy.mes)
  const sucursal = searchParams.sucursal ?? 'todas'

  let proyectos: Proyecto[] = []
  let userRole = mockUser.role
  let anios: number[] = [hoy.anio]

  const desde = mes === 'todos' ? `${anio}-01-01` : `${anio}-${mes.padStart(2, '0')}-01`
  const hasta = mes === 'todos'
    ? `${anio + 1}-01-01`
    : Number(mes) === 12 ? `${anio + 1}-01-01` : `${anio}-${String(Number(mes) + 1).padStart(2, '0')}-01`

  if (MOCK_MODE) {
    proyectos = mockProyectos
  } else {
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
      userRole = profile?.role ?? 'vendedor'

      // Años disponibles: del proyecto más antiguo al año actual
      const { data: primero } = await supabase
        .from('proyectos').select('fecha_apertura').order('fecha_apertura', { ascending: true }).limit(1).maybeSingle()
      const anioMin = primero?.fecha_apertura ? Number(primero.fecha_apertura.slice(0, 4)) : hoy.anio
      anios = []
      for (let a = hoy.anio; a >= Math.min(anioMin, anio); a--) anios.push(a)

      let q = supabase
        .from('proyectos')
        .select('id, numero_cotizacion, nombre_cliente, vendedor_id, fecha_apertura, estatus, sucursal, created_at, profiles!vendedor_id(nombre), fotos(id), firmas(id)')
        .gte('fecha_apertura', desde)
        .lt('fecha_apertura', hasta)
        .order('fecha_apertura', { ascending: false })
      if (userRole === 'administrador' && sucursal !== 'todas') q = q.eq('sucursal', sucursal)

      const { data } = await q
      proyectos = (data ?? []).map((p: any) => ({
        ...p,
        vendedor_nombre: p.profiles?.nombre ?? '',
        fotos_count: p.fotos?.length ?? 0,
        firma_capturada: Array.isArray(p.firmas) ? p.firmas.length > 0 : !!p.firmas,
      }))
    }
  }

  const esAdmin = userRole === 'administrador'
  const total = proyectos.length
  const entregados = proyectos.filter(p => p.estatus === 'Entregado').length

  // Admin: agrupar por vendedor
  const grupos = new Map<string, Proyecto[]>()
  if (esAdmin) {
    for (const p of proyectos) {
      const k = p.vendedor_nombre || 'Sin vendedor'
      grupos.set(k, [...(grupos.get(k) ?? []), p])
    }
  }
  const gruposOrdenados = Array.from(grupos.entries()).sort((a, b) => a[0].localeCompare(b[0], 'es'))

  const periodo = mes === 'todos' ? `${anio}` : `${MESES[Number(mes) - 1]} ${anio}`

  return (
    <>
      {/* Header */}
      <div className="bg-navy px-4 pt-6 pb-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white/50 text-[12px] font-medium">Bienvenido</p>
            <h1 className="text-white text-[19px] font-extrabold tracking-tight leading-tight">
              {esAdmin ? 'Todos los proyectos' : 'Mis proyectos'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {esAdmin && (
              <Link href="/reportes" className="h-10 px-3 rounded-full bg-white/10 text-white text-[13px] font-semibold flex items-center gap-1.5 active:opacity-70">
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                </svg>
                Reportes
              </Link>
            )}
            <Link href="/perfil" className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 active:opacity-70 transition-opacity">
              <Image src="/icon-192.webp" alt="Promotinox" width={40} height={40} className="w-full h-full object-cover" />
            </Link>
          </div>
        </div>

        <FiltrosProyectos
          esAdmin={esAdmin}
          sucursal={sucursal}
          anio={String(anio)}
          mes={mes}
          anios={anios}
        />

        <div className="flex gap-2 mt-3">
          <div className="flex-1 bg-white/10 rounded-lg px-3 py-2 text-center">
            <div className="text-white text-[22px] font-extrabold leading-none">{total}</div>
            <div className="text-white/50 text-[10px] font-semibold mt-0.5">proyectos</div>
          </div>
          <div className="flex-1 bg-white/10 rounded-lg px-3 py-2 text-center">
            <div className="text-amber-300 text-[22px] font-extrabold leading-none">{total - entregados}</div>
            <div className="text-white/50 text-[10px] font-semibold mt-0.5">en proceso</div>
          </div>
          <div className="flex-1 bg-white/10 rounded-lg px-3 py-2 text-center">
            <div className="text-emerald-300 text-[22px] font-extrabold leading-none">{entregados}</div>
            <div className="text-white/50 text-[10px] font-semibold mt-0.5">entregados</div>
          </div>
        </div>
      </div>

      {/* Lista */}
      <div className="px-4 pt-4 flex flex-col gap-3">
        {total === 0 && (
          <div className="text-center py-16 text-fg3">
            <p className="font-semibold">Sin proyectos en {periodo}</p>
            <p className="text-sm mt-1">Cambia el filtro o crea uno con el botón +</p>
          </div>
        )}

        {esAdmin
          ? gruposOrdenados.map(([vendedor, lista]) => (
              <details key={vendedor} open={gruposOrdenados.length === 1} className="group">
                <summary className="flex items-center justify-between list-none [&::-webkit-details-marker]:hidden cursor-pointer py-2 select-none">
                  <span className="flex items-center gap-2 text-[14px] font-bold text-fg">
                    <svg className="w-4 h-4 text-fg3 transition-transform group-open:rotate-90" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                    </svg>
                    {vendedor}
                  </span>
                  <span className="text-[12px] font-semibold text-fg3">
                    {lista.length} · {lista.filter(p => p.estatus === 'Entregado').length} entregados
                  </span>
                </summary>
                <div className="flex flex-col gap-2 pb-2">
                  {lista.map(p => <ProjectCard key={p.id} p={p} mostrarVendedor={false} />)}
                </div>
              </details>
            ))
          : proyectos.map(p => <ProjectCard key={p.id} p={p} mostrarVendedor={false} />)}
      </div>
    </>
  )
}
