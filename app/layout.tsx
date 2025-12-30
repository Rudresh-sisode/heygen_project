import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'HeyGen AI Voice Agent',
  description: 'AI Voice Assistant with HeyGen Avatar',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}


