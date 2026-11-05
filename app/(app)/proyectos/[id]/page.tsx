import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MOCK_MODE, mockProyectos, mockUser } from '@/lib/mock'
import type { Proyecto, UserRole } from '@/lib/types'
import StatusBadge from '@/components/ui/StatusBadge'
import CambiarEstatusSheet from '@/components/ui/CambiarEstatusSheet'

function formatDate(d?: string) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] font-semibold text-fg3 uppercase tracking-wide">{label}</span>
      <span className="text-[14px] text-fg">{value}</span>
    </div>
  )
}

const MOCK_PHOTOS = [
  { id: '1', tipo: 'Antes',   color: '#D97706' },
  { id: '2', tipo: 'Durante', color: '#2563EB' },
  { id: '3', tipo: 'Entrega', color: '#059669' },
]

export default async function ProyectoDetailPage({ params }: { params: { id: string } }) {
  let proyecto: Proyecto | null = null
  let role: UserRole = mockUser.role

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
        .select('*, profiles!vendedor_id(nombre), fotos(id), firmas(id)')
        .eq('id', params.id)
        .single()

      if (data) {
        proyecto = {
          ...data,
          vendedor_nombre: (data as any).profiles?.nombre ?? '',
          fotos_count: (data as any).fotos?.length ?? 0,
          firma_capturada: ((data as any).firmas?.length ?? 0) > 0,
        }
      }
    }
  }

  if (!proyecto) notFound()

  const p = proyecto
  const hasFotos = (p.fotos_count ?? 0) > 0
  const hasFirma = p.firma_capturada ?? false
  const firmaLocked = hasFirma && role === 'vendedor'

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
          <InfoRow label="Autorizo entrega" value={p.autorizo_entrega} />
          <InfoRow label="Vendedor" value={p.vendedor_nombre} />
          {p.instaladores && <InfoRow label="Instaladores" value={p.instaladores} />}
          {p.fecha_entrega && <InfoRow label="Fecha de entrega" value={formatDate(p.fecha_entrega)} />}
          {p.observaciones && <InfoRow label="Observaciones" value={p.observaciones} />}
        </div>

        {/* Cambiar estatus */}
        <CambiarEstatusSheet proyectoId={p.id} estatusActual={p.estatus} />

        {/* Evidence */}
        <div className="flex flex-col gap-3">
          <p className="section-title !mt-0">Evidencia</p>

          {/* Photos */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-fg2" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
                <span className="text-[13px] font-bold text-fg">Fotos</span>
              </div>
              <span className={`text-[11px] font-semibold ${hasFotos ? 'text-st-ent' : 'text-fg3'}`}>
                {p.fotos_count ?? 0} registradas
              </span>
            </div>

            {hasFotos && (
              <div className="grid grid-cols-3 gap-2 mb-3">
                {MOCK_PHOTOS.map(photo => (
                  <div key={photo.id} className="aspect-square rounded-lg overflow-hidden relative"
                    style={{ backgroundColor: photo.color + '22' }}>
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                      <div className="w-4 h-4 rounded-sm" style={{ backgroundColor: photo.color }} />
                      <span className="text-[9px] font-bold" style={{ color: photo.color }}>{photo.tipo}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Link href={`/proyectos/${p.id}/fotos`} className="btn-secondary block text-center text-sm">
              {hasFotos ? 'Agregar más fotos' : 'Subir fotos'}
            </Link>
          </div>

          {/* Signature */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-fg2" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                </svg>
                <span className="text-[13px] font-bold text-fg">Firma del cliente</span>
              </div>
              {hasFirma ? (
                <span className="flex items-center gap-1 text-[11px] font-semibold text-st-ent">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Capturada
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-amber-500">Pendiente</span>
              )}
            </div>

            {firmaLocked ? (
              /* Vendedor: firma bloqueada */
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-start gap-2">
                <svg className="w-4 h-4 text-st-ent mt-0.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                </svg>
                <p className="text-[12px] text-emerald-700 font-medium">
                  Firma de <strong>{p.autorizo_entrega}</strong> guardada. No se puede modificar.
                </p>
              </div>
            ) : (
              /* Admin o sin firma: puede capturar/reemplazar */
              <>
                {hasFirma && (
                  <div className="bg-surface rounded-lg p-3 text-center mb-3">
                    <p className="text-xs text-fg2">Firma de <strong>{p.autorizo_entrega}</strong> capturada.</p>
                    {role === 'administrador' && (
                      <p className="text-[11px] text-fg3 mt-0.5">Solo tú (admin) puedes reemplazarla.</p>
                    )}
                  </div>
                )}
                <Link
                  href={`/proyectos/${p.id}/firma`}
                  className={hasFirma ? 'btn-secondary block text-center text-sm' : 'btn-primary block text-center text-sm'}
                >
                  {hasFirma ? 'Reemplazar firma' : 'Capturar firma'}
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Completion badge */}
        {hasFotos && hasFirma && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
            <svg className="w-5 h-5 text-st-ent mt-0.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="text-[13px] font-bold text-emerald-700">Evidencia completa</p>
              <p className="text-[12px] text-emerald-600 mt-0.5">Este proyecto tiene fotos y firma capturadas.</p>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
