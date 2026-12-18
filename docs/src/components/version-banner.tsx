import Link from 'next/link'
import { stableVersion, type DocsVersion } from '@/lib/versions'

export function VersionBanner({ version }: { version: DocsVersion }) {
  if (version.channel !== 'next') return null
  return (
    <aside
      aria-label="Documentation release status"
      className="mb-6 rounded-lg border border-amber-400/60 bg-amber-100 px-5 py-4 text-amber-950 dark:bg-amber-950 dark:text-amber-100"
    >
      <p>
        These docs cover react-native-graph {version.label}, which is not
        released.
      </p>
      <Link
        href="/docs"
        className="mt-2 inline-block font-semibold underline underline-offset-2"
      >
        Read the docs for the released version ({stableVersion.label}).
      </Link>
    </aside>
  )
}
