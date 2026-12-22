import type { HomeLayoutProps } from 'fumadocs-ui/layouts/home'
import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared'
import { ThemeSwitch } from 'fumadocs-ui/layouts/shared/slots/theme-switch'
import Image from 'next/image'
import Link from 'next/link'
import { VersionSelect } from '@/components/version-select'
import { sectionUrl, versions, type Section } from '@/lib/versions'
import { site } from '@/lib/site'

const margeloLink = {
  type: 'icon' as const,
  text: 'Margelo',
  label: 'Margelo',
  url: 'https://margelo.com',
  icon: <MargeloIcon />,
  external: true,
}

const homeChoices = versions.map((version) => ({
  url: sectionUrl('docs', version),
  version,
}))

export function homeOptions({
  docsUrl = '/docs',
  apiUrl = '/api',
  selector = (
    <VersionSelect
      current="/docs"
      choices={homeChoices}
    />
  ),
}: {
  docsUrl?: string
  apiUrl?: string | null
  selector?: React.ReactNode
} = {}): HomeLayoutProps {
  return {
    nav: {
      title: <Brand />,
      children: <span className="ms-3 lg:hidden">{selector}</span>,
    },
    links: [
      { text: 'Docs', url: docsUrl, active: 'nested-url' },
      ...(apiUrl
        ? [
            {
              text: 'API Reference',
              url: apiUrl,
              active: 'nested-url' as const,
            },
          ]
        : []),
      { type: 'custom', secondary: true, on: 'nav', children: selector },
      margeloLink,
    ],
    githubUrl: site.repositoryUrl,
  }
}

export function sidebarOptions(selector: React.ReactNode): BaseLayoutProps {
  return {
    nav: {
      title: <Brand className="md:hidden" />,
      children: (
        <div className="flex items-center justify-end gap-1 pe-1 md:hidden">
          {selector}
          <ThemeSwitch />
        </div>
      ),
    },
    // Phones have no top bar, so the drawer shows these. global.css hides them in the desktop sidebar.
    links: [margeloLink],
    githubUrl: site.repositoryUrl,
  }
}

/** Links between the docs and the API reference in the phone drawer, which replaces the top bar. */
export function DrawerSections({
  section,
  docsUrl,
  apiUrl,
}: {
  section: Section
  docsUrl: string
  apiUrl: string | null
}) {
  const links = [
    { text: 'Docs', url: docsUrl, isCurrent: section === 'docs' },
    { text: 'API Reference', url: apiUrl, isCurrent: section === 'api' },
  ]
  return (
    <nav
      aria-label="Sections"
      className="flex gap-5 px-2 md:hidden"
    >
      {links.map(
        ({ text, url, isCurrent }) =>
          url && (
            <Link
              key={text}
              href={url}
              aria-current={isCurrent ? 'true' : undefined}
              className="py-1.5 text-fd-muted-foreground aria-[current=true]:font-medium aria-[current=true]:text-fd-primary"
            >
              {text}
            </Link>
          ),
      )}
    </nav>
  )
}

export function MargeloCallout() {
  return (
    <aside className="margelo-callout">
      <p className="margelo-callout-title">Building something ambitious?</p>
      <p className="margelo-callout-description">
        We help teams ship world-class React Native apps.
      </p>
      <a
        className="margelo-callout-link"
        href="https://margelo.com"
        target="_blank"
        rel="noopener noreferrer"
      >
        Let&apos;s talk <span aria-hidden="true">→</span>
      </a>
    </aside>
  )
}

function Brand({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Image
        src="/react-native-graph-mark.svg"
        alt=""
        width={28}
        height={28}
        priority
      />
      <span className="font-semibold tracking-[-0.045em] text-[1.05rem] max-[28rem]:in-[header]:sr-only">
        {site.name}
      </span>
    </span>
  )
}

function MargeloIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 30 30"
      fill="currentColor"
    >
      <path d="M0 0V30H30L0 0Z" />
      <path d="M30 0V30L19.007 10.9941L30 0Z" />
    </svg>
  )
}
