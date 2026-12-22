const workingEdition = {
  description:
    'Generated TypeScript reference for react-native-graph on React Native and nitro-ui-graph on NitroUI.',
  overview: `This reference is generated from the TypeScript source of the graph packages.

On React Native:

- \`react-native-graph\` re-exports \`react-native-graph-skia\`, so both have the same exports.
- \`react-native-graph-skia\` draws the graph with Skia.
- \`react-native-graph-tgfx\` draws the graph with TGFX.

On NitroUI:

- \`nitro-ui-graph\` re-exports \`nitro-ui-graph-tgfx\`, which draws the graph with TGFX.

Start with [LineGraphProps](/api/react-native-graph/props/LineGraphProps) for the props of a graph, or read [Getting started](/docs) to set one up.

`,
  packageIntros: {
    'react-native-graph': `Import \`LineGraph\` or \`MultiLineGraph\` from \`react-native-graph\` to draw a line graph with Skia on React Native. This package re-exports \`react-native-graph-skia\`, so every export below is the same as in [react-native-graph-skia](/api/react-native-graph-skia).

Follow [Install on React Native](/docs/react-native) to set up the graph, and see [Skia](/docs/renderers/skia) for what the renderer needs.
`,
    'react-native-graph-skia': `Import \`LineGraph\` or \`MultiLineGraph\` from \`react-native-graph-skia\` to draw a line graph with Skia on React Native. \`react-native-graph\` re-exports this package, so both imports give you the same components and types.

Follow [Install on React Native](/docs/react-native) to set up the graph, and see [Skia](/docs/renderers/skia) for what the renderer needs.
`,
    'react-native-graph-tgfx': `Import \`LineGraph\` or \`MultiLineGraph\` from \`react-native-graph-tgfx\` to draw a line graph with TGFX on React Native.

Follow [Install on React Native](/docs/react-native) to set up the graph, and see [TGFX](/docs/renderers/tgfx) for what the renderer needs.
`,
    'nitro-ui-graph': `Import \`LineGraph\` or \`MultiLineGraph\` from \`nitro-ui-graph\` to draw a line graph with TGFX on NitroUI. Both need a numeric \`width\` and \`height\`.

Follow [Install on NitroUI](/docs/nitro-ui) to set up the graph.
`,
  },
}

function getArchivedEdition(release) {
  return {
    description: `Generated TypeScript reference for react-native-graph ${release}, which draws line graphs in React Native apps.`,
    overview: `Import \`LineGraph\` from \`react-native-graph\` to draw a line graph. This reference is generated from the TypeScript source of version ${release}.

Start with [LineGraphProps](/api/props/LineGraphProps) for the props of a graph, or read [Using the graph](/docs/using-the-graph) for what each group of props does. To type a range in your code, use \`LineGraphProps['range']\`.

`,
    packageIntros: {},
  }
}

// scripts/refresh-api-archives.mjs sets API_RELEASE, such as 1.6.1, to generate the reference of a released edition.
const release = process.env.API_RELEASE
const text = release ? getArchivedEdition(release) : workingEdition
export const { description, overview } = text

export function addPackageIntro(packageName, contents) {
  const intro = text.packageIntros[packageName]
  if (!intro) return contents

  const heading = `# ${packageName}\n\n`
  if (!contents.includes(heading)) {
    throw new Error(`Missing generated heading for ${packageName}`)
  }

  return contents.replace(heading, `${heading}${intro}\n`)
}
