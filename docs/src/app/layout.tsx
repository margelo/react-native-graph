import { DocsProvider } from '@/components/search-provider'
import type { Metadata } from 'next'
import { previewImage, site } from '@/lib/site'
import './global.css'

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  applicationName: site.name,
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description,
  icons: { icon: '/favicon.svg' },
  openGraph: {
    type: 'website',
    siteName: site.name,
    title: site.name,
    description: site.description,
    images: previewImage,
  },
  twitter: { card: 'summary_large_image' },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
      <body className="min-h-dvh">
        <DocsProvider>{children}</DocsProvider>
      </body>
    </html>
  )
}
