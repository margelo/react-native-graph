import { HomeLayout } from 'fumadocs-ui/layouts/home'
import type { Metadata } from 'next'
import { homeOptions } from '@/lib/layout'
import { absoluteUrl, previewImage, site } from '@/lib/site'

export const metadata: Metadata = {
  title: 'graph for React Native and NitroUI',
  description: site.description,
  alternates: { canonical: '/' },
  openGraph: {
    title: 'graph for React Native and NitroUI',
    description: site.description,
    url: absoluteUrl('/'),
    images: previewImage,
  },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <HomeLayout
      {...homeOptions()}
      className="home-shell"
    >
      {children}
    </HomeLayout>
  )
}
