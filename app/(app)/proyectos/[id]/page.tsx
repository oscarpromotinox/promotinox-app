import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MOCK_MODE, mockProyectos, mockUser } from '@/lib/mock'
import type { Proyecto, UserRole } from '@/lib/types'
import StatusBadge from '@/components/ui/StatusBadge'
import CambiarEstatusSheet from '@/components/ui/CambiarEstatusSheet'
import { PREGUNTAS } from '@/lib/encuesta'

function formatDate(d?: string | null) {
  if (!d) return null
  return new Date(d + 'T12:00:00').toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] font-semibold text-fg3 uppercase tracking-wide">{label}</span>
      <span className="text-[14px] text-fg break-words">{value}</span>
    </div>
  )
}

const TIPO_COLOR: Record<string, string> = { Antes: '#D97706', Durante: '#2563EB', Entrega: '#059669' }

interface FotoVista { id: string; tipo: string; url: string | null }

export default async function ProyectoDetailPage({ params }: { params: { id: string } }) {
  let proyecto: Proyecto | null = null
  let role: UserRole = mockUser.role
  let fotos: FotoVista[] = []
  let firmaUrl: string | null = null
  let encuesta: Record<string, any> | null = null

  if (MOCK_MODE) {
    proyecto = mockProyectos.find(p => p.id === params.id) ?? null
  } else {
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
      role = profile?.role ?? 'vendedor'

      const { data } = await supabase
        .from('proyectos')
        .select('*, profiles!vendedor_id(nombre), fotos(id, tipo, storage_path, created_at), firmas(storage_path, firmante)')
        .eq('id', params.id)
        .single()

      if (data) {
        const d = data as any
        const rawFotos: any[] = (d.fotos ?? []).sort((a: any, b: any) => a.created_at.localeCompare(b.created_at))
        const firma = Array.isArray(d.firmas) ? d.firmas[0] : d.firmas

        if (rawFotos.length) {
          const { data: signed } = await supabase.storage
            .from('fotos')
            .createSignedUrls(rawFotos.map(f => f.storage_path), 3600)
          fotos = rawFotos.map((f, i) => ({ id: f.id, tipo: f.tipo, url: signed?.[i]?.signedUrl ?? null }))
        }
        if (role === 'administrador') {
          const { data: e } = await supabase.from('encuestas').select('*').eq('proyecto_id', params.id).maybeSingle()
          encuesta = e
        }
        if (firma?.storage_path) {
          const { data: s } = await supabase.storage.from('firmas').createSignedUrl(firma.storage_path, 3600)
          firmaUrl = s?.signedUrl ?? null
        }

        proyecto = {
          ...d,
          vendedor_nombre: d.profiles?.nombre ?? '',
          fotos_count: rawFotos.length,
          firma_capturada: !!firma,
        }
      }
    }
  }

  if (!proyecto) notFound()

  const p = proyecto
  const entregado = p.estatus === 'Entregado'
  const bloqueado = entregado && role === 'vendedor'
  const fotosCount = p.fotos_count ?? 0

  return (
    <>
      {/* Header */}
      <div className="bg-navy px-4 pt-5 pb-5">
        <Link href="/proyectos" className="flex items-center gap-1.5 text-white/70 hover:text-white transition-colors py-1 mb-2">
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
          <span className="text-sm font-medium">Proyectos</span>
        </Link>

        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <span className="text-primary text-[12px] font-bold tracking-wide font-mono">{p.numero_cotizacion}</span>
            <h1 className="text-white text-[18px] font-extrabold tracking-tight mt-0.5 leading-tight">{p.nombre_cliente}</h1>
          </div>
          <StatusBadge estatus={p.estatus} />
        </div>
      </div>

      <div className="px-4 pt-4 pb-6 flex flex-col gap-5">
        {/* Info card */}
        <div className="card p-4 flex flex-col gap-3">
          <InfoRow label="Fecha de apertura" value={formatDate(p.fecha_apertura)} />
          <InfoRow label="Vendedor" value={p.vendedor_nombre} />
          {role === 'administrador' && <InfoRow label="Sucursal" value={p.sucursal} />}
          <InfoRow label="Instaladores" value={p.instaladores} />
          <InfoRow label="Observaciones" value={p.observaciones} />
        </div>

        {/* Estatus */}
        {bloqueado ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-start gap-2">
            <svg className="w-4 h-4 text-st-ent mt-0.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
            </svg>
            <p className="text-[12px] text-emerald-700 font-medium">
              Proyecto entregado. El estatus y los datos de entrega ya no se pueden modificar.
            </p>
          </div>
        ) : (
          <CambiarEstatusSheet proyectoId={p.id} estatusActual={p.estatus} />
        )}

        {/* Fotos */}
        <div className="flex flex-col gap-3">
          <p className="section-title !mt-0 !px-0">Evidencia</p>

          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[13px] font-bold text-fg">Fotos</span>
              <span className={`text-[11px] font-semibold ${fotosCount ? 'text-st-ent' : 'text-fg3'}`}>
                {fotosCount} {fotosCount === 1 ? 'registrada' : 'registradas'}
              </span>
            </div>

            {fotos.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mb-3">
                {fotos.map(f => (
                  <a key={f.id} href={f.url ?? '#'} target="_blank" rel="noopener noreferrer"
                    className="aspect-square rounded-lg overflow-hidden relative bg-gray-100 block">
                    {f.url && <img src={f.url} alt={f.tipo} className="w-full h-full object-cover" />}
                    <span className="absolute bottom-1 left-1 text-[9px] font-bold text-white px-1.5 py-0.5 rounded"
                      style={{ backgroundColor: TIPO_COLOR[f.tipo] ?? '#64748B' }}>
                      {f.tipo}
                    </span>
                  </a>
                ))}
              </div>
            )}

            <Link href={`/proyectos/${p.id}/fotos`} className="btn-secondary block text-center text-sm">
              {fotosCount ? 'Agregar más fotos' : 'Subir fotos'}
            </Link>
          </div>

          {/* Entrega */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[13px] font-bold text-fg">Entrega</span>
              {entregado ? (
                <span className="text-[11px] font-semibold text-st-ent">Firmada</span>
              ) : (
                <span className="text-[11px] font-semibold text-fg3">Pendiente</span>
              )}
            </div>

            {entregado ? (
              <div className="flex flex-col gap-3">
                <InfoRow label="Recibió" value={p.autorizo_entrega} />
                <InfoRow label="Correo" value={p.email_cliente} />
                <InfoRow label="Fecha de entrega" value={formatDate(p.fecha_entrega)} />
                {firmaUrl && (
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold text-fg3 uppercase tracking-wide">Firma</span>
                    <div className="border border-c-border rounded-lg bg-white p-2">
                      <img src={firmaUrl} alt="Firma de quien recibe" className="w-full h-28 object-contain" />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[12px] text-fg2">
                Al cambiar el estatus a Entregado se piden el nombre y correo de quien recibe, la encuesta y su firma.
              </p>
            )}
          </div>

          {/* Encuesta */}
          {entregado && (
            <div className="card p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[13px] font-bold text-fg">Encuesta del cliente</span>
                <span className="text-[11px] font-semibold text-st-ent">Contestada</span>
              </div>
              {role !== 'administrador' ? (
                <p className="text-[12px] text-fg2">Las respuestas solo las ve la dirección.</p>
              ) : encuesta ? (
                <div className="flex flex-col gap-2">
                  {PREGUNTAS.map((q, i) => (
                    <div key={q.id} className="flex justify-between gap-3 text-[13px]">
                      <span className="text-fg2">{i + 1}. {q.texto}</span>
                      <strong className="text-fg flex-shrink-0">{encuesta![q.id]}</strong>
                    </div>
                  ))}
                  <div className="flex justify-between gap-3 text-[13px]">
                    <span className="text-fg2">{PREGUNTAS.length + 1}. Recomendación</span>
                    <strong className="text-fg flex-shrink-0">{encuesta.recomendacion}/10</strong>
                  </div>
                  {encuesta.comentarios && (
                    <p className="text-[13px] text-fg2">Comentarios: <span className="text-fg">{encuesta.comentarios}</span></p>
                  )}
                  {encuesta.inicio && (
                    <p className="text-[11px] text-fg3 mt-1">
                      Contestada en {Math.max(1, Math.round((new Date(encuesta.created_at).getTime() - new Date(encuesta.inicio).getTime()) / 60000))} min
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[12px] text-fg3">Este proyecto se entregó antes de que existiera la encuesta.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
