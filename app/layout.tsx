import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'

const font = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-pjs',
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
})

export const metadata: Metadata = {
  title: 'Promotinox Evidencia',
  description: 'Registro de evidencia fotográfica y firmas',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Evidencia',
    startupImage: '/icon-512.webp',
  },
  icons: {
    apple: '/icon-512.webp',
    icon: '/icon-192.webp',
  },
  applicationName: 'Promotinox Evidencia',
}

export const viewport: Viewport = {
  themeColor: '#081929',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={font.variable}>
      <body className="font-sans">{children}</body>
    </html>
  )
}
