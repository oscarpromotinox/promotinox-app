'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function CambiarPasswordForm({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter()
  const [nueva, setNueva] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle')
  const [msg, setMsg] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (nueva.length < 8) {
      setStatus('error')
      setMsg('La contraseña debe tener al menos 8 caracteres.')
      return
    }
    if (nueva !== confirmar) {
      setStatus('error')
      setMsg('Las contraseñas no coinciden.')
      return
    }
    setStatus('loading')
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password: nueva, data: { password_cambiado: true } })
    if (error) {
      setStatus('error')
      setMsg(error.message.includes('different from the old')
        ? 'La nueva contraseña debe ser distinta a la actual.'
        : 'Error al cambiar contraseña. Intenta de nuevo.')
    } else if (redirectTo) {
      router.replace(redirectTo)
      router.refresh()
    } else {
      setStatus('ok')
      setMsg('Contraseña actualizada.')
      setNueva('')
      setConfirmar('')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-4 flex flex-col gap-3">
      <p className="text-[11px] font-semibold text-fg3 uppercase tracking-wide">Cambiar contraseña</p>

      <div className="form-group">
        <label className="form-label">Nueva contraseña</label>
        <input
          type="password"
          className="input-field"
          placeholder="Mínimo 8 caracteres"
          value={nueva}
          onChange={e => { setNueva(e.target.value); setStatus('idle') }}
          autoComplete="new-password"
        />
      </div>

      <div className="form-group">
        <label className="form-label">Confirmar contraseña</label>
        <input
          type="password"
          className="input-field"
          placeholder="Repite la contraseña"
          value={confirmar}
          onChange={e => { setConfirmar(e.target.value); setStatus('idle') }}
          autoComplete="new-password"
        />
      </div>

      {status === 'error' && (
        <p className="text-[12px] text-red-600 font-medium">{msg}</p>
      )}
      {status === 'ok' && (
        <p className="text-[12px] text-emerald-600 font-medium">{msg}</p>
      )}

      <button
        type="submit"
        disabled={status === 'loading' || !nueva || !confirmar}
        className="btn-primary"
      >
        {status === 'loading' ? 'Guardando…' : 'Guardar contraseña'}
      </button>
    </form>
  )
}
