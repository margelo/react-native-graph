// shortcut: the React Native packages don't export the prop types that LineGraphProps combines, so TypeDoc can't list the props. Drop this note once they're exported.
const reactNativePropsNote = `\`LineGraphProps\` combines prop types that the package doesn't export, so this reference doesn't list the props. The [README's Configuration table](https://github.com/margelo/react-native-graph#configuration) lists every prop.`

const workingEdition = {
  description:
    'Generated TypeScript reference for react-native-graph, its Skia and TGFX renderers, and nitro-ui-graph.',
  overview: `react-native-graph draws line graphs from a list of points. This reference is generated from the TypeScript source of its four packages:

- \`react-native-graph\` re-exports \`react-native-graph-skia\`, so 1.x imports keep working.
- \`react-native-graph-skia\` draws the graph with Skia on React Native.
- \`react-native-graph-tgfx\` draws the graph with TGFX on React Native and takes the same props as the Skia renderer.
- \`nitro-ui-graph\` draws the graph with TGFX on NitroUI.

Read [Getting started](/docs) to choose a package, then [Choose a renderer](/docs/renderers) for the differences between Skia and TGFX.

`,
  packageIntros: {
    'react-native-graph': `Import \`LineGraph\` from \`react-native-graph\` to draw a line graph with Skia on React Native. This package re-exports \`react-native-graph-skia\`, the Skia renderer, so every export below is the same as in [react-native-graph-skia](/api/react-native-graph-skia). Apps that import from \`react-native-graph\` 1.x keep the same imports.

Follow [Install on React Native](/docs/react-native) to set up the graph, and see [Skia](/docs/renderers/skia) for what the renderer needs. ${reactNativePropsNote}
`,
    'react-native-graph-skia': `Import \`LineGraph\` from \`react-native-graph-skia\` to draw a line graph with Skia on React Native. \`react-native-graph\` re-exports this package, so both imports give you the same components and types.

Follow [Install on React Native](/docs/react-native) to set up the graph, and see [Skia](/docs/renderers/skia) for what the renderer needs. ${reactNativePropsNote}
`,
    'react-native-graph-tgfx': `Import \`LineGraph\` from \`react-native-graph-tgfx\` to draw a line graph with TGFX on React Native. It takes the same props as the Skia renderer. It needs the New Architecture and a native build, so it doesn't run in Expo Go or on the web. A custom \`SelectionDot\` draws with react-native-tgfx elements, and \`gradientFillColors\` takes react-native-tgfx colors.

Follow [Install on React Native](/docs/react-native) to set up the graph, and see [TGFX](/docs/renderers/tgfx) for what the renderer needs and how it differs from Skia. ${reactNativePropsNote}
`,
    'nitro-ui-graph': `Import \`LineGraph\` from \`nitro-ui-graph\` to draw a line graph with TGFX on NitroUI. It draws a static graph, or morphs the line and the gradient fill to new points with \`animated\`. It has no pan gesture or indicator, and it doesn't show the selection dot. Pass a numeric \`width\` and \`height\`, because NitroUI can't report a view's measured size.

\`LineGraphProps\` also takes the \`style\`, \`composite\` and \`layout\` props of the \`nitro-ui-tgfx\` \`Canvas\`, which draws the graph. All three are optional. This reference is built without \`nitro-ui-tgfx\`, so their types show as \`CanvasProps\` or \`any\`. \`composite\` defaults to \`'texture'\`, because Android's default \`'layer'\` composite doesn't show the graph's transparent background.

Follow [Install on NitroUI](/docs/nitro-ui) to set up the graph.
`,
  },
}

const archivedEditions = {
  '1.5.x': {
    description:
      'Generated TypeScript reference for react-native-graph 1.5, which draws line graphs with Skia on React Native.',
    overview: `Import \`LineGraph\` from \`react-native-graph\` to draw a line graph with Skia on React Native. This reference is generated from the TypeScript source of \`react-native-graph\` 1.5.0, the only package of the 1.5 release.

\`LineGraphProps\` combines prop types that 1.5 doesn't export, so this reference doesn't list the props. [LineGraph props](/docs/props) lists every prop with its type and default. Follow [Getting started](/docs) to install the package and its peer dependencies.

`,
    packageIntros: {},
  },
}

// scripts/refresh-api-archives.mjs sets API_EDITION to generate the reference of a released edition.
const edition = process.env.API_EDITION
const text = edition ? archivedEditions[edition] : workingEdition
if (!text) throw new Error(`No API reference text for ${edition}`)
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
