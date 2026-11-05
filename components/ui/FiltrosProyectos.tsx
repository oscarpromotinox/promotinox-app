'use client'

import { useRouter } from 'next/navigation'
import { SUCURSALES } from '@/lib/types'

export const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

interface Props {
  esAdmin: boolean
  sucursal: string
  anio: string
  mes: string
  anios: number[]
}

const selectCls =
  'h-9 rounded-lg bg-white/10 text-white text-[13px] font-semibold px-2.5 pr-7 appearance-none ' +
  'bg-[length:14px] bg-[right_8px_center] bg-no-repeat min-w-0'

const flecha =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='white'%3E%3Cpath d='M5.3 7.3a1 1 0 011.4 0L10 10.6l3.3-3.3a1 1 0 111.4 1.4l-4 4a1 1 0 01-1.4 0l-4-4a1 1 0 010-1.4z'/%3E%3C/svg%3E\")"

export default function FiltrosProyectos({ esAdmin, sucursal, anio, mes, anios }: Props) {
  const router = useRouter()

  function cambiar(campo: 'sucursal' | 'anio' | 'mes', valor: string) {
    const p = new URLSearchParams({ anio, mes })
    if (esAdmin) p.set('sucursal', sucursal)
    p.set(campo, valor)
    router.push(`/proyectos?${p.toString()}`)
  }

  return (
    <div className="flex gap-2 mt-3 flex-wrap">
      {esAdmin && (
        <select
          aria-label="Sucursal"
          className={selectCls}
          style={{ backgroundImage: flecha }}
          value={sucursal}
          onChange={e => cambiar('sucursal', e.target.value)}
        >
          <option value="todas">Todas las sucursales</option>
          {SUCURSALES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      )}
      <select
        aria-label="Año"
        className={selectCls}
        style={{ backgroundImage: flecha }}
        value={anio}
        onChange={e => cambiar('anio', e.target.value)}
      >
        {anios.map(a => <option key={a} value={a}>{a}</option>)}
      </select>
      <select
        aria-label="Mes"
        className={selectCls}
        style={{ backgroundImage: flecha }}
        value={mes}
        onChange={e => cambiar('mes', e.target.value)}
      >
        <option value="todos">Todo el año</option>
        {MESES.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}
      </select>
    </div>
  )
}
