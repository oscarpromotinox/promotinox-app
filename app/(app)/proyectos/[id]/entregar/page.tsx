'use client'

import { useRef, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { MOCK_MODE, mockProyectos } from '@/lib/mock'
import { createClient } from '@/lib/supabase/client'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function hoyLocal() {
  return new Date().toLocaleDateString('en-CA')
}

interface ProyectoInfo {
  numero_cotizacion: string
  nombre_cliente: string
  fecha_apertura?: string
  estatus: string
}

export default function EntregarPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const hoy = hoyLocal()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [proyecto, setProyecto] = useState<ProyectoInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [isDrawing, setIsDrawing] = useState(false)
  const [hasSigned, setHasSigned] = useState(false)
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [fecha, setFecha] = useState(hoy)
  const [saving, setSaving] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      if (MOCK_MODE) {
        const p = mockProyectos.find(p => p.id === params.id)
        if (p) setProyecto({ numero_cotizacion: p.numero_cotizacion, nombre_cliente: p.nombre_cliente, estatus: p.estatus })
      } else {
        const supabase = createClient()
        const { data } = await supabase
          .from('proyectos')
          .select('numero_cotizacion, nombre_cliente, fecha_apertura, estatus')
          .eq('id', params.id)
          .single()
        if (data) setProyecto(data)
      }
      setLoading(false)
    }
    load()
  }, [params.id])

  const yaEntregado = proyecto?.estatus === 'Entregado'

  useEffect(() => {
    if (loading || !proyecto || yaEntregado) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * window.devicePixelRatio
    canvas.height = rect.height * window.devicePixelRatio
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio)
    ctx.strokeStyle = '#1B2433'
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
  }, [loading, proyecto, yaEntregado])

  function getPoint(e: React.TouchEvent | React.MouseEvent, canvas: HTMLCanvasElement) {
    const rect = canvas.getBoundingClientRect()
    if ('touches' in e) {
      const touch = e.touches[0]
      return { x: touch.clientX - rect.left, y: touch.clientY - rect.top }
    }
    return { x: (e as React.MouseEvent).clientX - rect.left, y: (e as React.MouseEvent).clientY - rect.top }
  }

  function startDraw(e: React.TouchEvent | React.MouseEvent) {
    e.preventDefault()
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const point = getPoint(e, canvas)
    ctx.beginPath()
    ctx.moveTo(point.x, point.y)
    setIsDrawing(true)
    setHasSigned(true)
    setError('')
  }

  function draw(e: React.TouchEvent | React.MouseEvent) {
    e.preventDefault()
    if (!isDrawing) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const point = getPoint(e, canvas)
    ctx.lineTo(point.x, point.y)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(point.x, point.y)
  }

  function endDraw(e: React.TouchEvent | React.MouseEvent) {
    e.preventDefault()
    setIsDrawing(false)
  }

  function clearCanvas() {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.clearRect(0, 0, canvas.width / window.devicePixelRatio, canvas.height / window.devicePixelRatio)
    setHasSigned(false)
  }

  function handleConfirmar() {
    if (!nombre.trim()) return setError('Escribe el nombre de quien recibe.')
    if (!EMAIL_RE.test(email.trim())) return setError('Escribe un correo válido de quien recibe.')
    if (!fecha) return setError('Selecciona la fecha de entrega.')
    if (fecha > hoy) return setError('La fecha de entrega no puede ser futura.')
    if (proyecto?.fecha_apertura && fecha < proyecto.fecha_apertura)
      return setError('La fecha de entrega no puede ser anterior a la apertura.')
    if (!hasSigned) return setError('Pide al cliente que firme en el recuadro.')
    setError('')
    setConfirmando(true)
  }

  async function handleSave() {
    setConfirmando(false)
    setSaving(true)
    setError('')
    try {
      if (MOCK_MODE) {
        await new Promise(r => setTimeout(r, 800))
      } else {
        const canvas = canvasRef.current!
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(b => b ? resolve(b) : reject(new Error('No se pudo leer la firma')), 'image/png')
        )
        const supabase = createClient()
        const path = `${params.id}/${Date.now()}.png`
        const { error: uploadError } = await supabase.storage.from('firmas').upload(path, blob, { contentType: 'image/png' })
        if (uploadError) throw uploadError

        const { error: firmaError } = await supabase.from('firmas').upsert(
          { proyecto_id: params.id, storage_path: path, firmante: nombre.trim() },
          { onConflict: 'proyecto_id' }
        )
        if (firmaError) throw firmaError

        const { error: updError } = await supabase.from('proyectos').update({
          estatus: 'Entregado',
          autorizo_entrega: nombre.trim(),
          email_cliente: email.trim().toLowerCase(),
          fecha_entrega: fecha,
        }).eq('id', params.id)
        if (updError) throw updError
      }
      router.push(`/proyectos/${params.id}`)
      router.refresh()
    } catch (err: any) {
      setError(err?.message ?? 'Error al guardar. Intenta de nuevo.')
      setSaving(false)
    }
  }

  const header = (
    <div className="bg-navy px-4 pt-5 pb-4">
      <button onClick={() => router.back()} className="flex items-center gap-1.5 text-white/70 py-1 mb-2">
        <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
        <span className="text-sm font-medium">Proyecto</span>
      </button>
      <h1 className="text-white text-[19px] font-extrabold tracking-tight">Entregar proyecto</h1>
      {proyecto && (
        <p className="text-white/50 text-[12px] mt-0.5">
          <span className="font-mono text-primary">{proyecto.numero_cotizacion}</span> · {proyecto.nombre_cliente}
        </p>
      )}
    </div>
  )

  if (loading) {
    return <>{header}<p className="px-4 pt-8 text-center text-fg3 text-sm">Cargando…</p></>
  }

  if (!proyecto) {
    return <>{header}<p className="px-4 pt-8 text-center text-fg3 text-sm">Proyecto no encontrado.</p></>
  }

  if (yaEntregado) {
    return (
      <>
        {header}
        <div className="px-4 pt-8 flex flex-col items-center text-center gap-4">
          <p className="text-[15px] font-bold text-fg">Este proyecto ya fue entregado.</p>
          <p className="text-[13px] text-fg2">La firma y los datos de entrega ya están guardados.</p>
          <button type="button" onClick={() => router.back()} className="btn-secondary w-full">Regresar</button>
        </div>
      </>
    )
  }

  return (
    <>
      {header}
      <div className="px-4 pt-4 pb-6 flex flex-col gap-4">
        <div className="form-group">
          <label className="form-label">Nombre de quien recibe <span className="text-red-400">*</span></label>
          <input
            type="text"
            className="input-field"
            placeholder="Nombre completo"
            value={nombre}
            onChange={e => { setNombre(e.target.value); setError('') }}
            autoComplete="off"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Correo de quien recibe <span className="text-red-400">*</span></label>
          <input
            type="email"
            inputMode="email"
            className="input-field"
            placeholder="correo@empresa.com"
            value={email}
            onChange={e => { setEmail(e.target.value); setError('') }}
            autoComplete="off"
            autoCapitalize="none"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Fecha de entrega <span className="text-red-400">*</span></label>
          <input
            type="date"
            className="input-field"
            value={fecha}
            min={proyecto.fecha_apertura}
            max={hoy}
            onChange={e => { setFecha(e.target.value); setError('') }}
          />
        </div>

        <div className="form-group">
          <div className="flex items-center justify-between mb-2">
            <label className="form-label !mb-0">Firma de quien recibe <span className="text-red-400">*</span></label>
            {hasSigned && (
              <button type="button" onClick={clearCanvas} className="text-[12px] text-fg3 hover:text-red-500 font-semibold transition-colors">
                Borrar
              </button>
            )}
          </div>
          <div className="relative border-2 border-dashed border-c-border rounded-xl bg-white overflow-hidden" style={{ height: '220px' }}>
            <canvas
              ref={canvasRef}
              className="w-full h-full touch-none cursor-crosshair"
              style={{ width: '100%', height: '100%' }}
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={endDraw}
              onMouseLeave={endDraw}
              onTouchStart={startDraw}
              onTouchMove={draw}
              onTouchEnd={endDraw}
            />
            {!hasSigned && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <p className="text-fg3 text-[13px] font-medium">Firmar aquí</p>
              </div>
            )}
            <div className="absolute bottom-10 left-6 right-6 border-b border-c-border pointer-events-none" />
          </div>
        </div>

        {error && (
          <p className="text-red-500 text-sm bg-red-50 rounded-lg py-2.5 px-3.5 border border-red-200">{error}</p>
        )}

        <button type="button" onClick={handleConfirmar} className="btn-primary" disabled={saving}>
          {saving ? 'Guardando entrega…' : 'Confirmar entrega'}
        </button>
        <button type="button" className="btn-ghost" onClick={() => router.back()} disabled={saving}>
          Cancelar
        </button>
      </div>

      {confirmando && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-6">
          <div className="absolute inset-0 bg-black/50" onClick={() => setConfirmando(false)} />
          <div role="dialog" aria-modal="true" className="relative w-full max-w-sm bg-white rounded-2xl p-5 shadow-2xl">
            <p className="text-[16px] font-extrabold text-fg">¿Guardar la entrega?</p>
            <p className="text-[14px] text-fg2 mt-2">
              Al guardar, el proyecto queda como Entregado y ya no se puede modificar la firma ni los datos.
              ¿Estás seguro que deseas guardar?
            </p>
            <div className="grid grid-cols-2 gap-3 mt-5">
              <button type="button" className="btn-secondary" onClick={() => setConfirmando(false)}>
                No
              </button>
              <button type="button" className="btn-primary" onClick={handleSave}>
                Sí
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
