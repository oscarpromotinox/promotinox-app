'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Estatus } from '@/lib/types'

const STATUSES: Estatus[] = ['En fabricación', 'En instalación', 'Entregado']

function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button onClick={onBack} className="flex items-center gap-1.5 text-white/70 hover:text-white transition-colors py-1">
      <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
      </svg>
      <span className="text-sm font-medium">Proyectos</span>
    </button>
  )
}

export default function NuevoProyectoPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    numero_cotizacion: '',
    nombre_cliente: '',
    autorizo_entrega: '',
    instaladores: '',
    fecha_entrega: '',
    observaciones: '',
    estatus: 'En fabricación' as Estatus,
  })

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }))
    setError('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!form.numero_cotizacion.trim()) return setError('El número de cotización es requerido.')
    if (!form.nombre_cliente.trim()) return setError('El nombre del cliente es requerido.')
    if (!form.autorizo_entrega.trim()) return setError('El campo "Autorizo Entrega" es requerido.')

    setSaving(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setError('No estás autenticado.'); setSaving(false); return }

      const { error: insertError } = await supabase.from('proyectos').insert({
        numero_cotizacion: form.numero_cotizacion.trim(),
        nombre_cliente: form.nombre_cliente.trim(),
        autorizo_entrega: form.autorizo_entrega.trim(),
        instaladores: form.instaladores.trim() || null,
        fecha_entrega: form.fecha_entrega || null,
        observaciones: form.observaciones.trim() || null,
        estatus: form.estatus,
        vendedor_id: user.id,
      })

      if (insertError) throw insertError
      router.push('/proyectos')
      router.refresh()
    } catch (err: any) {
      setError(err?.message ?? JSON.stringify(err) ?? 'Error desconocido')
      setSaving(false)
    }
  }

  return (
    <>
      {/* Header */}
      <div className="bg-navy px-4 pt-5 pb-4">
        <BackButton onBack={() => router.back()} />
        <h1 className="text-white text-[19px] font-extrabold tracking-tight mt-1">Nuevo proyecto</h1>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="px-4 pt-5 pb-6 flex flex-col gap-4">
        {/* Cotización */}
        <div className="form-group">
          <label className="form-label">
            Número de cotización <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            className="input-field font-mono uppercase"
            placeholder="COT-2026-001"
            value={form.numero_cotizacion}
            onChange={e => set('numero_cotizacion', e.target.value.toUpperCase())}
            autoComplete="off"
            autoCapitalize="characters"
          />
        </div>

        {/* Cliente */}
        <div className="form-group">
          <label className="form-label">
            Nombre del cliente <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            className="input-field"
            placeholder="Empresa o persona"
            value={form.nombre_cliente}
            onChange={e => set('nombre_cliente', e.target.value)}
            autoComplete="off"
          />
        </div>

        {/* Autorizo entrega */}
        <div className="form-group">
          <label className="form-label">
            Autorizo entrega <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            className="input-field"
            placeholder="Nombre de quien firma la recepción"
            value={form.autorizo_entrega}
            onChange={e => set('autorizo_entrega', e.target.value)}
            autoComplete="off"
          />
        </div>

        {/* Instaladores */}
        <div className="form-group">
          <label className="form-label">Instaladores</label>
          <input
            type="text"
            className="input-field"
            placeholder="Nombre(s) del equipo de instalación"
            value={form.instaladores}
            onChange={e => set('instaladores', e.target.value)}
            autoComplete="off"
          />
        </div>

        {/* Estatus */}
        <div className="form-group">
          <label className="form-label">Estatus</label>
          <select
            className="select-field"
            value={form.estatus}
            onChange={e => set('estatus', e.target.value)}
          >
            {STATUSES.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {/* Fecha entrega */}
        <div className="form-group">
          <label className="form-label">Fecha de entrega</label>
          <input
            type="date"
            className="input-field"
            value={form.fecha_entrega}
            onChange={e => set('fecha_entrega', e.target.value)}
          />
        </div>

        {/* Observaciones */}
        <div className="form-group">
          <label className="form-label">Observaciones</label>
          <textarea
            className="textarea-field"
            placeholder="Notas, detalles, consideraciones especiales..."
            rows={3}
            value={form.observaciones}
            onChange={e => set('observaciones', e.target.value)}
          />
        </div>

        {error && (
          <p className="text-red-500 text-sm bg-red-50 rounded-lg py-2.5 px-3.5 border border-red-200">
            {error}
          </p>
        )}

        {/* Submit */}
        <button
          type="submit"
          className="btn-primary mt-1"
          disabled={saving}
        >
          {saving ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Guardando...
            </span>
          ) : 'Crear proyecto'}
        </button>

        <button
          type="button"
          className="btn-ghost"
          onClick={() => router.back()}
          disabled={saving}
        >
          Cancelar
        </button>
      </form>
    </>
  )
}
