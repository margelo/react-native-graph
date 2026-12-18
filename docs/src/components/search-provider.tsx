'use client'

import { RootProvider } from 'fumadocs-ui/provider/next'
import { usePathname } from 'next/navigation'
import { readVersionPath } from '@/lib/versions'

export function DocsProvider({ children }: { children: React.ReactNode }) {
  const [, section, first] = usePathname().split('/')
  const { version } = readVersionPath(
    (section === 'docs' || section === 'api') && first ? [first] : [],
  )
  return (
    <RootProvider search={{ options: { defaultTag: version.id } }}>
      {children}
    </RootProvider>
  )
}
