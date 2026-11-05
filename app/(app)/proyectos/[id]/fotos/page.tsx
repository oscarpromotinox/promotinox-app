'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { MOCK_MODE } from '@/lib/mock'
import { createClient } from '@/lib/supabase/client'
import type { FotoTipo } from '@/lib/types'

const TIPOS: FotoTipo[] = ['Antes', 'Durante', 'Entrega']

const TIPO_COLOR: Record<FotoTipo, string> = {
  Antes: '#D97706',
  Durante: '#2563EB',
  Entrega: '#059669',
}

const MAX_LADO = 1600

// Reduce la foto a máx. 1600 px por lado en JPEG (~300–500 KB en vez de 3–5 MB)
async function comprimir(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file)
    const escala = Math.min(1, MAX_LADO / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * escala)
    canvas.height = Math.round(bitmap.height * escala)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', 0.8))
    return blob ?? file
  } catch {
    return file
  }
}

interface FotoPendiente {
  file: File
  preview: string
  tipo: FotoTipo
  nota: string
}

export default function FotosPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [fotos, setFotos] = useState<FotoPendiente[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (!files.length) return

    const nuevas: FotoPendiente[] = files.slice(0, 10 - fotos.length).map(file => ({
      file,
      preview: URL.createObjectURL(file),
      tipo: 'Entrega',
      nota: '',
    }))
    setFotos(f => [...f, ...nuevas])
    // Reset so same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function updateFoto(index: number, field: 'tipo' | 'nota', value: string) {
    setFotos(f => f.map((foto, i) =>
      i === index ? { ...foto, [field]: value } : foto
    ))
  }

  function removeFoto(index: number) {
    setFotos(f => {
      const updated = [...f]
      URL.revokeObjectURL(updated[index].preview)
      updated.splice(index, 1)
      return updated
    })
  }

  async function handleSave() {
    if (fotos.length === 0) return setError('Agrega al menos una foto.')
    setSaving(true)
    try {
      if (MOCK_MODE) {
        await new Promise(r => setTimeout(r, 1000))
      } else {
        const supabase = createClient()
        let subidas = 0
        try {
          for (const foto of fotos) {
            const blob = await comprimir(foto.file)
            const path = `${params.id}/${Date.now()}_${Math.random().toString(36).slice(2)}.jpg`
            const { error: uploadError } = await supabase.storage
              .from('fotos')
              .upload(path, blob, { contentType: 'image/jpeg' })
            if (uploadError) throw uploadError
            const { error: dbError } = await supabase.from('fotos').insert({
              proyecto_id: params.id,
              tipo: foto.tipo,
              storage_path: path,
              nota: foto.nota.trim() || null,
            })
            if (dbError) throw dbError
            subidas++
          }
        } catch (err) {
          // Quita de la lista las que sí se guardaron, para no duplicarlas al reintentar
          if (subidas > 0) setFotos(f => f.slice(subidas))
          throw err
        }
      }
      router.push(`/proyectos/${params.id}`)
      router.refresh()
    } catch (err: any) {
      setError(`No se guardaron todas las fotos. Revisa tu señal e intenta de nuevo. (${err?.message ?? 'error'})`)
      setSaving(false)
    }
  }

  return (
    <>
      {/* Header */}
      <div className="bg-navy px-4 pt-5 pb-4">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-white/70 hover:text-white transition-colors py-1 mb-2"
        >
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
          <span className="text-sm font-medium">Proyecto</span>
        </button>
        <h1 className="text-white text-[19px] font-extrabold tracking-tight">Subir fotos</h1>
        <p className="text-white/50 text-[12px] mt-0.5">Hasta 10 fotos por carga · Antes, Durante o Entrega</p>
      </div>

      <div className="px-4 pt-4 pb-6 flex flex-col gap-4">
        <div className="bg-primary-pale border border-primary/20 rounded-xl p-3">
          <p className="text-[13px] text-fg font-medium">
            Mínimo 1 foto, pero entre más, mejor: diferentes ángulos, de cerca y de lejos, y el área terminada.
          </p>
        </div>

        {/* Add photo button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={fotos.length >= 10}
          className="flex items-center justify-center gap-2 w-full border-2 border-dashed border-c-border rounded-xl py-6 text-fg2 hover:border-primary hover:text-primary transition-colors disabled:opacity-40"
        >
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16M4 12h16" />
          </svg>
          <span className="font-semibold text-[14px]">
            {fotos.length === 0 ? 'Tomar o elegir fotos' : `Agregar más (${fotos.length}/10)`}
          </span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Photo list */}
        {fotos.length > 0 && (
          <div className="flex flex-col gap-3">
            {fotos.map((foto, index) => (
              <div key={index} className="card overflow-hidden">
                <div className="flex gap-3 p-3">
                  {/* Thumbnail */}
                  <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100">
                    <img src={foto.preview} alt="" className="w-full h-full object-cover" />
                  </div>

                  {/* Controls */}
                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    {/* Tipo selector */}
                    <div className="flex gap-1.5">
                      {TIPOS.map(tipo => (
                        <button
                          key={tipo}
                          type="button"
                          onClick={() => updateFoto(index, 'tipo', tipo)}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full border transition-all
                            ${foto.tipo === tipo
                              ? 'text-white border-transparent'
                              : 'text-fg3 border-c-border bg-white'
                            }`}
                          style={foto.tipo === tipo ? { backgroundColor: TIPO_COLOR[tipo], borderColor: TIPO_COLOR[tipo] } : {}}
                        >
                          {tipo}
                        </button>
                      ))}
                    </div>

                    {/* Nota */}
                    <input
                      type="text"
                      placeholder="Nota opcional..."
                      className="input-field text-[13px] py-1.5"
                      value={foto.nota}
                      onChange={e => updateFoto(index, 'nota', e.target.value)}
                      maxLength={100}
                    />
                  </div>

                  {/* Remove */}
                  <button
                    type="button"
                    onClick={() => removeFoto(index)}
                    className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-full text-fg3 hover:text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <p className="text-red-500 text-sm bg-red-50 rounded-lg py-2.5 px-3.5 border border-red-200">
            {error}
          </p>
        )}

        {fotos.length > 0 && (
          <>
            <button
              type="button"
              onClick={handleSave}
              className="btn-primary"
              disabled={saving}
            >
              {saving ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Guardando {fotos.length} {fotos.length === 1 ? 'foto' : 'fotos'}...
                </span>
              ) : `Guardar ${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}`}
            </button>
            <button type="button" className="btn-ghost" onClick={() => router.back()} disabled={saving}>
              Cancelar
            </button>
          </>
        )}
      </div>
    </>
  )
}
