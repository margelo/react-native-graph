import { CalloutDescription } from 'fumadocs-ui/components/callout'
import defaultMdxComponents from 'fumadocs-ui/mdx'
import { MdxCalloutContainer, MdxCalloutTitle } from '@/components/mdx-callout'

export function getMDXComponents(
  components?: Partial<typeof defaultMdxComponents>,
) {
  return {
    ...defaultMdxComponents,
    'callout-root': MdxCalloutContainer,
    'callout-title': MdxCalloutTitle,
    'callout-body': CalloutDescription,
    ...components,
  }
}
