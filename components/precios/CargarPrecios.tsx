'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  COLUMNAS_PLANTILLA, LISTAS, formatoPrecio, nombreLista, validarPlantilla,
  type ListaPrecios, type PartidaNueva,
} from '@/lib/precios'
import { MonedaBadge } from './ListaPrecios'

type Estado =
  | { paso: 'elegir' }
  | { paso: 'revisar'; archivo: string; partidas: PartidaNueva[]; errores: string[] }
  | { paso: 'subiendo'; archivo: string; partidas: PartidaNueva[] }
  | { paso: 'listo'; n: number }

export default function CargarPrecios({ listaInicial, demo }: { listaInicial: ListaPrecios; demo: boolean }) {
  const router = useRouter()
  const [lista, setLista] = useState<ListaPrecios>(listaInicial)
  const [estado, setEstado] = useState<Estado>({ paso: 'elegir' })
  const [errorSubida, setErrorSubida] = useState('')
  const [confirmar, setConfirmar] = useState(false)

  async function leerArchivo(file: File) {
    setErrorSubida('')
    setConfirmar(false)
    try {
      const XLSX = await import('xlsx')
      const wb = XLSX.read(await file.arrayBuffer())
      const hoja = wb.Sheets['Precios'] ?? wb.Sheets[wb.SheetNames[0]]
      const filas = XLSX.utils.sheet_to_json<Record<string, unknown>>(hoja, { defval: '', raw: false })
      const { partidas, errores } = validarPlantilla(filas)
      setEstado({ paso: 'revisar', archivo: file.name, partidas, errores })
    } catch {
      setEstado({ paso: 'revisar', archivo: file.name, partidas: [], errores: ['No se pudo leer el archivo. Debe ser Excel (.xlsx).'] })
    }
  }

  async function descargarPlantilla() {
    const XLSX = await import('xlsx')
    const ejemplo = [
      ['Lámina pulida 304', 'Lámina pulida 304 cal. 18', "4' x 10'", 'hoja', 187.22, 'USD', '', '', ''],
      ['Cocción', 'Freidora de gas 40 lb', '', 'pieza', 28500, 'MXN', 'Marca', 'Modelo', 'Entrega 2 semanas'],
    ]
    const ws = XLSX.utils.aoa_to_sheet([[...COLUMNAS_PLANTILLA], ...ejemplo])
    ws['!cols'] = [22, 40, 14, 10, 16, 10, 16, 16, 30].map(wch => ({ wch }))
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Precios')
    XLSX.writeFile(wb, 'Plantilla precios Promotinox.xlsx')
  }

  async function publicar() {
    if (estado.paso !== 'revisar') return
    const { archivo, partidas } = estado
    setEstado({ paso: 'subiendo', archivo, partidas })
    setErrorSubida('')
    if (demo) {
      setEstado({ paso: 'listo', n: partidas.length })
      return
    }
    const { createClient } = await import('@/lib/supabase/client')
    const supabase = createClient()
    const { data, error } = await supabase.rpc('reemplazar_lista_precios', {
      p_lista: lista, p_archivo: archivo, p_partidas: partidas,
    })
    if (error) {
      setErrorSubida('No se publicó nada. La lista anterior sigue igual. Detalle: ' + error.message)
      setEstado({ paso: 'revisar', archivo, partidas, errores: [] })
      return
    }
    setEstado({ paso: 'listo', n: Number(data) || partidas.length })
    router.refresh()
  }

  const resumenMonedas = (ps: PartidaNueva[]) => ({
    usd: ps.filter(p => p.moneda === 'USD').length,
    mxn: ps.filter(p => p.moneda === 'MXN').length,
  })

  return (
    <>
      <div className="bg-navy px-4 pt-6 pb-5">
        <Link href={`/precios?lista=${lista}`} className="text-white/60 text-[13px] font-semibold">← Precios</Link>
        <h1 className="text-white text-[22px] font-extrabold tracking-tight leading-tight mt-1">Cargar precios</h1>
        <p className="text-white/50 text-[12px] mt-0.5">Reemplaza la lista completa con la plantilla de Excel</p>
      </div>

      <div className="px-4 pt-4 pb-6 flex flex-col gap-4">
        {estado.paso === 'listo' ? (
          <div className="card p-6 text-center">
            <p className="text-[16px] font-extrabold text-st-ent">Lista publicada</p>
            <p className="text-[13px] text-fg2 mt-1">
              {estado.n} precios en {nombreLista(lista)}. Los vendedores ya los ven.
            </p>
            <Link href={`/precios?lista=${lista}`} className="btn-primary mt-4">Ver lista</Link>
          </div>
        ) : (
          <>
            {/* 1. Lista */}
            <div className="form-group">
              <label className="form-label" htmlFor="lista">1. Lista que vas a reemplazar</label>
              <select
                id="lista"
                className="select-field"
                value={lista}
                onChange={e => { setLista(e.target.value as ListaPrecios); setConfirmar(false) }}
                disabled={estado.paso === 'subiendo'}
              >
                {LISTAS.map(l => <option key={l.id} value={l.id}>{l.nombre}</option>)}
              </select>
            </div>

            {/* 2. Archivo */}
            <div className="form-group">
              <span className="form-label">2. Archivo de Excel (plantilla)</span>
              <label className="btn-secondary cursor-pointer">
                {estado.paso === 'elegir' ? 'Elegir archivo' : 'Elegir otro archivo'}
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  disabled={estado.paso === 'subiendo'}
                  onChange={e => { const f = e.target.files?.[0]; if (f) leerArchivo(f); e.target.value = '' }}
                />
              </label>
              <button type="button" onClick={descargarPlantilla} className="btn-ghost self-start -ml-4">
                Descargar plantilla vacía
              </button>
              <p className="text-[12px] text-fg3">
                Solo se leen estas columnas: {COLUMNAS_PLANTILLA.join(', ')}. Escribe precios de venta SIN IVA. Nunca costos.
              </p>
            </div>

            {/* 3. Revisión */}
            {(estado.paso === 'revisar' || estado.paso === 'subiendo') && (() => {
              const errores = estado.paso === 'revisar' ? estado.errores : []
              const { usd, mxn } = resumenMonedas(estado.partidas)
              return (
                <div className="flex flex-col gap-3">
                  <span className="form-label">3. Revisa antes de publicar</span>
                  <div className="card p-4 flex flex-col gap-1">
                    <p className="text-[13px] text-fg2 truncate">{estado.archivo}</p>
                    <p className="text-[18px] font-extrabold text-fg">{estado.partidas.length} partidas</p>
                    <div className="flex gap-2 flex-wrap mt-1">
                      {usd > 0 && <span className="text-[12px] font-semibold text-st-ins">{usd} en USD</span>}
                      {mxn > 0 && <span className="text-[12px] font-semibold text-st-ent">{mxn} en MXN</span>}
                    </div>
                  </div>

                  {errores.length > 0 && (
                    <div className="card p-4 border-red-300 bg-red-50">
                      <p className="text-[14px] font-bold text-red-700">Corrige el archivo y vuelve a subirlo</p>
                      <ul className="mt-2 flex flex-col gap-1 text-[13px] text-red-700">
                        {errores.slice(0, 15).map(e => <li key={e}>{e}</li>)}
                        {errores.length > 15 && <li>…y {errores.length - 15} más.</li>}
                      </ul>
                    </div>
                  )}

                  {errores.length === 0 && estado.partidas.length > 0 && (
                    <>
                      <div className="card divide-y divide-c-border">
                        {estado.partidas.slice(0, 8).map((p, i) => (
                          <div key={i} className="px-4 py-2.5 flex justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[13px] font-bold text-fg truncate">{p.descripcion}</p>
                              <p className="text-[11px] text-fg3 truncate">{[p.categoria, p.medida].filter(Boolean).join(' · ')}</p>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-[14px] font-extrabold text-fg">{formatoPrecio(p.precio)} {p.moneda}</p>
                              <MonedaBadge moneda={p.moneda} />
                            </div>
                          </div>
                        ))}
                        {estado.partidas.length > 8 && (
                          <p className="px-4 py-2 text-[12px] text-fg3">…y {estado.partidas.length - 8} más</p>
                        )}
                      </div>

                      {errorSubida && <p className="text-[13px] text-red-600 font-semibold">{errorSubida}</p>}

                      {!confirmar ? (
                        <button className="btn-primary" onClick={() => setConfirmar(true)}>
                          Publicar {estado.partidas.length} precios
                        </button>
                      ) : (
                        <div className="card p-4 flex flex-col gap-3 border-amber-300 bg-amber-50">
                          <p className="text-[14px] text-amber-900">
                            Se va a <b>reemplazar toda la lista de {nombreLista(lista)}</b> con {estado.partidas.length} partidas.
                            Confirma que son precios de venta SIN IVA.
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <button className="btn-secondary" onClick={() => setConfirmar(false)} disabled={estado.paso === 'subiendo'}>No</button>
                            <button className="btn-primary" onClick={publicar} disabled={estado.paso === 'subiendo'}>
                              {estado.paso === 'subiendo' ? 'Publicando…' : 'Sí, publicar'}
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )
            })()}
          </>
        )}
      </div>
    </>
  )
}
