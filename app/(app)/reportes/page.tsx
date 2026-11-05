import Link from 'next/link'
import { redirect } from 'next/navigation'
import { MOCK_MODE } from '@/lib/mock'
import FiltrosProyectos from '@/components/ui/FiltrosProyectos'
import { cargarProyectos, calcularReporte, leerFiltros, nombrePeriodo } from '@/lib/reportes'

export const dynamic = 'force-dynamic'

const fmt1 =(n: number | null) => (n === null ? '—' : n.toFixed(1))

function Kpi({ valor, etiqueta, nota, tono = 'text-fg' }: { valor: string | number; etiqueta: string; nota?: string; tono?: string }) {
  return (
    <div className="card p-4">
      <div className={`text-[26px] font-extrabold leading-none ${tono}`}>{valor}</div>
      <div className="text-[12px] font-semibold text-fg2 mt-1.5">{etiqueta}</div>
      {nota && <div className="text-[11px] text-fg3 mt-0.5">{nota}</div>}
    </div>
  )
}

function Seccion({ titulo, nota, children }: { titulo: string; nota?: string; children: React.ReactNode }) {
  return (
    <section className="card p-4 min-w-0">
      <h2 className="text-[15px] font-extrabold text-fg">{titulo}</h2>
      {nota && <p className="text-[12px] text-fg3 mt-0.5">{nota}</p>}
      <div className="mt-3">{children}</div>
    </section>
  )
}

function Calif({ v }: { v: number | null }) {
  if (v === null) return <span className="text-fg3">—</span>
  const color = v >= 3.5 ? 'text-st-ent' : v >= 2.5 ? 'text-amber-600' : 'text-red-600'
  return <span className={`font-bold ${color}`}>{v.toFixed(1)}</span>
}

export default async function ReportesPage({
  searchParams,
}: {
  searchParams: { sucursal?: string; anio?: string; mes?: string }
}) {
  if (MOCK_MODE) redirect('/proyectos')

  const { createClient } = await import('@/lib/supabase/server')
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'administrador') redirect('/proyectos')

  const f = leerFiltros(searchParams)
  const todos = await cargarProyectos(supabase, f)
  const r = calcularReporte(todos, f)

  const anioMin = todos.reduce((m, p) => Math.min(m, Number(p.fecha_apertura.slice(0, 4))), f.anio)
  const anioActual = Number(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Tijuana' }).slice(0, 4))
  const anios: number[] = []
  for (let a = anioActual; a >= anioMin; a--) anios.push(a)

  const qs = new URLSearchParams({ sucursal: f.sucursal, anio: String(f.anio), mes: f.mes }).toString()
  const periodo = nombrePeriodo(f)
  const sucursalTxt = f.sucursal === 'todas' ? 'Todas las sucursales' : f.sucursal

  return (
    <>
      {/* Header */}
      <div className="bg-navy px-4 pt-6 pb-5 md:rounded-b-2xl">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <p className="text-white/50 text-[12px] font-medium">{sucursalTxt} · {periodo}</p>
            <h1 className="text-white text-[22px] font-extrabold tracking-tight leading-tight">Reportes</h1>
          </div>
          <a
            href={`/api/reportes/excel?${qs}`}
            className="h-10 px-4 rounded-xl bg-primary text-white text-[14px] font-semibold flex items-center gap-2 active:bg-primary-d"
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
            Descargar Excel
          </a>
        </div>
        <FiltrosProyectos esAdmin sucursal={f.sucursal} anio={String(f.anio)} mes={f.mes} anios={anios} base="/reportes" />
      </div>

      <div className="px-4 pt-4 pb-6 flex flex-col gap-4">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Kpi valor={r.abiertos.length} etiqueta="Proyectos abiertos" nota={`Con apertura en ${periodo.toLowerCase()}`} />
          <Kpi valor={r.entregados.length} etiqueta="Proyectos entregados" nota={`Entregados en ${periodo.toLowerCase()}`} tono="text-st-ent" />
          <Kpi valor={r.enProceso.length} etiqueta="En proceso hoy" nota={`${r.atrasados.length} con más de 30 días`} tono="text-amber-600" />
          <Kpi valor={r.diasEntrega === null ? '—' : Math.round(r.diasEntrega)} etiqueta="Días promedio a entrega" nota="De apertura a entrega" />
          <Kpi valor={r.encuestas} etiqueta="Encuestas contestadas" />
          <Kpi valor={fmt1(r.recoProm)} etiqueta="Recomendación promedio" nota="Escala 0 a 10" tono="text-primary" />
          <Kpi
            valor={r.nps === null ? '—' : r.nps}
            etiqueta="NPS"
            nota="% que recomienda (9–10) menos % que no (0–6)"
            tono={r.nps === null ? 'text-fg' : r.nps >= 50 ? 'text-st-ent' : r.nps >= 0 ? 'text-amber-600' : 'text-red-600'}
          />
          <Kpi
            valor={r.entregados.length ? Math.round((r.encuestas / r.entregados.length) * 100) + '%' : '—'}
            etiqueta="Entregas con encuesta"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4 items-start">
          {/* Encuesta */}
          <Seccion titulo="Encuesta de satisfacción" nota={`${r.encuestas} respuestas · calificación de 1 (Mala) a 4 (Excelente)`}>
            {r.encuestas === 0 ? (
              <p className="text-[13px] text-fg3">Sin encuestas en este periodo.</p>
            ) : (
              <div className="flex flex-col gap-4">
                {r.preguntas.map((q, i) => (
                  <div key={q.id}>
                    <div className="flex justify-between gap-3 text-[13px]">
                      <span className="text-fg font-semibold">{i + 1}. {q.texto}</span>
                      {q.promedio !== null && <Calif v={q.promedio} />}
                    </div>
                    <div className="flex flex-col gap-1 mt-1.5">
                      {q.conteo.map(c => (
                        <div key={c.opcion} className="flex items-center gap-2 text-[12px]">
                          <span className="w-28 flex-shrink-0 text-fg2 truncate">{c.opcion}</span>
                          <div className="flex-1 h-2.5 bg-surface rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full" style={{ width: `${q.total ? (c.n / q.total) * 100 : 0}%` }} />
                          </div>
                          <span className="w-8 text-right text-fg2 font-semibold">{c.n}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Seccion>

          <div className="flex flex-col gap-4 min-w-0">
            {/* Vendedores */}
            <Seccion titulo="Vendedores" nota="Atención: calificación del cliente (1 a 4) · Recom.: 0 a 10">
              {r.vendedores.length === 0 ? (
                <p className="text-[13px] text-fg3">Sin actividad en este periodo.</p>
              ) : (
                <div className="overflow-x-auto -mx-4 px-4">
                  <table className="w-full text-[13px] min-w-[420px]">
                    <thead>
                      <tr className="text-left text-[11px] uppercase tracking-wide text-fg3">
                        <th className="py-1.5 font-semibold">Vendedor</th>
                        <th className="py-1.5 font-semibold text-right">Abiertos</th>
                        <th className="py-1.5 font-semibold text-right">Entregados</th>
                        <th className="py-1.5 font-semibold text-right">Atención</th>
                        <th className="py-1.5 font-semibold text-right">Recom.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.vendedores.map(v => (
                        <tr key={v.vendedor} className="border-t border-c-border">
                          <td className="py-2 font-semibold text-fg">
                            {v.vendedor}
                            {f.sucursal === 'todas' && v.sucursal && <span className="text-fg3 font-normal"> · {v.sucursal}</span>}
                          </td>
                          <td className="py-2 text-right">{v.abiertos}</td>
                          <td className="py-2 text-right">{v.entregados}</td>
                          <td className="py-2 text-right"><Calif v={v.atencionProm} /></td>
                          <td className="py-2 text-right">{fmt1(v.recoProm)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Seccion>

            {/* Instaladores */}
            <Seccion titulo="Instaladores" nota="Según proyectos entregados en el periodo · calificación 1 a 4">
              {r.instaladores.length === 0 ? (
                <p className="text-[13px] text-fg3">Sin instaladores registrados en entregas de este periodo.</p>
              ) : (
                <div className="overflow-x-auto -mx-4 px-4">
                  <table className="w-full text-[13px] min-w-[420px]">
                    <thead>
                      <tr className="text-left text-[11px] uppercase tracking-wide text-fg3">
                        <th className="py-1.5 font-semibold">Instalador</th>
                        <th className="py-1.5 font-semibold text-right">Proyectos</th>
                        <th className="py-1.5 font-semibold text-right">Trato</th>
                        <th className="py-1.5 font-semibold text-right">Instalación</th>
                        <th className="py-1.5 font-semibold text-right">Limpieza</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.instaladores.map(i => (
                        <tr key={i.nombre} className="border-t border-c-border">
                          <td className="py-2 font-semibold text-fg">
                            {i.nombre}
                            {i.variantes.length > 1 && (
                              <div className="text-[11px] text-fg3 font-normal">También escrito: {i.variantes.filter(x => x !== i.nombre).join(', ')}</div>
                            )}
                          </td>
                          <td className="py-2 text-right">{i.proyectos}</td>
                          <td className="py-2 text-right"><Calif v={i.atencionProm} /></td>
                          <td className="py-2 text-right"><Calif v={i.calidadProm} /></td>
                          <td className="py-2 text-right">{i.limpiezaPct === null ? '—' : `${i.limpiezaPct}%`}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Seccion>

            {/* Atrasados */}
            <Seccion titulo="Proyectos con más de 30 días sin entregar" nota="Todos los periodos, ordenados del más antiguo">
              {r.atrasados.length === 0 ? (
                <p className="text-[13px] text-fg3">Ninguno.</p>
              ) : (
                <ul className="flex flex-col">
                  {r.atrasados.slice(0, 15).map(p => (
                    <li key={p.id} className="border-t border-c-border first:border-t-0">
                      <Link href={`/proyectos/${p.id}`} className="flex items-center justify-between gap-3 py-2 text-[13px]">
                        <span className="min-w-0">
                          <span className="font-mono text-primary font-bold">{p.numero_cotizacion}</span>
                          <span className="text-fg"> · {p.nombre_cliente}</span>
                          <span className="block text-[11px] text-fg3">{p.vendedor} · {p.estatus}</span>
                        </span>
                        <span className="flex-shrink-0 font-bold text-red-600">{p.dias} días</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Seccion>
          </div>
        </div>
      </div>
    </>
  )
}
