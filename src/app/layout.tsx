import type { Metadata } from 'next'
import './globals.css'

// Browser tab and share previews follow the tenant, so swapping in a client
// doesn't leave someone else's name in the title bar during a demo.
const companyName = process.env.COMPANY_NAME || 'Full Stack Services LLC'

export const metadata: Metadata = {
  title: `${companyName} — HVAC Dashboard`,
  description: `HVAC operations management platform for ${companyName}`,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
