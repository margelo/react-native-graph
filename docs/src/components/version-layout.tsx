import { DocsLayout } from 'fumadocs-ui/layouts/docs'
import { HomeLayout } from 'fumadocs-ui/layouts/home'
import { homeOptions, sidebarOptions } from '@/lib/layout'
import { resolvePage, versionChoices } from '@/lib/source'
import { sectionUrl, type Section } from '@/lib/versions'
import { VersionSelect } from './version-select'

export function VersionLayout({
  section,
  path,
  children,
}: {
  section: Section
  path?: string[]
  children: React.ReactNode
}) {
  const { page, source, version, edition } = resolvePage(section, path)
  const selector = (
    <VersionSelect
      current={page.url}
      choices={versionChoices(section, page.slugs)}
    />
  )
  return (
    <div className="docs-shell flex flex-col">
      <HomeLayout
        {...homeOptions({
          docsUrl: sectionUrl('docs', version),
          apiUrl: edition.api.getPage([])?.url ?? null,
          selector,
        })}
        className="max-md:hidden"
      />
      <DocsLayout
        {...sidebarOptions(selector)}
        tree={source.pageTree}
        sidebar={{ collapsible: false }}
        themeSwitch={{ enabled: false }}
        searchToggle={{ components: { lg: false } }}
      >
        {children}
      </DocsLayout>
    </div>
  )
}
