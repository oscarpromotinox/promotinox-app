import { PREGUNTAS } from '@/lib/encuesta'
import { MESES } from '@/lib/types'

export interface FiltrosReporte {
  sucursal: string // 'todas' | Sucursal
  anio: number
  mes: string // 'todos' | '1'..'12'
}

export interface ProyectoReporte {
  id: string
  numero_cotizacion: string
  nombre_cliente: string
  sucursal: string | null
  vendedor: string
  estatus: string
  fecha_apertura: string
  fecha_entrega: string | null
  instaladores: string[]
  autorizo_entrega: string | null
  email_cliente: string | null
  fotos: number
  encuesta: Record<string, any> | null
}

const ESCALA: Record<string, number> = { Excelente: 4, Buena: 3, Regular: 2, Mala: 1 }

export function leerFiltros(sp: { sucursal?: string; anio?: string; mes?: string }): FiltrosReporte {
  const [a, m] = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Tijuana' }).split('-')
  return {
    sucursal: sp.sucursal ?? 'todas',
    anio: Number(sp.anio) || Number(a),
    mes: sp.mes === 'todos' ? 'todos' : String(Number(sp.mes) || Number(m)),
  }
}

export function rango(f: FiltrosReporte) {
  const desde = f.mes === 'todos' ? `${f.anio}-01-01` : `${f.anio}-${f.mes.padStart(2, '0')}-01`
  const hasta = f.mes === 'todos' || Number(f.mes) === 12
    ? `${f.anio + 1}-01-01`
    : `${f.anio}-${String(Number(f.mes) + 1).padStart(2, '0')}-01`
  return { desde, hasta }
}

export function nombrePeriodo(f: FiltrosReporte) {
  return f.mes === 'todos' ? `Año ${f.anio}` : `${MESES[Number(f.mes) - 1]} ${f.anio}`
}

export function hoyTijuana() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Tijuana' })
}

function dias(desde: string, hasta: string) {
  return Math.round((new Date(hasta + 'T12:00:00').getTime() - new Date(desde + 'T12:00:00').getTime()) / 86400000)
}

export function separarInstaladores(texto?: string | null): string[] {
  if (!texto) return []
  return texto.split(/\s*(?:,|\/|&|\sy\s|\n)\s*/i).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean)
}

function clave(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\./g, '').trim()
}

// Trae todos los proyectos de la sucursal (la lista es chica: cientos por año)
export async function cargarProyectos(supabase: any, f: FiltrosReporte): Promise<ProyectoReporte[]> {
  let q = supabase
    .from('proyectos')
    .select('id, numero_cotizacion, nombre_cliente, sucursal, estatus, fecha_apertura, fecha_entrega, instaladores, autorizo_entrega, email_cliente, profiles!vendedor_id(nombre), fotos(id), encuestas(*)')
    .order('fecha_apertura', { ascending: false })
  if (f.sucursal !== 'todas') q = q.eq('sucursal', f.sucursal)
  const { data, error } = await q
  if (error) throw error
  return (data ?? []).map((p: any) => ({
    id: p.id,
    numero_cotizacion: p.numero_cotizacion,
    nombre_cliente: p.nombre_cliente,
    sucursal: p.sucursal,
    vendedor: p.profiles?.nombre ?? 'Sin vendedor',
    estatus: p.estatus,
    fecha_apertura: p.fecha_apertura,
    fecha_entrega: p.fecha_entrega,
    instaladores: separarInstaladores(p.instaladores),
    autorizo_entrega: p.autorizo_entrega,
    email_cliente: p.email_cliente,
    fotos: p.fotos?.length ?? 0,
    encuesta: Array.isArray(p.encuestas) ? (p.encuestas[0] ?? null) : (p.encuestas ?? null),
  }))
}

function promedio(nums: number[]) {
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null
}

function puntaje(e: Record<string, any> | null, campo: string) {
  return e ? ESCALA[e[campo]] : undefined
}

export function calcularReporte(todos: ProyectoReporte[], f: FiltrosReporte) {
  const { desde, hasta } = rango(f)
  const enPeriodo = (d: string | null) => !!d && d >= desde && d < hasta
  const hoy = hoyTijuana()

  const abiertos = todos.filter(p => enPeriodo(p.fecha_apertura))
  const entregados = todos.filter(p => p.estatus === 'Entregado' && enPeriodo(p.fecha_entrega))
  const enProceso = todos.filter(p => p.estatus !== 'Entregado')
  const atrasados = enProceso
    .map(p => ({ ...p, dias: dias(p.fecha_apertura, hoy) }))
    .filter(p => p.dias > 30)
    .sort((a, b) => b.dias - a.dias)

  const diasEntrega = promedio(entregados.filter(p => p.fecha_entrega).map(p => dias(p.fecha_apertura, p.fecha_entrega!)))
  const encuestas = entregados.map(p => p.encuesta).filter(Boolean) as Record<string, any>[]

  const recos = encuestas.map(e => Number(e.recomendacion))
  const promotores = recos.filter(r => r >= 9).length
  const detractores = recos.filter(r => r <= 6).length
  const nps = recos.length ? Math.round(((promotores - detractores) / recos.length) * 100) : null

  const preguntas = PREGUNTAS.map(q => {
    const conteo = q.opciones.map(op => ({ opcion: op, n: encuestas.filter(e => e[q.id] === op).length }))
    const pts = encuestas.map(e => ESCALA[e[q.id]]).filter((x): x is number => x !== undefined)
    return { id: q.id, texto: q.texto, conteo, total: encuestas.length, promedio: promedio(pts) }
  })

  // Vendedores (entregas del periodo + abiertos del periodo)
  const mapaV = new Map<string, { vendedor: string; sucursal: string | null; abiertos: number; entregados: number; atencion: number[]; reco: number[] }>()
  const v = (p: ProyectoReporte) => {
    if (!mapaV.has(p.vendedor)) mapaV.set(p.vendedor, { vendedor: p.vendedor, sucursal: p.sucursal, abiertos: 0, entregados: 0, atencion: [], reco: [] })
    return mapaV.get(p.vendedor)!
  }
  abiertos.forEach(p => v(p).abiertos++)
  entregados.forEach(p => {
    const r = v(p)
    r.entregados++
    const a = puntaje(p.encuesta, 'atencion_vendedor')
    if (a !== undefined) r.atencion.push(a)
    if (p.encuesta) r.reco.push(Number(p.encuesta.recomendacion))
  })
  const vendedores = Array.from(mapaV.values())
    .map(r => ({ ...r, atencionProm: promedio(r.atencion), recoProm: promedio(r.reco) }))
    .sort((a, b) => b.entregados - a.entregados || a.vendedor.localeCompare(b.vendedor, 'es'))

  // Instaladores (agrupados por nombre normalizado; la IA afina variantes después)
  const mapaI = new Map<string, { nombres: Map<string, number>; proyectos: number; calidad: number[]; atencion: number[]; limpio: number; limpiezaTotal: number }>()
  entregados.forEach(p => {
    p.instaladores.forEach(n => {
      const k = clave(n)
      if (!mapaI.has(k)) mapaI.set(k, { nombres: new Map(), proyectos: 0, calidad: [], atencion: [], limpio: 0, limpiezaTotal: 0 })
      const r = mapaI.get(k)!
      r.nombres.set(n, (r.nombres.get(n) ?? 0) + 1)
      r.proyectos++
      const c = puntaje(p.encuesta, 'calidad_instalacion'); if (c !== undefined) r.calidad.push(c)
      const a = puntaje(p.encuesta, 'atencion_instaladores'); if (a !== undefined) r.atencion.push(a)
      const l = p.encuesta?.limpieza_area
      if (l === 'Sí' || l === 'No') { r.limpiezaTotal++; if (l === 'Sí') r.limpio++ }
    })
  })
  const instaladores = Array.from(mapaI.values())
    .map(r => ({
      nombre: Array.from(r.nombres.entries()).sort((a, b) => b[1] - a[1])[0][0],
      variantes: Array.from(r.nombres.keys()),
      proyectos: r.proyectos,
      calidadProm: promedio(r.calidad),
      atencionProm: promedio(r.atencion),
      limpiezaPct: r.limpiezaTotal ? Math.round((r.limpio / r.limpiezaTotal) * 100) : null,
    }))
    .sort((a, b) => (b.atencionProm ?? 0) - (a.atencionProm ?? 0) || b.proyectos - a.proyectos)

  return {
    abiertos, entregados, enProceso, atrasados,
    diasEntrega, encuestas: encuestas.length,
    recoProm: promedio(recos), nps,
    preguntas, vendedores, instaladores,
  }
}

export type Reporte = ReturnType<typeof calcularReporte>
