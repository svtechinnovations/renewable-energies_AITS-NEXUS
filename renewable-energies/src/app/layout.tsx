import type { Metadata } from 'next'
import { Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/lib/AuthContext'

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-jakarta',
})

export const metadata: Metadata = {
  title: 'Renewable Energies — Solar & Water Systems',
  description:
    'Premium rooftop solar systems and automatic water softeners for homes, clinics, hotels and farms across AP & Telangana. Free site survey, government subsidy assistance and certified on-site technicians.',
  keywords: [
    'rooftop solar',
    'PM Surya Ghar subsidy',
    'water softener',
    'commercial RO purifier',
    'solar pump controller',
    'Tirupati solar installer',
  ],
  openGraph: {
    title: 'Renewable Energies — Solar & Water Systems',
    description:
      'Cut electricity bills by 90%. Zero limescale on hard water. Trusted by 85+ commercial facilities across AP & Telangana.',
    type: 'website',
    locale: 'en_IN',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
