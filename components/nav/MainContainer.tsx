'use client'

import { usePathname } from 'next/navigation'

export default function MainContainer({ children }: { children: React.ReactNode }) {
  const ancho = usePathname().startsWith('/reportes')
  return (
    <main
      className={`${ancho ? 'max-w-6xl' : 'max-w-lg'} mx-auto`}
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))',
      }}
    >
      {children}
    </main>
  )
}
