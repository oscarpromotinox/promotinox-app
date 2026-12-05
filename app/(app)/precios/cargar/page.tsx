import { redirect } from 'next/navigation'
import { MOCK_MODE } from '@/lib/mock'
import { esLista } from '@/lib/precios'
import CargarPrecios from '@/components/precios/CargarPrecios'

export const dynamic = 'force-dynamic'

export default async function CargarPreciosPage({ searchParams }: { searchParams: { lista?: string } }) {
  if (!MOCK_MODE) {
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    if (profile?.role !== 'administrador') redirect('/precios')
  }

  const lista = esLista(searchParams.lista) ? searchParams.lista : 'materia'
  return <CargarPrecios listaInicial={lista} demo={MOCK_MODE} />
}
