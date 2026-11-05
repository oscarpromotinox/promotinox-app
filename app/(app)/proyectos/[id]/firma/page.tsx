'use client'

import { useRef, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { MOCK_MODE, mockProyectos, mockUser } from '@/lib/mock'
import { createClient } from '@/lib/supabase/client'

export default function FirmaPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [hasSigned, setHasSigned] = useState(false)
  const [nombre, setNombre] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Check lock: vendedor + firma ya capturada
  const proyecto = MOCK_MODE ? mockProyectos.find(p => p.id === params.id) : null
  const role = mockUser.role
  const firmaLocked = (proyecto?.firma_capturada ?? false) && role === 'vendedor'

  useEffect(() => {
    if (firmaLocked) return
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
  }, [firmaLocked])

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
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const point = getPoint(e, canvas)
    ctx.beginPath()
    ctx.moveTo(point.x, point.y)
    setIsDrawing(true)
    setHasSigned(true)
  }

  function draw(e: React.TouchEvent | React.MouseEvent) {
    e.preventDefault()
    if (!isDrawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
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
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width / window.devicePixelRatio, canvas.height / window.devicePixelRatio)
    setHasSigned(false)
  }

  async function handleSave() {
    if (!hasSigned) return setError('Pide al cliente que firme en el recuadro.')
    if (!nombre.trim()) return setError('Escribe el nombre de quien firma.')
    setSaving(true)
    setError('')
    try {
      if (MOCK_MODE) {
        await new Promise(r => setTimeout(r, 800))
      } else {
        const canvas = canvasRef.current!
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(b => b ? resolve(b) : reject(new Error('canvas vacío')), 'image/png')
        )
        const path = `${params.id}/${Date.now()}.png`
        const supabase = createClient()
        const { error: uploadError } = await supabase.storage.from('firmas').upload(path, blob, { contentType: 'image/png' })
        if (uploadError) throw uploadError
        const { error: dbError } = await supabase.from('firmas').upsert({
          proyecto_id: params.id,
          storage_path: path,
          firmante: nombre.trim(),
        })
        if (dbError) throw dbError
      }
      router.push(`/proyectos/${params.id}`)
      router.refresh()
    } catch {
      setError('Error al guardar. Intenta de nuevo.')
      setSaving(false)
    }
  }

  // --- Estado bloqueado: vendedor con firma ya capturada ---
  if (firmaLocked) {
    return (
      <>
        <div className="bg-navy px-4 pt-5 pb-4">
          <button onClick={() => router.back()} className="flex items-center gap-1.5 text-white/70 py-1 mb-2">
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            <span className="text-sm font-medium">Proyecto</span>
          </button>
          <h1 className="text-white text-[19px] font-extrabold tracking-tight">Firma del cliente</h1>
        </div>
        <div className="px-4 pt-8 flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
            <svg className="w-8 h-8 text-st-ent" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <p className="text-[17px] font-extrabold text-fg">Firma guardada</p>
            <p className="text-[13px] text-fg2 mt-1">
              La firma de <strong>{proyecto?.autorizo_entrega}</strong> ya fue capturada y no se puede modificar.
            </p>
          </div>
          <button type="button" onClick={() => router.back()} className="btn-secondary mt-4 w-full">
            Regresar al proyecto
          </button>
        </div>
      </>
    )
  }

  // --- Estado normal: capturar firma ---
  return (
    <div className="flex flex-col min-h-[calc(100vh-80px)]">
      <div className="bg-navy px-4 pt-5 pb-4">
        <button onClick={() => router.back()} className="flex items-center gap-1.5 text-white/70 py-1 mb-2">
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
          <span className="text-sm font-medium">Proyecto</span>
        </button>
        <h1 className="text-white text-[19px] font-extrabold tracking-tight">Firma del cliente</h1>
        <p className="text-white/50 text-[12px] mt-0.5">Pide al cliente que firme con el dedo</p>
      </div>

      <div className="px-4 pt-4 pb-6 flex flex-col gap-4 flex-1">
        <div className="form-group">
          <label className="form-label">Nombre de quien firma</label>
          <input
            type="text"
            className="input-field"
            placeholder="Nombre completo"
            value={nombre}
            onChange={e => { setNombre(e.target.value); setError('') }}
            autoComplete="off"
          />
        </div>

        <div className="form-group flex-1">
          <div className="flex items-center justify-between mb-2">
            <label className="form-label !mb-0">Firma</label>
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

        <button type="button" onClick={handleSave} className="btn-primary" disabled={saving}>
          {saving ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Guardando firma...
            </span>
          ) : 'Guardar firma'}
        </button>
        <button type="button" className="btn-ghost" onClick={() => router.back()} disabled={saving}>
          Cancelar
        </button>
      </div>
    </div>
  )
}
