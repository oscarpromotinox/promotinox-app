'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MOCK_MODE } from '@/lib/mock'
import { createClient } from '@/lib/supabase/client'
import type { Estatus } from '@/lib/types'

const STATUSES: { value: Estatus; color: string; bg: string }[] = [
  { value: 'En fabricación', color: '#D97706', bg: '#FEF3C7' },
  { value: 'En instalación', color: '#2563EB', bg: '#DBEAFE' },
  { value: 'Entregado',      color: '#059669', bg: '#D1FAE5' },
]

interface Props {
  proyectoId: string
  estatusActual: Estatus
}

export default function CambiarEstatusSheet({ proyectoId, estatusActual }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [estatus, setEstatus] = useState<Estatus>(estatusActual)

  async function handleChange(nuevoEstatus: Estatus) {
    if (nuevoEstatus === estatus) { setOpen(false); return }
    if (nuevoEstatus === 'Entregado') {
      setOpen(false)
      router.push(`/proyectos/${proyectoId}/entregar`)
      return
    }
    setSaving(true)
    setEstatus(nuevoEstatus) // optimistic
    if (!MOCK_MODE) {
      const supabase = createClient()
      await supabase.from('proyectos').update({ estatus: nuevoEstatus }).eq('id', proyectoId)
      router.refresh()
    }
    setOpen(false)
    setSaving(false)
  }

  const current = STATUSES.find(s => s.value === estatus)!

  return (
    <>
      {/* Trigger button — muestra el estatus actual */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center justify-between w-full px-4 py-3 bg-white border border-c-border rounded-xl hover:bg-surface transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: current.color }} />
          <span className="text-[14px] font-semibold text-fg">{estatus}</span>
        </div>
        <div className="flex items-center gap-1 text-fg3">
          <span className="text-[12px] font-medium">Cambiar</span>
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 01.707.293l3 3a1 1 0 01-1.414 1.414L10 5.414 7.707 7.707a1 1 0 01-1.414-1.414l3-3A1 1 0 0110 3zm-3.707 9.293a1 1 0 011.414 0L10 14.586l2.293-2.293a1 1 0 011.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </div>
      </button>

      {/* Backdrop + sheet */}
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => !saving && setOpen(false)}
          />

          {/* Sheet */}
          <div className="relative bg-white rounded-t-2xl px-4 pt-4 pb-8 z-10">
            <div className="w-10 h-1 bg-c-border rounded-full mx-auto mb-5" />
            <p className="text-[13px] font-semibold text-fg2 uppercase tracking-wide mb-3">
              Cambiar estatus
            </p>

            <div className="flex flex-col gap-2">
              {STATUSES.map(s => {
                const isActual = s.value === estatus
                return (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => handleChange(s.value)}
                    disabled={saving}
                    className={`flex items-center justify-between px-4 py-3.5 rounded-xl border-2 transition-all
                      ${isActual ? 'border-transparent' : 'border-c-border bg-white hover:border-gray-300'}`}
                    style={isActual ? { backgroundColor: s.bg, borderColor: s.color } : {}}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                      <span className="text-[15px] font-semibold text-fg">{s.value}</span>
                    </div>
                    {isActual && (
                      <svg className="w-4 h-4" viewBox="0 0 20 20" fill={s.color}>
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={saving}
              className="btn-ghost w-full justify-center mt-4 text-fg3"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </>
  )
}
