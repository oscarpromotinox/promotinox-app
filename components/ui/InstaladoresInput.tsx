'use client'

import { useEffect, useState } from 'react'
import { MOCK_MODE } from '@/lib/mock'
import { createClient } from '@/lib/supabase/client'

function clave(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

interface Props {
  value: string[]
  onChange: (nombres: string[]) => void
  // El texto escrito y no agregado lo guarda el formulario, para no perderlo al guardar
  texto: string
  onTexto: (t: string) => void
}

export default function InstaladoresInput({ value, onChange, texto, onTexto: setTexto }: Props) {
  const [conocidos, setConocidos] = useState<string[]>([])

  useEffect(() => {
    if (MOCK_MODE) return
    createClient()
      .rpc('nombres_instaladores')
      .then(({ data }) => setConocidos(((data as string[] | null) ?? []).filter(Boolean)))
  }, [])

  const elegidos = new Set(value.map(clave))
  const q = clave(texto)
  const sugerencias = q
    ? conocidos.filter(n => clave(n).includes(q) && !elegidos.has(clave(n))).slice(0, 6)
    : []

  function agregar(nombre: string) {
    const limpio = nombre.replace(/\s+/g, ' ').trim()
    if (!limpio || elegidos.has(clave(limpio))) { setTexto(''); return }
    onChange([...value, limpio])
    setTexto('')
  }

  function quitar(i: number) {
    onChange(value.filter((_, j) => j !== i))
  }

  return (
    <div className="flex flex-col gap-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((n, i) => (
            <span key={n} className="flex items-center gap-1 bg-primary-pale text-fg text-[13px] font-semibold pl-3 pr-1 h-8 rounded-full border border-primary/20">
              {n}
              <button type="button" onClick={() => quitar(i)} aria-label={`Quitar ${n}`}
                className="w-6 h-6 flex items-center justify-center rounded-full text-fg3 hover:text-red-500">
                <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          className="input-field flex-1 min-w-0"
          placeholder="Nombre y apellido de un instalador"
          value={texto}
          onChange={e => setTexto(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); agregar(texto) } }}
          autoComplete="off"
        />
        <button type="button" onClick={() => agregar(texto)} disabled={!texto.trim()}
          className="h-12 px-4 rounded-xl bg-white border border-c-border text-primary font-semibold text-[14px] disabled:opacity-40">
          Agregar
        </button>
      </div>

      {sugerencias.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <span className="text-[11px] text-fg3 w-full">¿Es alguno de estos?</span>
          {sugerencias.map(n => (
            <button key={n} type="button" onClick={() => agregar(n)}
              className="h-8 px-3 rounded-full bg-white border border-c-border text-[13px] font-semibold text-fg">
              + {n}
            </button>
          ))}
        </div>
      )}
      <p className="text-[11px] text-fg3">Agrega uno por uno. Si ya existe, tócalo en las sugerencias.</p>
    </div>
  )
}
