import {
  Comment,
  CommentTag,
  DeclarationReflection,
  IntrinsicType,
  ReflectionFlag,
  ReflectionKind,
} from 'typedoc'
import { documentReleasedApi, helperTypes } from './api-release-docs.mjs'

const everyGraph = 'Props for every graph'
const animatedGraph = 'Props with `animated={true}`'
const staticGraph = 'Props without `animated`'

export function getSection(symbol) {
  if (symbol.kindOf(ReflectionKind.Variable)) return 'Constants'
  if (symbol.kindOf(ReflectionKind.Function)) return 'Functions'
  return symbol.name.endsWith('Props') ? 'Props' : 'Types'
}

// Their props types document them, so the reference doesn't list the components.
const components = ['LineGraph', 'MultiLineGraph']

/** Shape a package's symbols for readers: what they import, grouped by what it is for. */
export function shapeApiReference(project) {
  const isRelease = Boolean(process.env.API_RELEASE)
  if (isRelease) documentReleasedApi(project)
  const hidden = isRelease ? [...components, ...helperTypes] : components

  const lineGraphProps = project.children?.find(
    (symbol) => symbol.name === 'LineGraphProps',
  )
  if (lineGraphProps?.type?.type === 'union')
    listVariantProps(project, lineGraphProps)

  for (const symbol of [...(project.children ?? [])]) {
    if (hidden.includes(symbol.name)) project.removeReflection(symbol)
    else setGroup(symbol, getSection(symbol))
  }
}

/** Turn the union of the static and the animated props into one page that lists every prop. */
function listVariantProps(project, alias) {
  const [animatedProps, staticProps] = alias.type.types
    .map(getProps)
    .sort((a, b) => isAnimated(b) - isAnimated(a))
  const staticByName = new Map(staticProps.map((prop) => [prop.name, prop]))
  const animatedNames = new Set(animatedProps.map(({ name }) => name))

  project.removeTypeReflections(alias.type)
  delete alias.type
  alias.kind = ReflectionKind.Interface
  for (const prop of animatedProps) {
    // 1.x accepts a fill on the static graph, but only the animated graph draws it.
    const needsAnimated =
      !staticByName.has(prop.name) ||
      (process.env.API_RELEASE && prop.name === 'gradientFillColors')
    addProp(
      project,
      alias,
      staticByName.get(prop.name) ?? prop,
      needsAnimated ? animatedGraph : everyGraph,
    )
  }
  for (const prop of staticProps) {
    if (!animatedNames.has(prop.name))
      addProp(project, alias, prop, staticGraph)
  }
}

function isAnimated(props) {
  return props.some(
    ({ name, type }) => name === 'animated' && type.value === true,
  )
}

function getProps(type) {
  if (type.type === 'intersection') return type.types.flatMap(getProps)
  if (type.type === 'reflection') return type.declaration.children ?? []
  // A type from a dependency, such as ViewProps, has no reflection.
  const target = type.reflection
  if (!target) return []
  return target.children ?? getProps(target.type)
}

function addProp(project, parent, prop, group) {
  const copy = new DeclarationReflection(
    prop.name,
    ReflectionKind.Property,
    parent,
  )
  copy.type = prop.type
  copy.comment = prop.comment?.clone()
  copy.setFlag(ReflectionFlag.Optional, prop.flags.isOptional)
  if (prop.name === 'animated') {
    const summary =
      'Draws the animated graph, which takes the props that need `animated`. Otherwise, the graph is static.'
    copy.type = new IntrinsicType('boolean')
    copy.comment = new Comment(
      [{ kind: 'text', text: summary }],
      prop.flags.isOptional
        ? [new CommentTag('@default', [{ kind: 'code', text: '`false`' }])]
        : [],
    )
  }
  setGroup(copy, group)
  parent.addChild(copy)
  project.registerReflection(copy, undefined, undefined)
}

function setGroup(reflection, title) {
  // A function keeps its comment on its signature.
  const target = reflection.signatures?.[0] ?? reflection
  target.comment ??= new Comment()
  target.comment.blockTags.push(
    new CommentTag('@group', [{ kind: 'text', text: title }]),
  )
}
