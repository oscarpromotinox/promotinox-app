'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

function LogoIcon() {
  return <img src="/icon-192.webp" alt="Promotinox" className="w-14 h-14 rounded-2xl" />
}

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    // MOCK MODE: cualquier usuario entra
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_URL === 'https://tu-proyecto.supabase.co'
    ) {
      setTimeout(() => {
        router.push('/proyectos')
      }, 600)
      return
    }

    // SUPABASE: autenticación real
    const { createClient } = await import('@/lib/supabase/client')
    const supabase = createClient()
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })

    if (authError) {
      setError('Correo o contraseña incorrectos')
      setLoading(false)
      return
    }

    router.push('/proyectos')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-navy flex flex-col items-center justify-center px-6 py-12">
      {/* Logo */}
      <div className="flex flex-col items-center mb-8 gap-2">
        <LogoIcon />
        <div className="text-center">
          <div className="text-white text-xl font-extrabold tracking-tight">promotinox</div>
          <div className="text-primary text-[11px] font-bold uppercase tracking-[3px] mt-0.5">
            Evidencia
          </div>
        </div>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl">
        <h1 className="text-[17px] font-bold text-fg mb-5">Iniciar sesión</h1>

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <div className="form-group">
            <label className="form-label">Correo</label>
            <input
              type="email"
              className="input-field"
              placeholder="tu@promotinox.com.mx"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="email"
              inputMode="email"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Contraseña</label>
            <input
              type="password"
              className="input-field"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          {error && (
            <p className="text-red-500 text-sm text-center bg-red-50 rounded-lg py-2 px-3">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary mt-1" disabled={loading}>
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Entrando...
              </span>
            ) : 'Entrar'}
          </button>
        </form>
      </div>

      <p className="text-white/30 text-xs mt-8 text-center">
        Las cuentas las crea el administrador
      </p>
    </div>
  )
}
