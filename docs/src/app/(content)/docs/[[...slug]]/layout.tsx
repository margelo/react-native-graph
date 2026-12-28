import { VersionLayout } from '@/components/version-layout'

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ slug?: string[] }>
}) {
  const { slug } = await params
  return (
    <VersionLayout
      section="docs"
      path={slug}
    >
      {children}
    </VersionLayout>
  )
}
