'use client'

import { useMemo, useState } from 'react'
import { formatoPrecio, type Moneda, type Partida } from '@/lib/precios'

const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function MonedaBadge({ moneda }: { moneda: Moneda }) {
  return (
    <span
      className={`inline-flex items-center text-[11px] font-extrabold px-1.5 py-0.5 rounded-md tracking-wide
        ${moneda === 'USD' ? 'bg-st-ins-bg text-st-ins' : 'bg-st-ent-bg text-st-ent'}`}
    >
      {moneda === 'USD' ? 'USD · Dólares' : 'MXN · Pesos'}
    </span>
  )
}

function Fila({ p }: { p: Partida }) {
  const detalle = [p.medida, p.marca, p.modelo].filter(Boolean).join(' · ')
  return (
    <div className="px-4 py-3 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[14px] font-bold text-fg leading-snug">{p.descripcion}</p>
        {detalle && <p className="text-[12px] text-fg2 mt-0.5">{detalle}</p>}
        {p.notas && <p className="text-[11px] text-fg3 mt-0.5">{p.notas}</p>}
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-[17px] font-extrabold text-fg leading-none whitespace-nowrap">
          {formatoPrecio(p.precio)} <span className="text-[12px] font-bold text-fg2">{p.moneda}</span>
        </p>
        <p className="text-[10px] font-extrabold text-amber-700 mt-1 tracking-wide">
          SIN IVA{p.unidad ? ` · por ${p.unidad}` : ''}
        </p>
        <div className="mt-1"><MonedaBadge moneda={p.moneda} /></div>
      </div>
    </div>
  )
}

export default function ListaPrecios({ partidas }: { partidas: Partida[] }) {
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState<string>('todas')

  const categorias = useMemo(() => {
    const vistas: string[] = []
    partidas.forEach(p => { if (!vistas.includes(p.categoria)) vistas.push(p.categoria) })
    return vistas
  }, [partidas])

  const monedas = useMemo(() => Array.from(new Set(partidas.map(p => p.moneda))), [partidas])

  const grupos = useMemo(() => {
    const q = normalizar(busqueda.trim())
    const palabras = q.split(/\s+/).filter(Boolean)
    const filtradas = partidas.filter(p => {
      if (categoria !== 'todas' && p.categoria !== categoria) return false
      if (!palabras.length) return true
      const texto = normalizar([p.categoria, p.descripcion, p.medida, p.marca, p.modelo, p.notas].filter(Boolean).join(' '))
      return palabras.every(w => texto.includes(w))
    })
    const mapa = new Map<string, Partida[]>()
    filtradas.forEach(p => {
      if (!mapa.has(p.categoria)) mapa.set(p.categoria, [])
      mapa.get(p.categoria)!.push(p)
    })
    return Array.from(mapa.entries())
  }, [partidas, busqueda, categoria])

  const total = grupos.reduce((n, [, ps]) => n + ps.length, 0)

  return (
    <div className="flex flex-col gap-3">
      {/* Búsqueda */}
      <div className="relative">
        <svg className="w-4 h-4 text-fg3 absolute left-4 top-1/2 -translate-y-1/2" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.48l4.32 4.31a1 1 0 01-1.42 1.42l-4.31-4.32A6 6 0 012 8z" clipRule="evenodd" />
        </svg>
        <input
          type="search"
          className="input-field pl-10"
          placeholder="Ej. lámina 18 4x10, tubo 1 1/2"
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
        />
      </div>

      {/* Categorías */}
      {categorias.length > 1 && (
        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1 no-scrollbar">
          {['todas', ...categorias].map(c => (
            <button
              key={c}
              onClick={() => setCategoria(c)}
              className={`h-8 px-3 rounded-full text-[12px] font-semibold whitespace-nowrap border transition-colors
                ${categoria === c ? 'bg-navy text-white border-navy' : 'bg-white text-fg2 border-c-border'}`}
            >
              {c === 'todas' ? 'Todas' : c}
            </button>
          ))}
        </div>
      )}

      {/* Aviso de monedas mezcladas */}
      {monedas.length > 1 && (
        <p className="text-[12px] text-fg2 px-1">
          Esta lista tiene precios en <b className="text-st-ins">dólares (USD)</b> y en <b className="text-st-ent">pesos (MXN)</b>. Revisa la moneda de cada partida.
        </p>
      )}

      {total === 0 ? (
        <div className="card p-6 text-center">
          <p className="text-[14px] font-bold text-fg">Sin resultados</p>
          <p className="text-[13px] text-fg2 mt-1">Prueba con otra palabra o quita el filtro de categoría.</p>
        </div>
      ) : (
        grupos.map(([cat, ps]) => (
          <section key={cat}>
            <h2 className="section-title !px-1">{cat} · {ps.length}</h2>
            <div className="card divide-y divide-c-border">
              {ps.map(p => <Fila key={p.id} p={p} />)}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
