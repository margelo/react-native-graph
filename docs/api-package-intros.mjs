const packageIntros = {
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
