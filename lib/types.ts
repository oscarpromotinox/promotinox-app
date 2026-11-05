export type UserRole = 'administrador' | 'vendedor'
export type Estatus = 'En fabricación' | 'En instalación' | 'Entregado'
export type FotoTipo = 'Antes' | 'Durante' | 'Entrega'
export type Sucursal = 'Tijuana' | 'Mexicali' | 'SLRC'
export const SUCURSALES: Sucursal[] = ['Tijuana', 'Mexicali', 'SLRC']
export const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

export interface UserProfile {
  id: string
  email: string
  nombre: string
  role: UserRole
}

export interface Proyecto {
  id: string
  numero_cotizacion: string
  nombre_cliente: string
  autorizo_entrega?: string
  email_cliente?: string
  vendedor_id: string
  vendedor_nombre?: string
  instaladores?: string
  fecha_apertura?: string
  fecha_entrega?: string
  sucursal?: Sucursal | null
  observaciones?: string
  estatus: Estatus
  created_at: string
  fotos_count?: number
  firma_capturada?: boolean
}

export interface Foto {
  id: string
  proyecto_id: string
  tipo: FotoTipo
  nota?: string
  url: string
  created_at: string
}

export interface Firma {
  id: string
  proyecto_id: string
  autorizo_entrega: string
  url: string
  created_at: string
}
