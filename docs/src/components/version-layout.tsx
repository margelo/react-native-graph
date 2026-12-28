import { DocsLayout } from 'fumadocs-ui/layouts/docs'
import { HomeLayout } from 'fumadocs-ui/layouts/home'
import { DrawerSections, homeOptions, sidebarOptions } from '@/lib/layout'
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
  const docsUrl = sectionUrl('docs', version)
  const apiUrl = edition.api.getPage([])?.url ?? null
  return (
    <div className="docs-shell flex flex-col">
      <HomeLayout
        {...homeOptions({ docsUrl, apiUrl, selector })}
        className="max-md:hidden"
      />
      <DocsLayout
        {...sidebarOptions(selector)}
        tree={source.pageTree}
        containerProps={
          section === 'api'
            ? {
                className:
                  'api-reference-layout md:[--fd-sidebar-width:19rem]! lg:[--fd-sidebar-width:20rem]!',
              }
            : undefined
        }
        sidebar={{
          collapsible: false,
          banner: (
            <DrawerSections
              section={section}
              docsUrl={docsUrl}
              apiUrl={apiUrl}
            />
          ),
        }}
        themeSwitch={{ enabled: false }}
        searchToggle={{ components: { lg: false } }}
      >
        {children}
      </DocsLayout>
    </div>
  )
}
