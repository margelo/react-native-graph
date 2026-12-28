import { notFound } from 'next/navigation'
import { resolvePage, sectionParams } from '@/lib/source'

type Params = Promise<{ section: string; slug?: string[] }>

export async function GET(_request: Request, { params }: { params: Params }) {
  const { section, slug } = await params
  if (section !== 'docs' && section !== 'api') notFound()
  const { page } = resolvePage(section, slug, 'markdown')

  const markdown = await page.data.getText('processed')
  const description = page.data.description
    ? `${page.data.description}\n\n`
    : ''

  return new Response(`# ${page.data.title}\n\n${description}${markdown}`, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  })
}

export function generateStaticParams() {
  return [
    ...sectionParams('docs').map(({ slug }) => ({ section: 'docs', slug })),
    ...sectionParams('api').map(({ slug }) => ({ section: 'api', slug })),
  ]
}
