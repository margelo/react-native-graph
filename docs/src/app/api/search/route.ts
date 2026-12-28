import { createSearchAPI } from 'fumadocs-core/search/server'
import { guideSearchIndex } from '@/lib/source'
import { stableVersion } from '@/lib/versions'

const search = createSearchAPI('advanced', {
  language: 'english',
  indexes: guideSearchIndex,
})

export function GET(request: Request) {
  const url = new URL(request.url)
  if (!url.searchParams.has('tag'))
    url.searchParams.set('tag', stableVersion.id)
  return search.GET(new Request(url, request))
}
