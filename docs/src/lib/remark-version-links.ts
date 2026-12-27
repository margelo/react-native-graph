import type { Root, RootContent } from 'mdast'
import type { VFile } from 'vfile'
import { versions, versionedHref, workingVersion } from './versions'

/** Scope links before Fumadocs renders the page and exports its Markdown. Code examples keep their original text. */
export function remarkVersionLinks() {
  return (tree: Root, file: VFile) => {
    const path = file.path.replaceAll('\\', '/')
    const match =
      /(?:^|\/)content\/(?:versions\/([^/]+)\/)?(?:docs|api)\//.exec(path)
    if (!match) return

    const version = match[1]
      ? versions.find((item) => item.id === match[1])
      : workingVersion
    if (!version) throw new Error(`Unknown documentation version in ${path}`)
    const scoped = (url: string) => versionedHref(url, version)
    rewriteLinks(tree)

    function rewriteLinks(node: Root | RootContent) {
      if (node.type === 'link' || node.type === 'definition') {
        node.url = scoped(node.url)
      }
      if (
        node.type === 'mdxJsxTextElement' ||
        node.type === 'mdxJsxFlowElement'
      ) {
        for (const attr of node.attributes) {
          if (
            attr.type === 'mdxJsxAttribute' &&
            attr.name === 'href' &&
            typeof attr.value === 'string'
          ) {
            attr.value = scoped(attr.value)
          }
        }
      }
      if ('children' in node) node.children.forEach(rewriteLinks)
    }
  }
}
