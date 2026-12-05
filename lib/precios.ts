export type ListaPrecios = 'materia' | 'equipo' | 'fabricados'
export type Moneda = 'MXN' | 'USD'

export interface Partida {
  id: string
  lista: ListaPrecios
  categoria: string
  descripcion: string
  medida?: string | null
  unidad?: string | null
  precio: number
  moneda: Moneda
  marca?: string | null
  modelo?: string | null
  notas?: string | null
  orden: number
}

export interface InfoLista {
  lista: ListaPrecios
  actualizado_el: string
  archivo?: string | null
  partidas: number
}

export const LISTAS: { id: ListaPrecios; nombre: string; corto: string }[] = [
  { id: 'materia', nombre: 'Materia prima', corto: 'Material' },
  { id: 'equipo', nombre: 'Equipo de restaurante', corto: 'Equipo' },
  { id: 'fabricados', nombre: 'Productos fabricados', corto: 'Fabricados' },
]

export function esLista(v: unknown): v is ListaPrecios {
  return v === 'materia' || v === 'equipo' || v === 'fabricados'
}

export function nombreLista(l: ListaPrecios) {
  return LISTAS.find(x => x.id === l)!.nombre
}

const fmt = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function formatoPrecio(n: number) {
  return '$' + fmt.format(n)
}

export function fechaActualizacion(iso: string) {
  return new Date(iso).toLocaleDateString('es-MX', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Tijuana',
  })
}

// ------------------------------------------------------------
// Plantilla de carga. Estas son las ÚNICAS columnas que se leen.
// Cualquier otra columna del archivo (costos, existencias, etc.) se ignora.
// ------------------------------------------------------------
export const COLUMNAS_PLANTILLA = [
  'Categoria', 'Descripcion', 'Medida', 'Unidad', 'Precio sin IVA', 'Moneda', 'Marca', 'Modelo', 'Notas',
] as const

export interface PartidaNueva {
  categoria: string
  descripcion: string
  medida: string
  unidad: string
  precio: number
  moneda: Moneda
  marca: string
  modelo: string
  notas: string
}

const normalizar = (s: unknown) =>
  String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()

/**
 * Valida las filas de la plantilla. Devuelve partidas listas para subir
 * y una lista de errores con número de fila de Excel.
 */
export function validarPlantilla(filas: Record<string, unknown>[]) {
  const errores: string[] = []
  const partidas: PartidaNueva[] = []

  if (filas.length === 0) {
    return { partidas, errores: ['El archivo está vacío.'] }
  }

  // Mapear encabezados del archivo a los de la plantilla (sin acentos / mayúsculas)
  const encabezados = Object.keys(filas[0])
  const mapa: Record<string, string> = {}
  for (const col of COLUMNAS_PLANTILLA) {
    const hallado = encabezados.find(h => normalizar(h) === normalizar(col))
    if (hallado) mapa[col] = hallado
  }
  const faltan = ['Categoria', 'Descripcion', 'Precio sin IVA', 'Moneda'].filter(c => !mapa[c])
  if (faltan.length) {
    return {
      partidas,
      errores: [`No es la plantilla de precios. Faltan las columnas: ${faltan.join(', ')}.`],
    }
  }

  const v = (fila: Record<string, unknown>, col: string) =>
    mapa[col] ? String(fila[mapa[col]] ?? '').trim() : ''

  filas.forEach((fila, i) => {
    const n = i + 2 // fila 1 = encabezados
    const descripcion = v(fila, 'Descripcion')
    const categoria = v(fila, 'Categoria')
    const precioTxt = v(fila, 'Precio sin IVA').replace(/[$,\s]/g, '')
    const moneda = v(fila, 'Moneda').toUpperCase()

    // Fila totalmente vacía: se ignora
    if (!descripcion && !categoria && !precioTxt) return

    const precio = Number(precioTxt)
    if (!descripcion) errores.push(`Fila ${n}: falta la descripción.`)
    if (!categoria) errores.push(`Fila ${n}: falta la categoría.`)
    if (!precioTxt || !Number.isFinite(precio) || precio < 0) errores.push(`Fila ${n}: el precio "${v(fila, 'Precio sin IVA')}" no es un número válido.`)
    if (moneda !== 'MXN' && moneda !== 'USD') errores.push(`Fila ${n}: la moneda debe ser MXN o USD (dice "${v(fila, 'Moneda')}").`)

    partidas.push({
      categoria,
      descripcion,
      medida: v(fila, 'Medida'),
      unidad: v(fila, 'Unidad'),
      precio: Math.round(precio * 100) / 100,
      moneda: moneda as Moneda,
      marca: v(fila, 'Marca'),
      modelo: v(fila, 'Modelo'),
      notas: v(fila, 'Notas'),
    })
  })

  if (partidas.length === 0 && errores.length === 0) errores.push('El archivo no trae partidas.')
  return { partidas, errores }
}
