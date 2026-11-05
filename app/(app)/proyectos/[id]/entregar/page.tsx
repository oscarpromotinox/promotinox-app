'use client'

import { useRef, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { MOCK_MODE, mockProyectos } from '@/lib/mock'
import { createClient } from '@/lib/supabase/client'
import { PREGUNTAS, PREGUNTA_RECOMENDACION, PREGUNTA_COMENTARIOS } from '@/lib/encuesta'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function hoyLocal() {
  return new Date().toLocaleDateString('en-CA')
}

interface ProyectoInfo {
  numero_cotizacion: string
  nombre_cliente: string
  fecha_apertura?: string
  estatus: string
  fotos: number
}

type Paso = 'datos' | 'encuesta' | 'firma' | 'listo'

export default function EntregarPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const hoy = hoyLocal()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [proyecto, setProyecto] = useState<ProyectoInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [paso, setPaso] = useState<Paso>('datos')

  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [fecha, setFecha] = useState(hoy)

  const [respuestas, setRespuestas] = useState<Record<string, string>>({})
  const [recomendacion, setRecomendacion] = useState<number | null>(null)
  const [comentarios, setComentarios] = useState('')
  const [inicioEncuesta, setInicioEncuesta] = useState<string | null>(null)

  const [isDrawing, setIsDrawing] = useState(false)
  const [hasSigned, setHasSigned] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      if (MOCK_MODE) {
        const p = mockProyectos.find(p => p.id === params.id)
        if (p) setProyecto({ numero_cotizacion: p.numero_cotizacion, nombre_cliente: p.nombre_cliente, estatus: p.estatus, fotos: p.fotos_count ?? 0 })
      } else {
        const supabase = createClient()
        const { data } = await supabase
          .from('proyectos')
          .select('numero_cotizacion, nombre_cliente, fecha_apertura, estatus, fotos(id)')
          .eq('id', params.id)
          .single()
        if (data) {
          const { fotos, ...resto } = data as any
          setProyecto({ ...resto, fotos: fotos?.length ?? 0 })
        }
      }
      setLoading(false)
    }
    load()
  }, [params.id])

  const yaEntregado = proyecto?.estatus === 'Entregado'

  useEffect(() => {
    window.scrollTo(0, 0)
    if (paso !== 'firma') return
    setHasSigned(false)
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * window.devicePixelRatio
    canvas.height = rect.height * window.devicePixelRatio
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio)
    ctx.strokeStyle = '#1B2433'
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
  }, [paso])

  // ---------- Paso 1: datos (vendedor) ----------
  function irAEncuesta() {
    if (!nombre.trim()) return setError('Escribe el nombre de quien recibe.')
    if (!EMAIL_RE.test(email.trim())) return setError('Escribe un correo válido de quien recibe.')
    if (!fecha) return setError('Selecciona la fecha de entrega.')
    if (fecha > hoy) return setError('La fecha de entrega no puede ser futura.')
    if (proyecto?.fecha_apertura && fecha < proyecto.fecha_apertura)
      return setError('La fecha de entrega no puede ser anterior a la apertura.')
    setError('')
    if (!inicioEncuesta) setInicioEncuesta(new Date().toISOString())
    setPaso('encuesta')
  }

  // ---------- Paso 2: encuesta (cliente) ----------
  const faltantes = PREGUNTAS.filter(p => !respuestas[p.id]).length + (recomendacion === null ? 1 : 0)

  function irAFirma() {
    if (faltantes > 0) return setError(`Faltan ${faltantes} ${faltantes === 1 ? 'pregunta' : 'preguntas'} por contestar.`)
    setError('')
    setPaso('firma')
  }

  // ---------- Paso 3: firma (cliente) ----------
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
    if (!hasSigned) return setError('Firme en el recuadro para confirmar.')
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

        const { error: rpcError } = await supabase.rpc('entregar_proyecto', {
          p_proyecto_id: params.id,
          p_firmante: nombre.trim(),
          p_email: email.trim(),
          p_fecha: fecha,
          p_firma_path: path,
          p_encuesta: { ...respuestas, recomendacion, comentarios, inicio: inicioEncuesta },
        })
        if (rpcError) throw rpcError
      }
      setPaso('listo')
    } catch (err: any) {
      setError(err?.message ?? 'Error al guardar. Intenta de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  // ---------- Render ----------
  const titulos: Record<Paso, string> = {
    datos: 'Entregar proyecto',
    encuesta: 'Encuesta de satisfacción',
    firma: 'Confirme y firme',
    listo: '¡Gracias!',
  }

  const header = (
    <div className="bg-navy px-4 pt-5 pb-4">
      {paso === 'datos' && (
        <button onClick={() => router.back()} className="flex items-center gap-1.5 text-white/70 py-1 mb-2">
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
          <span className="text-sm font-medium">Proyecto</span>
        </button>
      )}
      {paso !== 'listo' && (
        <p className="text-primary text-[11px] font-bold uppercase tracking-wider">
          Paso {paso === 'datos' ? 1 : paso === 'encuesta' ? 2 : 3} de 3
        </p>
      )}
      <h1 className="text-white text-[19px] font-extrabold tracking-tight">{titulos[paso]}</h1>
      {proyecto && (
        <p className="text-white/50 text-[12px] mt-0.5">
          <span className="font-mono text-primary">{proyecto.numero_cotizacion}</span> · {proyecto.nombre_cliente}
        </p>
      )}
    </div>
  )

  const errorBox = error && (
    <p className="text-red-500 text-sm bg-red-50 rounded-lg py-2.5 px-3.5 border border-red-200">{error}</p>
  )

  if (loading) return <>{header}<p className="px-4 pt-8 text-center text-fg3 text-sm">Cargando…</p></>
  if (!proyecto) return <>{header}<p className="px-4 pt-8 text-center text-fg3 text-sm">Proyecto no encontrado.</p></>

  if (yaEntregado && paso !== 'listo') {
    return (
      <>
        {header}
        <div className="px-4 pt-8 flex flex-col items-center text-center gap-4">
          <p className="text-[15px] font-bold text-fg">Este proyecto ya fue entregado.</p>
          <button type="button" onClick={() => router.back()} className="btn-secondary w-full">Regresar</button>
        </div>
      </>
    )
  }

  // Candado: sin fotos no se puede entregar
  if (proyecto.fotos === 0 && paso !== 'listo') {
    return (
      <>
        {header}
        <div className="px-4 pt-8 flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center">
            <svg className="w-8 h-8 text-amber-600" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <p className="text-[17px] font-extrabold text-fg">Falta evidencia fotográfica</p>
            <p className="text-[13px] text-fg2 mt-1">
              Para marcar el proyecto como Entregado, primero sube fotos del proyecto.
            </p>
            <p className="text-[13px] text-fg2 mt-2">
              Mínimo 1, pero entre más, mejor: diferentes ángulos, de cerca y de lejos, y el área terminada.
            </p>
          </div>
          <button type="button" onClick={() => router.replace(`/proyectos/${params.id}/fotos`)} className="btn-primary w-full mt-2">
            Subir fotos
          </button>
          <button type="button" onClick={() => router.back()} className="btn-ghost w-full justify-center">
            Regresar
          </button>
        </div>
      </>
    )
  }

  // Paso 4: listo
  if (paso === 'listo') {
    return (
      <>
        {header}
        <div className="px-4 pt-10 flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
            <svg className="w-8 h-8 text-st-ent" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <p className="text-[17px] font-extrabold text-fg">Gracias por su tiempo</p>
            <p className="text-[13px] text-fg2 mt-1">La entrega y sus respuestas quedaron registradas.</p>
          </div>
          <button
            type="button"
            onClick={() => { router.replace(`/proyectos/${params.id}`); router.refresh() }}
            className="btn-primary w-full mt-4"
          >
            Regresar al proyecto
          </button>
        </div>
      </>
    )
  }

  // Paso 1: datos
  if (paso === 'datos') {
    return (
      <>
        {header}
        <div className="px-4 pt-4 pb-6 flex flex-col gap-4">
          <div className="flex items-center justify-between bg-white border border-c-border rounded-xl px-4 py-3">
            <span className="text-[13px] text-fg2">Fotos del proyecto</span>
            <span className="flex items-center gap-3">
              <strong className="text-[13px] text-st-ent">{proyecto.fotos} {proyecto.fotos === 1 ? 'foto' : 'fotos'}</strong>
              <button type="button" onClick={() => router.push(`/proyectos/${params.id}/fotos`)} className="text-[12px] font-semibold text-primary">
                Agregar
              </button>
            </span>
          </div>

          <div className="form-group">
            <label className="form-label">Nombre de quien recibe <span className="text-red-400">*</span></label>
            <input type="text" className="input-field" placeholder="Nombre completo" value={nombre}
              onChange={e => { setNombre(e.target.value); setError('') }} autoComplete="off" />
          </div>
          <div className="form-group">
            <label className="form-label">Correo de quien recibe <span className="text-red-400">*</span></label>
            <input type="email" inputMode="email" className="input-field" placeholder="correo@empresa.com" value={email}
              onChange={e => { setEmail(e.target.value); setError('') }} autoComplete="off" autoCapitalize="none" />
          </div>
          <div className="form-group">
            <label className="form-label">Fecha de entrega <span className="text-red-400">*</span></label>
            <input type="date" className="input-field" value={fecha} min={proyecto.fecha_apertura} max={hoy}
              onChange={e => { setFecha(e.target.value); setError('') }} />
          </div>

          <div className="bg-primary-pale border border-primary/20 rounded-xl p-3">
            <p className="text-[13px] text-fg font-medium">
              En el siguiente paso, entrega el celular al cliente para que conteste la encuesta y firme.
            </p>
          </div>

          {errorBox}

          <button type="button" onClick={irAEncuesta} className="btn-primary">Siguiente: encuesta</button>
          <button type="button" className="btn-ghost" onClick={() => router.back()}>Cancelar</button>
        </div>
      </>
    )
  }

  // Paso 2: encuesta
  if (paso === 'encuesta') {
    return (
      <>
        {header}
        <div className="px-4 pt-4 pb-6 flex flex-col gap-4">
          <p className="text-[13px] text-fg2">
            Gracias por elegir Promotinox. Sus respuestas van directo a la dirección de la empresa; su asesor no puede verlas.
          </p>

          {PREGUNTAS.map((p, i) => (
            <div key={p.id} className="card p-4">
              <p className="text-[14px] font-bold text-fg">{i + 1}. {p.texto}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                {p.opciones.map(op => {
                  const sel = respuestas[p.id] === op
                  return (
                    <button
                      key={op}
                      type="button"
                      onClick={() => { setRespuestas(r => ({ ...r, [p.id]: op })); setError('') }}
                      className={`px-3.5 h-10 rounded-full text-[13px] font-semibold border transition-colors
                        ${sel ? 'bg-primary text-white border-primary' : 'bg-white text-fg border-c-border'}`}
                    >
                      {op}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}

          <div className="card p-4">
            <p className="text-[14px] font-bold text-fg">{PREGUNTAS.length + 1}. {PREGUNTA_RECOMENDACION}</p>
            <div className="grid grid-cols-6 gap-1.5 mt-3">
              {Array.from({ length: 11 }, (_, n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => { setRecomendacion(n); setError('') }}
                  className={`h-10 rounded-lg text-[14px] font-bold border transition-colors
                    ${recomendacion === n ? 'bg-primary text-white border-primary' : 'bg-white text-fg border-c-border'}`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-[11px] text-fg3 mt-1.5">
              <span>0 = Nada probable</span><span>10 = Muy probable</span>
            </div>
          </div>

          <div className="card p-4">
            <p className="text-[14px] font-bold text-fg">{PREGUNTAS.length + 2}. {PREGUNTA_COMENTARIOS}</p>
            <textarea className="textarea-field mt-3" rows={3} maxLength={500} value={comentarios}
              onChange={e => setComentarios(e.target.value)} placeholder="Escriba aquí…" />
          </div>

          {errorBox}

          <button type="button" onClick={irAFirma} className="btn-primary">Continuar a firma</button>
          <button type="button" className="btn-ghost" onClick={() => { setError(''); setPaso('datos') }}>
            Regresar
          </button>
        </div>
      </>
    )
  }

  // Paso 3: resumen + firma
  return (
    <>
      {header}
      <div className="px-4 pt-4 pb-6 flex flex-col gap-4">
        <div className="card p-4 flex flex-col gap-2">
          <p className="text-[11px] font-semibold text-fg3 uppercase tracking-wide">Entrega</p>
          <p className="text-[13px] text-fg">Recibe: <strong>{nombre}</strong></p>
          <p className="text-[13px] text-fg">Correo: <strong>{email}</strong></p>
          <p className="text-[13px] text-fg">Fecha: <strong>{new Date(fecha + 'T12:00:00').toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })}</strong></p>
        </div>

        <div className="card p-4 flex flex-col gap-2">
          <p className="text-[11px] font-semibold text-fg3 uppercase tracking-wide">Sus respuestas</p>
          {PREGUNTAS.map((p, i) => (
            <div key={p.id} className="flex justify-between gap-3 text-[13px]">
              <span className="text-fg2">{i + 1}. {p.texto}</span>
              <strong className="text-fg flex-shrink-0">{respuestas[p.id]}</strong>
            </div>
          ))}
          <div className="flex justify-between gap-3 text-[13px]">
            <span className="text-fg2">{PREGUNTAS.length + 1}. Recomendación</span>
            <strong className="text-fg flex-shrink-0">{recomendacion}/10</strong>
          </div>
          {comentarios.trim() && (
            <p className="text-[13px] text-fg2">Comentarios: <span className="text-fg">{comentarios.trim()}</span></p>
          )}
          <button type="button" onClick={() => setPaso('encuesta')} className="text-[12px] text-primary font-semibold self-start mt-1">
            Cambiar respuestas
          </button>
        </div>

        <div className="form-group">
          <div className="flex items-center justify-between mb-2">
            <label className="form-label !mb-0">Firma de quien recibe</label>
            {hasSigned && (
              <button type="button" onClick={clearCanvas} className="text-[12px] text-fg3 hover:text-red-500 font-semibold transition-colors">
                Borrar
              </button>
            )}
          </div>
          <div className="relative border-2 border-dashed border-c-border rounded-xl bg-white overflow-hidden" style={{ height: '200px' }}>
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
                <p className="text-fg3 text-[13px] font-medium">Firme aquí</p>
              </div>
            )}
            <div className="absolute bottom-10 left-6 right-6 border-b border-c-border pointer-events-none" />
          </div>
          <p className="text-[12px] text-fg3 mt-2">
            Con su firma confirma que recibió el proyecto y que estas son sus respuestas.
          </p>
        </div>

        {errorBox}

        <button type="button" onClick={handleConfirmar} className="btn-primary" disabled={saving}>
          {saving ? 'Guardando…' : 'Firmar y confirmar entrega'}
        </button>
      </div>

      {confirmando && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-6">
          <div className="absolute inset-0 bg-black/50" onClick={() => setConfirmando(false)} />
          <div role="dialog" aria-modal="true" className="relative w-full max-w-sm bg-white rounded-2xl p-5 shadow-2xl">
            <p className="text-[16px] font-extrabold text-fg">¿Guardar la entrega?</p>
            <p className="text-[14px] text-fg2 mt-2">
              Al guardar, el proyecto queda como Entregado y ya no se puede modificar la firma, los datos ni las respuestas.
              ¿Está seguro que desea guardar?
            </p>
            <div className="grid grid-cols-2 gap-3 mt-5">
              <button type="button" className="btn-secondary" onClick={() => setConfirmando(false)}>No</button>
              <button type="button" className="btn-primary" onClick={handleSave}>Sí</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
