import Link from 'next/link'
import { MOCK_MODE, mockUser, mockPrecios, mockListas } from '@/lib/mock'
import ListaPrecios from '@/components/precios/ListaPrecios'
import { LISTAS, esLista, fechaActualizacion, type InfoLista, type Partida } from '@/lib/precios'

export const dynamic = 'force-dynamic'

export default async function PreciosPage({ searchParams }: { searchParams: { lista?: string } }) {
  const lista = esLista(searchParams.lista) ? searchParams.lista : 'materia'

  let role = mockUser.role
  let partidas: Partida[] = []
  let info: InfoLista[] = []
  let error = false

  if (MOCK_MODE) {
    partidas = mockPrecios.filter(p => p.lista === lista)
    info = mockListas
  } else {
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
      role = profile?.role ?? 'vendedor'
    }
    const [pRes, iRes] = await Promise.all([
      supabase
        .from('precios')
        .select('id, lista, categoria, descripcion, medida, unidad, precio, moneda, marca, modelo, notas, orden')
        .eq('lista', lista)
        .order('orden', { ascending: true }),
      supabase.from('listas_precios').select('lista, actualizado_el, archivo, partidas'),
    ])
    error = !!(pRes.error || iRes.error)
    partidas = (pRes.data ?? []).map((p: any) => ({ ...p, precio: Number(p.precio) }))
    info = iRes.data ?? []
  }

  const esAdmin = role === 'administrador'
  const actual = info.find(i => i.lista === lista)

  return (
    <>
      {/* Header */}
      <div className="bg-navy px-4 pt-6 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-white/50 text-[12px] font-medium">Precios de venta Promotinox</p>
            <h1 className="text-white text-[22px] font-extrabold tracking-tight leading-tight">Precios</h1>
          </div>
          {esAdmin && (
            <Link
              href={`/precios/cargar?lista=${lista}`}
              className="h-10 px-3 rounded-full bg-white/10 text-white text-[13px] font-semibold flex items-center gap-1.5 active:opacity-70"
            >
              <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.3 6.7a1 1 0 010-1.4l3-3a1 1 0 011.4 0l3 3a1 1 0 01-1.4 1.4L11 5.4V13a1 1 0 11-2 0V5.4L7.7 6.7a1 1 0 01-1.4 0z" clipRule="evenodd" />
              </svg>
              Cargar precios
            </Link>
          )}
        </div>

        {/* Pestañas */}
        <div className="grid grid-cols-3 gap-1 mt-4 p-1 bg-white/10 rounded-xl">
          {LISTAS.map(l => (
            <Link
              key={l.id}
              href={`/precios?lista=${l.id}`}
              className={`h-9 rounded-lg text-[13px] font-semibold flex items-center justify-center transition-colors
                ${l.id === lista ? 'bg-white text-navy' : 'text-white/70 active:bg-white/10'}`}
            >
              {l.corto}
            </Link>
          ))}
        </div>
      </div>

      {/* Aviso SIN IVA: siempre visible al hacer scroll */}
      <div style={{ top: 'env(safe-area-inset-top, 0px)' }} className="sticky z-20 bg-amber-100 border-b border-amber-300 px-4 py-2 flex items-center justify-between gap-2">
        <span className="text-[13px] font-extrabold text-amber-800 tracking-wide">TODOS LOS PRECIOS SON SIN IVA</span>
        {actual && (
          <span className="text-[11px] font-semibold text-amber-800/80 text-right">
            Actualizado {fechaActualizacion(actual.actualizado_el)}
          </span>
        )}
      </div>

      <div className="px-4 pt-4 pb-6">
        {error ? (
          <div className="card p-6 text-center">
            <p className="text-[14px] font-bold text-fg">No se pudieron cargar los precios</p>
            <p className="text-[13px] text-fg2 mt-1">Revisa tu conexión e intenta de nuevo.</p>
          </div>
        ) : partidas.length === 0 ? (
          <div className="card p-6 text-center">
            <p className="text-[14px] font-bold text-fg">Esta lista aún no tiene precios</p>
            <p className="text-[13px] text-fg2 mt-1">
              {esAdmin ? 'Sube la plantilla de Excel para publicarla.' : 'Muy pronto estará disponible.'}
            </p>
            {esAdmin && (
              <Link href={`/precios/cargar?lista=${lista}`} className="btn-primary mt-4">Cargar precios</Link>
            )}
          </div>
        ) : (
          <ListaPrecios partidas={partidas} />
        )}
      </div>
    </>
  )
}
