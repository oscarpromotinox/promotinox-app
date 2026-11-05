import { NextRequest, NextResponse } from 'next/server'
import * as XLSX from 'xlsx'
import { createClient } from '@/lib/supabase/server'
import { PREGUNTAS } from '@/lib/encuesta'
import { cargarProyectos, calcularReporte, leerFiltros, nombrePeriodo, rango } from '@/lib/reportes'

export const dynamic = 'force-dynamic'

const r1 = (n: number | null) => (n === null ? '' : Math.round(n * 10) / 10)

function hoja(filas: Record<string, any>[], anchos: number[]) {
  const ws = XLSX.utils.json_to_sheet(filas)
  ws['!cols'] = anchos.map(wch => ({ wch }))
  return ws
}

export async function GET(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'administrador') return NextResponse.json({ error: 'Solo administrador' }, { status: 403 })

  const sp = Object.fromEntries(req.nextUrl.searchParams.entries())
  const f = leerFiltros(sp)
  const { desde, hasta } = rango(f)
  const todos = await cargarProyectos(supabase, f)
  const r = calcularReporte(todos, f)

  // Proyectos con apertura o entrega en el periodo, más los que siguen en proceso
  const delPeriodo = todos.filter(p =>
    (p.fecha_apertura >= desde && p.fecha_apertura < hasta) ||
    (p.fecha_entrega && p.fecha_entrega >= desde && p.fecha_entrega < hasta)
  )

  const wb = XLSX.utils.book_new()

  const sucursalTxt = f.sucursal === 'todas' ? 'Todas' : f.sucursal
  XLSX.utils.book_append_sheet(wb, hoja([
    { Indicador: 'Sucursal', Valor: sucursalTxt },
    { Indicador: 'Periodo', Valor: nombrePeriodo(f) },
    { Indicador: 'Proyectos abiertos', Valor: r.abiertos.length },
    { Indicador: 'Proyectos entregados', Valor: r.entregados.length },
    { Indicador: 'En proceso hoy', Valor: r.enProceso.length },
    { Indicador: 'En proceso con más de 30 días', Valor: r.atrasados.length },
    { Indicador: 'Días promedio de apertura a entrega', Valor: r1(r.diasEntrega) },
    { Indicador: 'Encuestas contestadas', Valor: r.encuestas },
    { Indicador: 'Recomendación promedio (0-10)', Valor: r1(r.recoProm) },
    { Indicador: 'NPS', Valor: r.nps ?? '' },
    ...r.preguntas.filter(q => q.promedio !== null).map(q => ({ Indicador: `${q.texto} (1-4)`, Valor: r1(q.promedio) })),
  ], [60, 22]), 'Resumen')

  XLSX.utils.book_append_sheet(wb, hoja(delPeriodo.map(p => ({
    'Cotización': p.numero_cotizacion,
    Cliente: p.nombre_cliente,
    Sucursal: p.sucursal ?? '',
    Vendedor: p.vendedor,
    Estatus: p.estatus,
    'Fecha apertura': p.fecha_apertura,
    'Fecha entrega': p.fecha_entrega ?? '',
    'Días a entrega': p.fecha_entrega
      ? Math.round((new Date(p.fecha_entrega).getTime() - new Date(p.fecha_apertura).getTime()) / 86400000)
      : '',
    Instaladores: p.instaladores.join(', '),
    Fotos: p.fotos,
    'Recibió': p.autorizo_entrega ?? '',
    'Correo cliente': p.email_cliente ?? '',
    Encuesta: p.encuesta ? 'Sí' : 'No',
  })), [14, 28, 10, 20, 15, 13, 13, 10, 30, 7, 22, 28, 9]), 'Proyectos')

  XLSX.utils.book_append_sheet(wb, hoja(r.entregados.filter(p => p.encuesta).map(p => {
    const e = p.encuesta!
    const fila: Record<string, any> = {
      'Cotización': p.numero_cotizacion,
      Cliente: p.nombre_cliente,
      Sucursal: p.sucursal ?? '',
      Vendedor: p.vendedor,
      Instaladores: p.instaladores.join(', '),
      'Fecha entrega': p.fecha_entrega ?? '',
    }
    PREGUNTAS.forEach((q, i) => { fila[`${i + 1}. ${q.texto}`] = e[q.id] })
    fila['Recomendación (0-10)'] = e.recomendacion
    fila.Comentarios = e.comentarios ?? ''
    fila['Minutos en contestar'] = e.inicio
      ? Math.max(1, Math.round((new Date(e.created_at).getTime() - new Date(e.inicio).getTime()) / 60000))
      : ''
    return fila
  }), [14, 28, 10, 20, 30, 13, ...PREGUNTAS.map(() => 22), 12, 40, 12]), 'Encuestas')

  XLSX.utils.book_append_sheet(wb, hoja(r.vendedores.map(v => ({
    Vendedor: v.vendedor,
    Sucursal: v.sucursal ?? '',
    'Abiertos': v.abiertos,
    'Entregados': v.entregados,
    'Atención (1-4)': r1(v.atencionProm),
    'Recomendación (0-10)': r1(v.recoProm),
  })), [24, 12, 10, 11, 14, 20]), 'Vendedores')

  XLSX.utils.book_append_sheet(wb, hoja(r.instaladores.map(i => ({
    Instalador: i.nombre,
    'Otras formas en que se escribió': i.variantes.filter(x => x !== i.nombre).join(', '),
    'Proyectos entregados': i.proyectos,
    'Trato (1-4)': r1(i.atencionProm),
    'Calidad instalación (1-4)': r1(i.calidadProm),
    'Dejó limpio (%)': i.limpiezaPct ?? '',
  })), [26, 34, 18, 12, 22, 14]), 'Instaladores')

  XLSX.utils.book_append_sheet(wb, hoja(r.atrasados.map(p => ({
    'Cotización': p.numero_cotizacion,
    Cliente: p.nombre_cliente,
    Sucursal: p.sucursal ?? '',
    Vendedor: p.vendedor,
    Estatus: p.estatus,
    'Fecha apertura': p.fecha_apertura,
    'Días abierto': p.dias,
  })), [14, 28, 10, 20, 15, 13, 12]), 'Más de 30 días')

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  const nombre = `Reporte Evidencia ${sucursalTxt} ${nombrePeriodo(f)}.xlsx`

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="reporte.xlsx"; filename*=UTF-8''${encodeURIComponent(nombre)}`,
      'Cache-Control': 'no-store',
    },
  })
}
