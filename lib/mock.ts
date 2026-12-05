import type { Proyecto, UserProfile } from './types'
import type { InfoLista, Partida } from './precios'

export const MOCK_MODE =
  !process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL === 'https://tu-proyecto.supabase.co'

export const mockUser: UserProfile = {
  id: 'mock-1',
  email: 'oscar@promotinox.com.mx',
  nombre: 'Oscar González',
  role: 'administrador',
}

export const mockProyectos: Proyecto[] = [
  {
    id: '1',
    numero_cotizacion: 'COT-2026-091',
    nombre_cliente: 'Restaurante El Fogón',
    autorizo_entrega: 'Carlos Reyes',
    vendedor_id: 'v2',
    vendedor_nombre: 'Frida Ramírez',
    instaladores: 'Toño M., Pedro R.',
    fecha_entrega: '2026-11-03',
    observaciones: '',
    estatus: 'En instalación',
    created_at: '2026-10-20T10:00:00Z',
    fotos_count: 5,
    firma_capturada: false,
  },
  {
    id: '2',
    numero_cotizacion: 'COT-2026-089',
    nombre_cliente: 'Hospital General Tijuana',
    autorizo_entrega: 'Ing. López',
    vendedor_id: 'v3',
    vendedor_nombre: 'Veronica T.',
    instaladores: 'Raúl S.',
    fecha_entrega: '2026-10-20',
    observaciones: 'Entrega parcial — pendiente campana extractora',
    estatus: 'Entregado',
    created_at: '2026-10-05T08:00:00Z',
    fotos_count: 8,
    firma_capturada: true,
  },
  {
    id: '3',
    numero_cotizacion: 'COT-2026-085',
    nombre_cliente: 'Cafetería UABC',
    autorizo_entrega: 'Lic. Martínez',
    vendedor_id: 'v2',
    vendedor_nombre: 'Frida Ramírez',
    instaladores: 'Toño M.',
    fecha_entrega: '2026-10-15',
    observaciones: '',
    estatus: 'Entregado',
    created_at: '2026-09-28T09:00:00Z',
    fotos_count: 6,
    firma_capturada: true,
  },
  {
    id: '4',
    numero_cotizacion: 'COT-2026-082',
    nombre_cliente: 'Hotel Palmar',
    autorizo_entrega: 'Gerencia operativa',
    vendedor_id: 'v1',
    vendedor_nombre: 'Oscar G.',
    instaladores: 'Pedro R., Juan T.',
    fecha_entrega: '2026-10-08',
    observaciones: '',
    estatus: 'Entregado',
    created_at: '2026-09-15T11:00:00Z',
    fotos_count: 11,
    firma_capturada: true,
  },
  {
    id: '5',
    numero_cotizacion: 'COT-2026-077',
    nombre_cliente: 'Cocina Central OXXO',
    autorizo_entrega: 'Coordinador de obra',
    vendedor_id: 'v3',
    vendedor_nombre: 'Veronica T.',
    instaladores: '',
    fecha_entrega: '2026-11-10',
    observaciones: 'Requiere coordinación con el arquitecto',
    estatus: 'En fabricación',
    created_at: '2026-10-01T14:00:00Z',
    fotos_count: 2,
    firma_capturada: false,
  },
  {
    id: '6',
    numero_cotizacion: 'COT-2026-073',
    nombre_cliente: 'Restaurante La Marina',
    autorizo_entrega: 'Dueño',
    vendedor_id: 'v2',
    vendedor_nombre: 'Frida Ramírez',
    instaladores: '',
    fecha_entrega: undefined,
    observaciones: '',
    estatus: 'En fabricación',
    created_at: '2026-09-25T16:00:00Z',
    fotos_count: 0,
    firma_capturada: false,
  },
]

// ---------- Precios (solo modo demo) ----------

export const mockListas: InfoLista[] = [
  { lista: 'materia', actualizado_el: '2026-11-03T16:00:00Z', archivo: 'demo.xlsx', partidas: 6 },
  { lista: 'equipo', actualizado_el: '2026-11-10T16:00:00Z', archivo: 'demo.xlsx', partidas: 3 },
]

const m = (i: number, p: Omit<Partida, 'id' | 'orden'>): Partida => ({ id: `mp${i}`, orden: i, ...p })

export const mockPrecios: Partida[] = [
  m(1, { lista: 'materia', categoria: 'Lámina pulida 304', descripcion: 'Lámina pulida 304 cal. 18', medida: "4' x 10'", unidad: 'hoja', precio: 187.22, moneda: 'USD' }),
  m(2, { lista: 'materia', categoria: 'Lámina pulida 304', descripcion: 'Lámina pulida 304 cal. 18', medida: "4' x 8'", unidad: 'hoja', precio: 149.86, moneda: 'USD' }),
  m(3, { lista: 'materia', categoria: 'Lámina pulida 304', descripcion: 'Lámina pulida 304 cal. 20', medida: "4' x 10'", unidad: 'hoja', precio: 145.8, moneda: 'USD' }),
  m(4, { lista: 'materia', categoria: 'Tubo redondo', descripcion: 'Tubo redondo 1-1/2" cal. 16', medida: "20'", unidad: 'tramo', precio: 40, moneda: 'USD' }),
  m(5, { lista: 'materia', categoria: 'Tubo cuadrado', descripcion: 'Tubo cuadrado 1" x 1" cal. 16', medida: "20'", unidad: 'tramo', precio: 36, moneda: 'USD' }),
  m(6, { lista: 'materia', categoria: 'Varios', descripcion: 'Mata filo', unidad: 'pieza', precio: 850, moneda: 'MXN' }),
  m(7, { lista: 'equipo', categoria: 'Cocción', descripcion: 'Freidora de gas 40 lb', marca: 'Marca demo', modelo: 'FR-40', unidad: 'pieza', precio: 28500, moneda: 'MXN' }),
  m(8, { lista: 'equipo', categoria: 'Cocción', descripcion: 'Estufa 6 quemadores con horno', marca: 'Marca demo', modelo: 'E6-H', unidad: 'pieza', precio: 54900, moneda: 'MXN' }),
  m(9, { lista: 'equipo', categoria: 'Refrigeración', descripcion: 'Refrigerador vertical 2 puertas', marca: 'Marca demo', modelo: 'RV-2', unidad: 'pieza', precio: 2450, moneda: 'USD' }),
]
