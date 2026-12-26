import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

const output = new URL('../dist/index.html', import.meta.url)
const template = await readFile(output, 'utf8')
const mountPoint = '<div id="root"></div>'
if (!template.includes(mountPoint)) throw new Error('Cannot find the homepage mount point')

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false, watch: null },
  appType: 'custom',
  ssr: { noExternal: ['@material/material-color-utilities'] },
})
try {
  const { renderHomepage, structuredData } = await server.ssrLoadModule('/src/prerender.tsx')
  const jsonLd = JSON.stringify(structuredData).replaceAll('<', '\\u003c')
  const html = template
    .replace(mountPoint, () => `<div id="root">${renderHomepage()}</div>`)
    .replace('</head>', () => `  <script type="application/ld+json">${jsonLd}</script>\n  </head>`)
  await writeFile(output, html)
} finally {
  await server.close()
}
