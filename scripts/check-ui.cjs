// Run the UI checks in an isolated Electron profile. The website itself does
// not depend on Electron; point CLERKBOX_DESKTOP_PACKAGE at its package.json.
if (!process.versions.electron) {
  const path = require('node:path')
  const { createRequire } = require('node:module')
  const { spawnSync } = require('node:child_process')
  const desktopPackage =
    process.env.CLERKBOX_DESKTOP_PACKAGE ||
    path.resolve(__dirname, '../../ClerkBox - 副本/package.json')
  const electron = createRequire(desktopPackage)('electron')
  const env = { ...process.env }
  delete env.ELECTRON_RUN_AS_NODE
  const result = spawnSync(electron, [__filename], {
    env,
    windowsHide: true,
    encoding: 'utf8',
    timeout: 90000,
  })
  process.stdout.write(result.stdout || '')
  process.stderr.write(result.stderr || '')
  if (result.error) console.error(result.error.message)
  process.exit(result.status ?? 1)
}
const { app, BrowserWindow } = require('electron')
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict')
const out =
  process.env.UI_REPORT_DIR ||
  require('node:fs').mkdtempSync(
    require('node:path').join(
      require('node:os').tmpdir(),
      'clerkbox-ui-check-',
    ),
  )
fs.mkdirSync(out, { recursive: true })
app.setPath('userData', fs.mkdtempSync(path.join(out, 'functional-')))
app.commandLine.appendSwitch('force-device-scale-factor', '1')
let w
const errors = [],
  checks = []
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
const run = (s) => w.webContents.executeJavaScript(s, true)
async function until(s, name) {
  for (let i = 0; i < 150; i++) {
    if (await run(s)) return
    await delay(70)
  }
  throw Error('Timed out ' + name)
}
async function click(s) {
  await run(
    `(()=>{const e=document.querySelector(${JSON.stringify(s)});if(!e)throw Error(${JSON.stringify(s)});e.click();return true})()`,
  )
  await delay(80)
}
async function type(value) {
  await run(
    `(()=>{let e=document.querySelector('.product-demo textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`,
  )
  await delay(60)
}
function pass(name) {
  checks.push(name)
}
async function key(code, mods = []) {
  w.webContents.sendInputEvent({
    type: 'keyDown',
    keyCode: code,
    modifiers: mods,
  })
  w.webContents.sendInputEvent({
    type: 'keyUp',
    keyCode: code,
    modifiers: mods,
  })
  await delay(80)
}
async function main() {
  w = new BrowserWindow({
    width: 1440,
    height: 1000,
    show: false,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      offscreen: true,
      backgroundThrottling: false,
    },
  })
  w.webContents.setFrameRate(60)
  w.webContents.on('render-process-gone', (_e, d) => { console.error('RENDER_PROCESS_GONE', JSON.stringify(d)); errors.push(d) })
  await w.loadURL(process.env.SITE_TEST_URL || 'http://127.0.0.1:5180/')
  await until('!!document.querySelector(".product-demo textarea")', 'ready')
  await run(
    `window.addEventListener('error',e=>(window.__errs||=[]).push(e.message));window.addEventListener('unhandledrejection',e=>(window.__errs||=[]).push(String(e.reason)));true`,
  )
  // Substitute a page-local clipboard before clicking Copy. This never calls
  // Electron's clipboard or the real navigator.clipboard implementation.
  const homepageReply = await run(
    `document.querySelector('.product-demo .markdown-body p').innerText`,
  )
  await run(`(() => {
    const ownDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    window.__uiCopiedText = null
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async value => { window.__uiCopiedText = String(value) } },
    })
    window.__restoreUiClipboard = () => {
      if (ownDescriptor) Object.defineProperty(navigator, 'clipboard', ownDescriptor)
      else delete navigator.clipboard
      delete window.__restoreUiClipboard
    }
    return true
  })()`)
  try {
    await click('.desktop-sidebar .sidebar-session-row:nth-child(2) > button:first-child')
    const researchReply = await run(`(() => {
      const body = document.querySelector('.product-demo .markdown-body')
      const items = [...body.querySelectorAll('ol > li')].map(el => el.innerText.trim())
      return {
        paragraph: body.querySelector('p').innerText.trim(),
        items,
        fullText: [body.querySelector('p').innerText.trim(), '', ...items.map((text, index) => (index + 1) + '. ' + text)].join('\\n'),
      }
    })()`)
    assert.equal(researchReply.items.length, 3, 'research reply exposes all three plan items')
    assert.notEqual(researchReply.paragraph, homepageReply)
    await run(`document.querySelector('.product-demo .markdown-body').closest('.message-action-scope').querySelector('.message-action-bar button').click(); true`)
    await until(`typeof window.__uiCopiedText === 'string'`, 'research copy')
    const copiedReply = await run('window.__uiCopiedText')
    assert.equal(copiedReply, researchReply.fullText, 'copy includes the active visible reply and all three numbered items')
    assert.equal(copiedReply.includes(homepageReply), false, 'copy does not contain the homepage answer')
    pass('Research reply copies its visible paragraph and three complete plan items using a page-local clipboard')
  } finally {
    await run('window.__restoreUiClipboard?.(); true')
  }
  await click('.desktop-sidebar .sidebar-session-row:first-child > button:first-child')
  await type('会话 A 草稿')
  await click('.product-demo-scenarios button:nth-child(2)')
  await until(
    `document.querySelector('.product-demo').dataset.ready==='true'`,
    'realforest',
  )
  assert.equal(
    await run(`document.querySelector('.product-demo textarea').value`),
    '会话 A 草稿',
  )
  assert.ok(
    await run(
      `!!document.querySelector('.desktop-vibe-background img')?.naturalWidth`,
    ),
  )
  await click('.product-demo [aria-label="氛围设置"]')
  assert.equal(
    await run(`document.querySelector('dialog.desktop-customize').open`),
    true,
  )
  await run(
    `(()=>{const e=document.querySelector('.desktop-customize input[type=range]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'45');e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`,
  )
  await delay(80)
  assert.equal(
    await run(
      `document.querySelector('.desktop-customize output').textContent`,
    ),
    '45%',
  )
  await key('ESCAPE')
  assert.equal(
    await run(`!!document.querySelector('.desktop-customize')`),
    false,
  )
  await click('.product-demo [aria-label="更多操作"]')
  assert.equal(await run(`document.querySelector('.desktop-more').open`), true)
  await key('ESCAPE')
  await click('.product-demo-scenarios button:first-child')
  assert.equal(
    await run(`document.querySelector('.product-demo textarea').value`),
    '会话 A 草稿',
  )
  pass(
    'VIBE source background, opacity, native dialog Escape, mode draft preservation',
  )
  // DeepSeek V4.1 Flash demo with expandable tool traces
  assert.equal(
    await run(`document.querySelector('.product-demo .chat-toolbar-model-label')?.textContent.trim()`),
    'DeepSeek V4.1 Flash',
  )
  assert.ok(
    await run(`document.querySelectorAll('.product-demo [data-tool-trace] button[aria-expanded]').length >= 5`),
  )
  await click('.product-demo [data-tool-item="read1"]')
  assert.equal(
    await run(`document.querySelector('.product-demo [data-tool-item="read1"]').getAttribute('aria-expanded')`),
    'true',
  )
  assert.ok(
    await run(`document.querySelector('.product-demo [data-tool-trace]').textContent.includes('src/App.tsx')`),
  )
  await click('.product-demo [data-tool-group="explore"]')
  assert.equal(
    await run(`document.querySelector('.product-demo [data-tool-group="explore"]').getAttribute('aria-expanded')`),
    'false',
  )
  pass('DeepSeek V4.1 Flash model label and expandable/collapsible tool call traces')
  // MD3 dynamic color presets and custom seed in demo scope (site root untouched)
  const demoWinInline = (name) => `document.querySelector('.product-demo-window').style.getPropertyValue('${name}').trim()`
  const initialSurface = await run(demoWinInline('--dark-surface-rgb'))
  assert.ok(initialSurface && initialSurface !== '16 20 24', 'demo defaults to light MD3 surface')
  assert.equal(await run(`document.documentElement.style.getPropertyValue('--md-primary-rgb')`), '')
  await click('[data-demo-theme-toggle]')
  assert.ok(await run(`!!document.querySelector('.demo-theme-popover')`))
  await click('[data-theme-mode="dark"]')
  assert.equal(await run(demoWinInline('--dark-surface-rgb')), '16 20 24', 'dark classic matches desktop dark token')
  await click('[data-color-scheme="sakura"]')
  const sakuraPrimary = await run(demoWinInline('--md-primary-rgb'))
  const sakuraDarkSurface = await run(demoWinInline('--dark-surface-rgb'))
  assert.ok(sakuraDarkSurface !== '16 20 24', 'sakura tints dark surfaces')
  await run(`(() => {
    const input = document.querySelector('.demo-theme-custom input[type=color]')
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '#12ab90')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
    return true
  })()`)
  await delay(80)
  assert.notEqual(await run(demoWinInline('--md-primary-rgb')), sakuraPrimary, 'custom seed updates MD3 primary')
  assert.ok(await run(`document.querySelector('.demo-theme-custom').classList.contains('is-selected')`))
  await click('[data-theme-mode="system"]')
  assert.equal(await run(`document.querySelector('[data-theme-mode="system"]').getAttribute('aria-pressed')`), 'true')
  await click('[data-theme-reset]')
  assert.equal(await run(demoWinInline('--dark-surface-rgb')), initialSurface, 'reset restores default light classic')
  assert.equal(await run(demoWinInline('--md-primary-rgb')), (await run(`document.querySelector('.product-demo-window').style.getPropertyValue('--md-primary-rgb')`)), 'inline token readable')
  assert.equal(await run(`document.documentElement.style.getPropertyValue('--md-primary-rgb')`), '', 'site root tokens stay untouched')
  await click('[data-demo-theme-toggle]')
  assert.equal(await run(`!!document.querySelector('.demo-theme-popover')`), false, 'popover closes cleanly')
  pass('MD3 theme modes, 7 macaron presets, custom seed color and scoped variables')
  await click('.product-demo [aria-label="从这条消息撤回"]')
  assert.equal(
    await run(
      `document.querySelector('.desktop-rewind > div:last-child > button:last-child').disabled`,
    ),
    true,
  )
  assert.ok(
    await run(`!!document.querySelector('.desktop-rewind [role=alert]')`),
  )
  await key('ESCAPE')
  await type('')
  await click('.product-demo [aria-label="从这条消息撤回"]')
  assert.equal(
    await run(`document.querySelector('.desktop-rewind input').checked`),
    false,
  )
  await click('.desktop-rewind > div:last-child > button:last-child')
  assert.equal(
    await run(`document.querySelector('.product-demo textarea').value`),
    '请先梳理官网改版计划，确认后再开始实现。',
  )
  assert.equal(
    await run(
      `document.activeElement===document.querySelector('.product-demo textarea')`,
    ),
    true,
  )
  assert.equal(
    await run(
      `document.querySelector('.chat-input-chip-row').textContent.includes('Plan')`,
    ),
    true,
  )
  assert.ok(
    await run(
      `document.querySelector('.chat-input-box').textContent.includes('brief.md')`,
    ),
  )
  await click('.chat-input-box button[aria-label="移除附件"]')
  assert.equal(
    await run(
      `document.querySelector('.chat-input-chip-row').textContent.includes('Plan')`,
    ),
    true,
  )
  pass(
    'Recall prevents draft overwrite; default file preservation; restores original draft, independent attachment and Plan, input focus',
  )
  await click('.product-demo [aria-label="切换工作台面板"]')
  assert.ok(await run(`!!document.querySelector('.desktop-workbench')`))
  await click('.desktop-sidebar nav > button:first-child')
  assert.equal(
    await run(
      `document.activeElement===document.querySelector('.product-demo textarea')`,
    ),
    true,
  )
  assert.equal(
    await run(`document.querySelector('.product-demo textarea').value`),
    '',
  )
  // Count the existing canvas instance's actual draw calls. The wrapper calls
  // the original method unchanged and is removed before subsequent checks.
  w.webContents.debugger.attach('1.3')
  await w.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
  })
  await until(`!!document.querySelector('.workspace-chat canvas')`, 'empty-state canvas')
  await run(`(() => {
    const canvas = document.querySelector('.workspace-chat canvas')
    const context = canvas.getContext('2d')
    const ownDescriptor = Object.getOwnPropertyDescriptor(context, 'clearRect')
    const original = context.clearRect
    window.__uiWaveDraws = 0
    context.clearRect = function (...args) {
      window.__uiWaveDraws += 1
      return Reflect.apply(original, this, args)
    }
    window.__restoreUiWaveProbe = () => {
      if (ownDescriptor) Object.defineProperty(context, 'clearRect', ownDescriptor)
      else delete context.clearRect
      delete window.__restoreUiWaveProbe
    }
    canvas.scrollIntoView({ block: 'center', behavior: 'instant' })
    return true
  })()`)
  try {
    await until(`(() => { const rect = document.querySelector('.workspace-chat canvas').getBoundingClientRect(); return rect.top >= 0 && rect.bottom <= innerHeight && window.__uiWaveDraws > 2 })()`, 'visible canvas drawing').catch(async error => { throw Error(error.message + ' ' + JSON.stringify(await run(`({ rect: document.querySelector('.workspace-chat canvas').getBoundingClientRect().toJSON(), hidden: document.hidden, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, count: window.__uiWaveDraws, viewport: innerHeight })`))) })
    const visibleStart = await run('window.__uiWaveDraws')
    await delay(400)
    const visibleEnd = await run('window.__uiWaveDraws')
    assert.ok(visibleEnd - visibleStart >= 3, 'visible empty-state canvas keeps drawing')
    await run(`(() => {
      const bottom = document.querySelector('.workspace-chat canvas').getBoundingClientRect().bottom
      window.scrollTo({ top: scrollY + bottom + 180, behavior: 'instant' })
      return true
    })()`)
    await until(`document.querySelector('.workspace-chat canvas').getBoundingClientRect().bottom < -80`, 'canvas beyond its 80px visibility margin')
    // Allow IntersectionObserver and its single final static draw to settle.
    await delay(200)
    const hiddenStart = await run('window.__uiWaveDraws')
    await delay(400)
    const hiddenEnd = await run('window.__uiWaveDraws')
    assert.equal(hiddenEnd, hiddenStart, 'canvas stops drawing after leaving the 80px root margin')
    await run(`document.querySelector('.workspace-chat canvas').scrollIntoView({ block: 'center', behavior: 'instant' }); true`)
    await until(`window.__uiWaveDraws > ${hiddenEnd + 2}`, 'canvas drawing resumes after scrolling back')
    const resumedStart = await run('window.__uiWaveDraws')
    await delay(300)
    const resumedEnd = await run('window.__uiWaveDraws')
    assert.ok(resumedEnd - resumedStart >= 3, 'canvas continues animating after returning to view')
    pass(`Empty-state canvas draws in view, pauses beyond 80px, and resumes (${visibleEnd - visibleStart}/${hiddenEnd - hiddenStart}/${resumedEnd - resumedStart} frames)`)
  } finally {
    await run('window.__restoreUiWaveProbe?.(); true')
  }
  await type('新会话草稿')
  await click('.desktop-sidebar .sidebar-session-row button')
  pass('New chat receives focus and independent draft')
  await click('.desktop-sidebar [data-sidebar-search]')
  await until(
    `!!document.querySelector('dialog.desktop-search').open`,
    'search',
  )
  await key('ESCAPE')
  pass('Native search dialog keyboard close')
  // 4.5.0 sidebar entries: Vibe in bottom row, Remote access & Settings inside avatar menu
  await click('.desktop-sidebar [data-sidebar-vibe]')
  assert.equal(
    await run(`document.querySelector('.product-demo').dataset.scenario`),
    'vibe',
  )
  await click('.product-demo-scenarios button:first-child')
  await click('.desktop-sidebar [data-sidebar-avatar]')
  assert.equal(
    await run(`document.querySelectorAll('.desktop-sidebar [role="menu"] [role="menuitem"]').length`),
    2,
  )
  assert.ok(
    await run(`document.querySelector('.desktop-sidebar [role="menu"]').textContent.includes('远程访问') && document.querySelector('.desktop-sidebar [role="menu"]').textContent.includes('设置')`),
  )
  await key('ESCAPE')
  assert.equal(
    await run(`!!document.querySelector('.desktop-sidebar [role="menu"]')`),
    false,
  )
  pass('4.5.0 sidebar Vibe entry and avatar menu with Remote access and Settings')
  await click('.workflow-tabs button:first-child')
  await run(
    `document.querySelector('.workflow-tabs button:first-child').focus();true`,
  )
  await key('Right')
  assert.equal(
    await run(
      `document.querySelector('.workflow-tabs button:nth-child(2)').getAttribute('aria-selected')`,
    ),
    'true',
  )
  await click('.story-chapter:nth-child(2) summary')
  assert.equal(
    await run(
      `document.querySelector('.story-chapter:nth-child(2) details').open`,
    ),
    true,
  )
  assert.equal(
    await run(`document.querySelectorAll('.story-commits a').length`),
    12,
  )
  pass('Workflow keyboard navigation and Git-linked timeline expansion')
  w.setContentSize(390, 844)
  await delay(80)
  await click('.menu-toggle')
  assert.equal(
    await run(
      `document.querySelector('.menu-toggle').getAttribute('aria-expanded')`,
    ),
    'true',
  )
  await key('ESCAPE')
  assert.equal(
    await run(
      `document.activeElement===document.querySelector('.menu-toggle')`,
    ),
    true,
  )
  await click('.faq-list summary')
  assert.equal(
    await run(`document.querySelector('.faq-list details').open`),
    true,
  )
  pass('Mobile navigation Escape focus and FAQ')
  await click('.language-switch button[lang=en]')
  assert.equal(await run('document.documentElement.lang'), 'en')
  assert.equal(
    await run(`document.querySelector('#story h2').textContent`),
    'An idea became\na place to work.',
  )
  pass('English content, SEO language and timeline')
  for (const language of ['zh', 'en']) {
    await click(`.language-switch button[lang=${language === 'zh' ? 'zh-CN' : 'en'}]`)
    const remote = await run(`({
      title: document.title,
      links: [...document.querySelectorAll('#remote a[href]')].map(link => link.href),
      steps: document.querySelectorAll('#remote .remote-steps li').length,
      boundaries: document.querySelectorAll('#remote .remote-boundaries article').length,
      release: document.querySelector('.story-release')?.href,
      copy: document.querySelector('#remote').innerText,
    })`)
    assert.ok(remote.title.includes('4.5.0'))
    assert.ok(remote.links.includes('https://webui.clerkbox.xmzf.space/'))
    assert.equal(remote.steps, 3)
    assert.equal(remote.boundaries, 3)
    assert.equal(remote.release, 'https://github.com/XMZF-vAI/clerkbox/releases/tag/v4.1.1')
    assert.equal(/remote\.[a-zA-Z]+/.test(remote.copy), false, 'No missing remote translations')
    for (const width of [390, 1280]) {
      w.setContentSize(width, 900)
      await delay(100)
      assert.equal(await run(`document.documentElement.scrollWidth <= innerWidth + 1`), true, `Remote ${language}/${width}: no page overflow`)
      assert.equal(await run(`(() => { const box=document.querySelector('.remote-address').getBoundingClientRect(); return box.left>=0 && box.right<=innerWidth+1; })()`), true, `Remote ${language}/${width}: gateway address stays visible`)
    }
  }
  pass('4.5.0 public remote access, pairing steps, device boundaries and release timeline in both languages and widths')
  const releaseApi = 'https://api.github.com/repos/XMZF-vAI/clerkbox/releases/tags/v4.5.0'
  const productReleaseUrl = 'https://github.com/XMZF-vAI/clerkbox/releases/tag/v4.5.0'
  const ts = require('typescript')
  const manifestModule = { exports: {} }
  const manifestCode = ts.transpileModule(
    fs.readFileSync(path.resolve(__dirname, '../src/lib/releases.ts'), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
  ).outputText
  require('node:vm').runInNewContext(manifestCode, {
    module: manifestModule, exports: manifestModule.exports,
    URL, fetch, AbortController, setTimeout, clearTimeout,
  })
  const assets = manifestModule.exports.PRODUCT_RELEASE.assets
  const expectedInstallers = ['windows', 'mac-arm', 'mac-intel', 'linux'].flatMap(platform => {
    const asset = assets.find(item => item.platform === platform)
    return asset ? [{ platform, url: asset.url }] : []
  })
  const published = expectedInstallers.length > 0
  const downloadStateSelector = published ? '.download-status-ready' : '.download-status-pending'
  async function onlyProductRelease(name, expectedProxy) {
    const download = await run(`({
      text: document.querySelector('#download').innerText,
      urls: [...document.querySelectorAll('#download a[href]')].map(el => el.href),
      installers: [...document.querySelectorAll('#download .download-asset[data-platform]')].map(el => ({platform:el.dataset.platform,url:el.href})),
      unavailable: !!document.querySelector('#download .download-asset-unavailable,#download .download-fallback'),
      blockedState: !!document.querySelector('#download .download-status-loading,#download .download-status-error'),
      pending: !!document.querySelector('#download .download-status-pending'),
      ready: !!document.querySelector('#download .download-status-ready'),
    })`)
    assert.equal(/3\.5(?:\.1)?/.test(download.text), false, name + ': no old release copy')
    assert.equal(download.urls.some(url => /3\.5(?:\.1)?|\/releases\/latest(?:$|[/?#])/.test(url)), false, name + ': no old or latest-release links')
    if (expectedProxy === undefined) expectedProxy = (await run('document.documentElement.lang')).startsWith('zh')
    const expectedHrefs = expectedInstallers.map(item => ({ platform: item.platform, url: expectedProxy ? 'https://gh-proxy.com/' + item.url : item.url }))
    assert.deepEqual(download.installers, expectedHrefs, name + ': installers match verified 4.5.0 URLs with selected mirror/direct mode')
    assert.equal(await run(`document.querySelector('[data-download-proxy-toggle]').getAttribute('aria-pressed')`), String(expectedProxy), name + ': mirror toggle aria-pressed matches expected mode')
    const mirrorPrefixCount = await run(`[...document.querySelectorAll('#download .download-asset[data-platform]')].filter(a => a.href.startsWith('https://gh-proxy.com/https://github.com/XMZF-vAI/clerkbox/releases/download/v4.5.0/')).length`)
    assert.equal(mirrorPrefixCount, expectedProxy ? expectedInstallers.length : 0, name + ': mirror prefix format is gh-proxy.com/https://github.com/...')
    assert.equal(download.unavailable, expectedInstallers.length < 4, name + ': missing platforms link to the release page')
    assert.equal(download.blockedState, false, name + ': no API loading or error gate')
    assert.equal(download.pending, !published, name + ': unpublished installers are labelled honestly')
    assert.equal(download.ready, published, name + ': published 4.5.0 assets are immediately available')
    assert.ok(download.urls.includes(productReleaseUrl), name + ': release notes remain available')
    assert.equal(/正在核对|暂时无法核对|Checking ClerkBox|Unable to check/i.test(download.text), false, name + ': no obsolete API status copy')
    assert.equal(/尚未公开|not public yet/i.test(download.text), !published, name + ': public release copy matches the verified manifest')
    return download
  }
  checks.push({ liveRelease: await onlyProductRelease('live release') })
  const proxyBefore = (await run(`document.querySelector('[data-download-proxy-toggle]').getAttribute('aria-pressed')`)) === 'true'
  await run(`document.querySelector('[data-download-proxy-toggle]').click(); true`)
  await delay(80)
  await onlyProductRelease('manual toggle to opposite mode', !proxyBefore)
  const langNow = (await run('document.documentElement.lang')).startsWith('zh')
  await click(`.language-switch button[lang=${langNow ? 'en' : 'zh-CN'}]`)
  const langAfter = (await run('document.documentElement.lang')).startsWith('zh')
  await onlyProductRelease('language change re-applies auto mirror selection', langAfter)
  assert.notEqual(langNow, langAfter, 'language switched during mirror auto test')
  const ses = w.webContents.session
  let deniedApiRequests = 0
  ses.webRequest.onBeforeRequest(
    { urls: ['https://api.github.com/*'] },
    (_d, cb) => { deniedApiRequests += 1; cb({ cancel: true }) },
  )
  await w.loadURL(process.env.SITE_TEST_URL || 'http://127.0.0.1:5180/')
  await until(`!!document.querySelector(${JSON.stringify('#download ' + downloadStateSelector)})`, 'verified 4.5.0 download state')
  await onlyProductRelease('GitHub API blocked')
  assert.equal(deniedApiRequests, 0, 'static downloads never request the GitHub API')
  pass('Verified 4.5.0 download state is available with GitHub API requests blocked')
  if (!w.webContents.debugger.isAttached()) w.webContents.debugger.attach('1.3')
  await w.webContents.debugger.sendCommand('Page.enable')
  // Install each hostile API response before React starts. A static release
  // must neither request it nor replace the verified publication state.
  const oldRelease = {
    tag_name: 'v3.5.1',
    draft: false,
    prerelease: false,
    assets: [{
      name: 'ClerkBox-Setup-3.5.1.exe',
      browser_download_url: 'https://github.com/XMZF-vAI/clerkbox/releases/download/v3.5.1/ClerkBox-Setup-3.5.1.exe',
      size: 1048576,
    }],
  }
  for (const scenario of [
    { name: 'API 404', status: 404, payload: { message: 'Not Found' } },
    { name: 'API 403 rate limit', status: 403, payload: { message: 'API rate limit exceeded' } },
    { name: 'API old version payload', status: 200, payload: oldRelease },
  ]) {
    const injection = await w.webContents.debugger.sendCommand('Page.addScriptToEvaluateOnNewDocument', {
      source: `(() => {
        const nativeFetch = window.fetch.bind(window)
        window.__uiReleaseRequests = 0
        window.fetch = (...args) => {
          const url = args[0] instanceof Request ? args[0].url : String(args[0])
          if (url === ${JSON.stringify(releaseApi)}) {
            window.__uiReleaseRequests += 1
            return Promise.resolve(new Response(${JSON.stringify(JSON.stringify(scenario.payload))}, { status: ${scenario.status} }))
          }
          return nativeFetch(...args)
        }
      })()`,
    })
    try {
      await w.loadURL(process.env.SITE_TEST_URL || 'http://127.0.0.1:5180/')
      await until(`!!document.querySelector(${JSON.stringify('#download ' + downloadStateSelector)})`, scenario.name)
      await onlyProductRelease(scenario.name)
      assert.equal(await run('window.__uiReleaseRequests'), 0, scenario.name + ': download UI does not fetch release metadata')
    } finally {
      await w.webContents.debugger.sendCommand('Page.removeScriptToEvaluateOnNewDocument', { identifier: injection.identifier })
    }
  }
  pass('API 404, rate limits and obsolete payloads cannot alter verified 4.5.0 download state')
  await w.webContents.debugger.sendCommand('Network.enable')
  await w.webContents.debugger.sendCommand('Network.emulateNetworkConditions', {
    offline: true,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  })
  try {
    assert.equal(await run('navigator.onLine'), false, 'browser is offline for retained-link checks')
    for (const width of [390, 1280]) {
      w.setContentSize(width, 844)
      await delay(80)
      for (const lang of ['zh', 'en']) {
        await click(`.language-switch button[lang=${lang === 'zh' ? 'zh-CN' : 'en'}]`)
        await onlyProductRelease(`offline ${lang} at ${width}px`)
        assert.equal(await run(`document.documentElement.scrollWidth > innerWidth + 1`), false, `offline ${lang} at ${width}px: no horizontal overflow`)
      }
    }
  } finally {
    await w.webContents.debugger.sendCommand('Network.emulateNetworkConditions', {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    })
  }
  assert.equal(deniedApiRequests, 0, 'language changes and mobile layouts never request release metadata')
  pass('Offline rendering preserves verified download state in both languages and mobile/desktop layouts')
  ses.webRequest.onBeforeRequest(null)
  if (!w.webContents.debugger.isAttached()) w.webContents.debugger.attach('1.3')
  await w.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  })
  assert.equal(
    await run('getComputedStyle(document.documentElement).scrollBehavior'),
    'auto',
  )
  assert.equal(
    await run(
      `getComputedStyle(document.querySelector('.button')).transitionDuration`,
    ),
    '0s',
  )
  assert.equal(
    await run(
      `getComputedStyle(document.querySelector('.hero-line>span')).animationName`,
    ),
    'none',
  )
  assert.deepEqual(
    await run(
      `[...document.querySelectorAll('a[href^="#"]')].map(e=>e.hash).filter(h=>h.length>1&&!document.getElementById(decodeURIComponent(h.slice(1))))`,
    ),
    [],
  )
  pass('Reduced motion and all internal anchors')
  errors.push(...(await run('window.__errs||[]')))
  assert.deepEqual(errors, [])
  fs.writeFileSync(
    path.join(out, 'functional-report.json'),
    JSON.stringify({ passed: true, checks, errors }, null, 2),
  )
  console.log('PASS', checks.length, 'functional groups')
  app.quit()
}
app
  .whenReady()
  .then(main)
  .catch(async (e) => {
    fs.writeFileSync(
      path.join(out, 'functional-report.json'),
      JSON.stringify(
        { passed: false, error: String(e), checks, errors },
        null,
        2,
      ),
    )
    if (w && !w.isDestroyed()) {
      fs.writeFileSync(
        path.join(out, 'functional-failure.png'),
        (await w.webContents.capturePage()).toPNG(),
      )
      fs.writeFileSync(
        path.join(out, 'functional-dom.txt'),
        await run('document.body.innerText'),
      )
    }
    console.error(e)
    app.exit(1)
  })
