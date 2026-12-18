// shortcut: the React Native packages don't export the prop types that LineGraphProps combines, so TypeDoc can't list the props. Drop this note once they're exported.
const reactNativePropsNote = `\`LineGraphProps\` combines prop types that the package doesn't export, so this reference doesn't list the props. The [README's Configuration table](https://github.com/margelo/react-native-graph#configuration) lists every prop.`

const packageIntros = {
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
}

export function addPackageIntro(packageName, contents) {
  const intro = packageIntros[packageName]
  if (!intro) return contents

  const heading = `# ${packageName}\n\n`
  if (!contents.includes(heading)) {
    throw new Error(`Missing generated heading for ${packageName}`)
  }

  return contents.replace(heading, `${heading}${intro}\n`)
}
