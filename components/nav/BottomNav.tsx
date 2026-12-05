'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { UserRole } from '@/lib/types'

function IconInicio({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke={active ? '#00AEEF' : '#9AA4B2'} strokeWidth="1.8" className="w-6 h-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9.5z" />
    </svg>
  )
}

function IconProyectos({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill={active ? '#00AEEF' : 'none'} stroke={active ? '#00AEEF' : '#9AA4B2'} strokeWidth="1.8" className="w-6 h-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2" />
    </svg>
  )
}

function IconPrecios({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke={active ? '#00AEEF' : '#9AA4B2'} strokeWidth="1.8" className="w-6 h-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" />
      <circle cx="7.5" cy="7.5" r="1.5" fill={active ? '#00AEEF' : '#9AA4B2'} stroke="none" />
    </svg>
  )
}

function IconNuevo() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" className="w-6 h-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16M4 12h16" />
    </svg>
  )
}

function IconPerfil({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill={active ? '#00AEEF' : 'none'} stroke={active ? '#00AEEF' : '#9AA4B2'} strokeWidth="1.8" className="w-6 h-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 14a7 7 0 0 0-7 7h14a7 7 0 0 0-7-7z" />
    </svg>
  )
}

export default function BottomNav({ role }: { role: UserRole }) {
  const pathname = usePathname()
  const isProyectos = pathname === '/proyectos' || (pathname.startsWith('/proyectos/') && !pathname.endsWith('/nuevo'))
  const isPerfil = pathname === '/perfil'
  const isInicio = pathname === '/inicio'
  const isPrecios = pathname.startsWith('/precios')

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-c-border z-50 pb-safe-bottom">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-4">
        {/* Inicio */}
        <Link href="/inicio" className="flex flex-col items-center gap-0.5 min-w-[56px] py-1">
          <IconInicio active={isInicio} />
          <span className={`text-[10px] font-semibold ${isInicio ? 'text-primary' : 'text-fg3'}`}>
            Inicio
          </span>
        </Link>

        {/* Proyectos */}
        <Link href="/proyectos" className="flex flex-col items-center gap-0.5 min-w-[56px] py-1">
          <IconProyectos active={isProyectos} />
          <span className={`text-[10px] font-semibold ${isProyectos ? 'text-primary' : 'text-fg3'}`}>
            {role === 'administrador' ? 'Proyectos' : 'Mis proyectos'}
          </span>
        </Link>

        {/* Nuevo (botón central destacado) */}
        <Link
          href="/proyectos/nuevo"
          className="flex items-center justify-center w-14 h-14 rounded-full bg-primary shadow-lg shadow-primary/30 -mt-5 active:bg-primary-d transition-colors"
          aria-label="Nuevo proyecto"
        >
          <IconNuevo />
        </Link>

        {/* Precios */}
        <Link href="/precios" className="flex flex-col items-center gap-0.5 min-w-[56px] py-1">
          <IconPrecios active={isPrecios} />
          <span className={`text-[10px] font-semibold ${isPrecios ? 'text-primary' : 'text-fg3'}`}>
            Precios
          </span>
        </Link>

        {/* Perfil */}
        <Link href="/perfil" className="flex flex-col items-center gap-0.5 min-w-[56px] py-1">
          <IconPerfil active={isPerfil} />
          <span className={`text-[10px] font-semibold ${isPerfil ? 'text-primary' : 'text-fg3'}`}>
            Perfil
          </span>
        </Link>
      </div>
    </nav>
  )
}
