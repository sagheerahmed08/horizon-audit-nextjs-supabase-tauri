import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Toaster } from '@/components/ui/toaster'
import { Providers } from '@/components/providers'
import { SuppressCssErrors } from '@/components/suppress-css-errors'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'Horizon',
  description: 'Audit Management System',
  generator: 'v0.app',
  icons: {
    icon: '/letter-h.ico',
    shortcut: '/letter-h.ico',
    apple: '/letter-h.ico',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full overflow-hidden">
      <body className={`font-sans antialiased h-full overflow-hidden bg-background`}>
        <SuppressCssErrors />
        <Providers>
        {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  )
}
