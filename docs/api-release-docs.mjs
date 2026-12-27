import { Comment, CommentTag, ReflectionKind } from 'typedoc'

/** Types that a 1.x release builds LineGraphProps from, but doesn't export. */
export const helperTypes = [
  'BaseLineGraphProps',
  'StaticLineGraphProps',
  'AnimatedLineGraphProps',
]

// 1.x sets these defaults in its components and leaves them out of the doc comments.
const defaults = {
  range: 'Inferred from `points`',
  enableFadeInMask: '`false`',
  enablePanGesture: '`false`',
  panGestureDelay: '`300`',
  SelectionDot: 'The built-in `SelectionDot`',
  enableIndicator: '`false`',
  indicatorPulsating: '`false`',
  horizontalPadding: '`10` with `enableIndicator`, otherwise `0`',
  verticalPadding: 'The value of `lineThickness`',
}

// 1.x has no doc comments on these.
const descriptions = {
  LineGraphProps:
    'Props of `LineGraph`. It also takes the props of a React Native `View`, such as `style`.',
  SelectionDotProps:
    'Props that `LineGraph` passes to your `SelectionDot` component.',
  GraphPoint: 'One point of the graph.',
  SelectionDot:
    'The dot that `LineGraph` draws by default while the user scrubs.',
  CIRCLE_RADIUS: 'Radius of the built-in selection dot, in dp.',
  CIRCLE_RADIUS_MULTIPLIER:
    'Radius of the halo around the built-in selection dot, as a multiple of `CIRCLE_RADIUS`.',
  isActive: 'Whether the user is scrubbing',
  color: "The graph's `color`",
  lineThickness: "The graph's `lineThickness`",
  circleX: 'Horizontal position of the dot on the canvas',
  circleY: 'Vertical position of the dot on the canvas',
  value: "Sets the point's vertical position",
  x: 'Dates at the left and right edges of the graph',
  y: 'Values at the bottom and top edges of the graph',
  date: "Sets the point's horizontal position. Order points from oldest to newest.",
}

/** What the released doc comments leave out or get wrong. */
function getNotes(minor) {
  return {
    panGestureDelay: 'The delay is in milliseconds.',
    ...(minor <= 5 && {
      color:
        'Takes a hex color: `#RGB`, `#RRGGBB` or `#RRGGBBAA`. Other formats throw.',
      gradientFillColors: 'Needs at least two colors.',
      selectionDotShadowColor: 'Has no effect in this version.',
      onGestureEnd: 'Also called once when the graph first renders.',
      checkExactPoints: 'The sampling expects evenly spaced dates.',
    }),
  }
}

/** Complete the doc comments of a 1.x release, whose source can't change anymore. */
export function documentReleasedApi(project) {
  const minor = Number(process.env.API_RELEASE.split('.')[1])
  const notes = getNotes(minor)
  const symbols = project.getReflectionsByKind(
    ReflectionKind.Property |
      ReflectionKind.Interface |
      ReflectionKind.TypeAlias |
      ReflectionKind.Variable |
      ReflectionKind.FunctionOrMethod |
      ReflectionKind.CallSignature,
  )
  for (const symbol of symbols) {
    const { name } = symbol
    const isDocumentedProp =
      symbol.kindOf(ReflectionKind.Property) && symbol.comment
    if (isDocumentedProp) {
      const { summary } = symbol.comment
      summary[0].text = summary[0].text.replace(/^\(Optional\) /, '')
      if (notes[name]) {
        const separator = /[.!?]$/.test(summary.at(-1).text.trimEnd())
          ? ' '
          : '. '
        summary.push(...toParts(`${separator}${notes[name]}`))
      }
      const hasDefault = symbol.comment.getTag('@default')
      if (defaults[name] && !hasDefault)
        symbol.comment.blockTags.push(
          new CommentTag('@default', toParts(defaults[name])),
        )
    } else if (!symbol.comment && descriptions[name]) {
      symbol.comment = new Comment(toParts(descriptions[name]))
    }
  }
}

function toParts(text) {
  return text
    .split(/(`[^`]+`)/)
    .filter(Boolean)
    .map((part) => ({
      kind: part.startsWith('`') ? 'code' : 'text',
      text: part,
    }))
}
