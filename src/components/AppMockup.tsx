// Adapted from ClerkBox desktop UI, Copyright 2026 XMZF Studio, Apache-2.0.
// Website changes: isolated fixture state, native web dialogs and scoped styles.
// Full upstream license: public/licenses/ClerkBox.txt.
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  type SyntheticEvent,
  useLayoutEffect,
  useMemo,
} from 'react'
import { useI18n } from '../i18n'
import { DesktopIcon as I } from './DesktopIcon'
import { Toolbar, ToolbarTitle, Button as GlisseButton, Glass } from 'glisse'
import DesktopThemeWaves from './DesktopThemeWaves'
import {
  MACARON_PRESETS,
  DEFAULT_CUSTOM_SEED,
  buildThemeVars,
  resolveSeed,
  schemeSwatches,
  type DemoThemeMode,
} from '../lib/demo-theme'
import '../styles/desktop-utilities.css'

const DEFAULT_GLASS_TRANSPARENCY = 38
function glassTint(transparency: number): CSSProperties | undefined {
  if (transparency === DEFAULT_GLASS_TRANSPARENCY) return undefined
  const alpha = (100 - transparency) / 100
  return { '--lg-glass': `rgb(40 40 40 / ${alpha})` } as CSSProperties
}

export type DemoScenario = 'work' | 'vibe'
const SCENARIOS: DemoScenario[] = ['work', 'vibe']
type DemoSession = 'homepage' | 'research' | 'new'
interface ChatFixture {
  draft: string
  attachment: boolean
  plan: boolean
  removed: boolean
  messages: Array<{ content: string; attachment: boolean; plan: boolean }>
}
const fresh = (): ChatFixture => ({
  draft: '',
  attachment: false,
  plan: false,
  removed: false,
  messages: [],
})

function usePreviewDialog(
  open: boolean,
  ref: RefObject<HTMLDialogElement | null>,
) {
  useEffect(() => {
    if (!open || !ref.current) return
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const dialog = ref.current
    dialog.showModal()
    return () => {
      dialog.close()
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [open, ref])
}

/**
 * A service-free fixture of ClerkBox 4.5.0's real UI. The JSX class lists below
 * come from App, Sidebar, TitleBar, ChatInput, MessageItem, MessageList,
 * AssistantTurnStream, VibeControls and RewindDialog in the desktop checkout.
 * sync-desktop-demo.mjs generates their actual Tailwind rules, i18n and icons.
 * Model, filesystem, shell and account operations are deliberately not bound.
 */
export default function AppMockup({
  scenario,
  requestRevision,
}: {
  scenario?: DemoScenario
  requestRevision?: number
}) {
  const { t } = useI18n()
  const d = (key: string, values?: Record<string, string | number>) => {
    let value = t(`demo.desktop.${key}`)
    for (const [name, replacement] of Object.entries(values || {}))
      value = value.replaceAll(`{{${name}}}`, String(replacement))
    return value
  }
  const [mode, setMode] = useState<DemoScenario>(scenario ?? 'work')
  const [session, setSession] = useState<DemoSession>('homepage')
  const [chats, setChats] = useState<Record<DemoSession, ChatFixture>>({
    homepage: fresh(),
    research: fresh(),
    new: fresh(),
  })
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [groupOpen, setGroupOpen] = useState(true)
  const [workbench, setWorkbench] = useState(false)
  const [customize, setCustomize] = useState(false)
  const [more, setMore] = useState(false)
  const [glassTransparency, setGlassTransparency] = useState(38)
  const [vibeTab, setVibeTab] = useState<'background' | 'audio'>('background')
  const [harness, setHarness] = useState<'default' | 'codex' | 'dsh'>('default')
  const [effortIndex, setEffortIndex] = useState(0)
  const [demoTheme, setDemoTheme] = useState<DemoThemeMode>('light')
  const [colorScheme, setColorScheme] = useState<string>('classic')
  const [customSeedColor, setCustomSeedColor] = useState(DEFAULT_CUSTOM_SEED)
  const [themeOpen, setThemeOpen] = useState(false)
  const [systemDark, setSystemDark] = useState(false)
  const themeAnchorRef = useRef<HTMLDivElement>(null)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const [moreNavOpen, setMoreNavOpen] = useState(false)
  const sidebarMenusRef = useRef<HTMLDivElement>(null)
  const [traceGroups, setTraceGroups] = useState<Record<string, boolean>>({
    explore: true,
    terminal: false,
  })
  const [traceItems, setTraceItems] = useState<Record<string, boolean>>({})
  const [reading, setReading] = useState<'single' | 'slideshow' | 'glass'>(
    'single',
  )
  const [recallOpen, setRecallOpen] = useState(false)
  const [withFiles, setWithFiles] = useState(false)
  const [filesRestored, setFilesRestored] = useState(false)
  const [notice, setNotice] = useState('')
  const [copied, setCopied] = useState(false)
  const [approval, setApproval] = useState(false)
  const [general, setGeneral] = useState(false)
  const [search, setSearch] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchIndex, setSearchIndex] = useState(0)
  const [deleted, setDeleted] = useState<DemoSession[]>([])
  const [backgroundLoaded, setBackgroundLoaded] = useState(false)
  const [backgroundFailed, setBackgroundFailed] = useState(false)
  const id = useId()
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const recallRef = useRef<HTMLDialogElement>(null)
  const customizeRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLDialogElement>(null)
  const moreRef = useRef<HTMLDialogElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const composing = useRef(false)
  const focusComposer = useRef(false)
  const tabs = useRef<Array<HTMLButtonElement | null>>([])
  const fixture = chats[session]
  const isVibe = mode === 'vibe'
  const empty =
    (session === 'new' || fixture.removed) && fixture.messages.length === 0
  const searchMatches = (['homepage', 'research'] as const)
    .filter((value) => !deleted.includes(value))
    .filter((value) =>
      t(`demo.${value === 'homepage' ? 'sessionTitle' : 'researchTitle'}`)
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
  const title = empty
    ? d('sidebar.newChat')
    : session === 'research'
      ? t('demo.researchTitle')
      : t('demo.sessionTitle')
  const prompt =
    session === 'research' ? t('demo.researchPrompt') : t('demo.prompt')
  const assistantText = [
    t(session === 'research' ? 'demo.researchResponse' : 'demo.response'),
    '',
    ...['stepOne', 'stepTwo', 'stepThree'].map(
      (key, index) => String(index + 1) + '. ' + t('demo.' + key),
    ),
  ].join('\n')
  const setChat = (update: Partial<ChatFixture>) =>
    setChats((current) => ({
      ...current,
      [session]: { ...current[session], ...update },
    }))

  useEffect(() => {
    if (scenario) setMode(scenario)
  }, [scenario, requestRevision])
  useEffect(() => {
    setDrawer(false)
    setCustomize(false)
    setRecallOpen(false)
    setSearchOpen(false)
    setMore(false)
    setAvatarOpen(false)
    setMoreNavOpen(false)
  }, [mode])
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => setSystemDark(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    if (!themeOpen) return
    const onPointer = (event: MouseEvent) => {
      if (!themeAnchorRef.current?.contains(event.target as Node))
        setThemeOpen(false)
    }
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !event.isComposing) setThemeOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [themeOpen])
  const effectiveDark =
    demoTheme === 'dark' || (demoTheme === 'system' && systemDark)
  const themeVars = useMemo(
    () => buildThemeVars(resolveSeed(colorScheme, customSeedColor), effectiveDark),
    [colorScheme, customSeedColor, effectiveDark],
  )
  const activeSwatches = schemeSwatches(
    resolveSeed(colorScheme, customSeedColor),
  )
  const customSwatches = schemeSwatches(customSeedColor)
  useEffect(() => {
    if (!avatarOpen && !moreNavOpen) return
    const onPointer = (event: MouseEvent) => {
      if (!sidebarMenusRef.current?.contains(event.target as Node)) {
        setAvatarOpen(false)
        setMoreNavOpen(false)
      }
    }
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !event.isComposing) {
        setAvatarOpen(false)
        setMoreNavOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [avatarOpen, moreNavOpen])
  usePreviewDialog(recallOpen, recallRef)
  usePreviewDialog(customize, customizeRef)
  usePreviewDialog(searchOpen, searchRef)
  usePreviewDialog(more, moreRef)
  useEffect(() => {
    if (!more || !moreRef.current) return
    const rect = frameRef.current?.getBoundingClientRect()
    const toolbar = frameRef.current
      ?.querySelector('.vibe-toolbar')
      ?.getBoundingClientRect()
    if (rect && toolbar) {
      moreRef.current.style.top = `${toolbar.bottom + 8}px`
      moreRef.current.style.right = `${Math.max(8, window.innerWidth - rect.right + 16)}px`
    }
  }, [more])
  useEffect(() => {
    if (!drawer) return
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !event.isComposing && !composing.current)
        setDrawer(false)
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [drawer])
  const cancelDialog = (
    event: SyntheticEvent<HTMLDialogElement>,
    close: () => void,
  ) => {
    event.preventDefault()
    if (!composing.current) close()
  }

  // Match the app's measured density selection, including translated labels.
  useLayoutEffect(() => {
    const toolbar = toolbarRef.current
    const parent = toolbar?.parentElement
    if (!toolbar || !parent) return
    let frame = 0
    const measure = () => {
      frame = 0
      if (!toolbar.isConnected || !toolbar.clientWidth) return
      const copy = toolbar.cloneNode(true) as HTMLDivElement
      copy.setAttribute('aria-hidden', 'true')
      copy.inert = true
      copy.style.cssText =
        'position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:max-content;max-width:none;flex-wrap:nowrap;z-index:-1;'
      for (const child of Array.from(copy.children))
        (child as HTMLElement).style.flexGrow = '0'
      parent.appendChild(copy)
      const widths = []
      for (let density = 0; density < 4; density++) {
        copy.dataset.composerDensity = String(density)
        const children = (Array.from(copy.children) as HTMLElement[]).filter(
          (child) => !child.hasAttribute('data-composer-ignore-fit'),
        )
        const gap = parseFloat(getComputedStyle(copy).columnGap) || 0
        widths.push(
          children.reduce(
            (sum, child) => sum + child.getBoundingClientRect().width,
            0,
          ) +
            Math.max(0, children.length - 1) * gap,
        )
      }
      copy.remove()
      const density = widths.findIndex(
        (width) => width <= toolbar.clientWidth + 1,
      )
      toolbar.dataset.composerDensity = String(density < 0 ? 3 : density)
    }
    const observer = new ResizeObserver(() => {
      if (!frame) frame = requestAnimationFrame(measure)
    })
    observer.observe(toolbar)
    measure()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [empty, isVibe, t])

  useLayoutEffect(() => {
    if (focusComposer.current) {
      focusComposer.current = false
      inputRef.current?.focus({ preventScroll: true })
    }
  }, [session, empty])

  const localOnly = () => setNotice(t('demo.desktopOnly'))
  const newChat = () => {
    focusComposer.current = true
    setSession('new')
    setDrawer(false)
    setNotice('')
    requestAnimationFrame(() =>
      inputRef.current?.focus({ preventScroll: true }),
    )
  }
  const switchChat = (next: DemoSession) => {
    setSession(next)
    setDrawer(false)
    setSearchOpen(false)
    setNotice('')
  }
  const send = () => {
    if (!fixture.draft.trim()) return
    setChat({
      messages: [
        ...fixture.messages,
        {
          content: fixture.draft.trim(),
          attachment: fixture.attachment,
          plan: fixture.plan,
        },
      ],
      draft: '',
      attachment: false,
      plan: false,
    })
    setNotice(t('demo.localSent'))
  }
  const recall = () => {
    if (fixture.draft.trim() || fixture.attachment || fixture.plan) return
    focusComposer.current = true
    setChat({
      removed: true,
      draft: prompt,
      attachment: true,
      plan: true,
      messages: [],
    })
    setFilesRestored(withFiles)
    setRecallOpen(false)
    setNotice(
      withFiles ? t('demo.recalledFilesNotice') : t('demo.recalledNotice'),
    )
    requestAnimationFrame(() =>
      inputRef.current?.focus({ preventScroll: true }),
    )
  }
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      setNotice(t('demo.copyUnavailable'))
    }
  }
  const tabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.nativeEvent.isComposing) return
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % 3
        : event.key === 'ArrowLeft'
          ? (index + 2) % 3
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? 2
              : -1
    if (next < 0) return
    event.preventDefault()
    setMode(SCENARIOS[next])
    tabs.current[next]?.focus()
  }
  const iconButton = (
    icon: Parameters<typeof I>[0]['name'],
    label: string,
    action: () => void,
    size = 16,
    pressed?: boolean,
  ) => (
    <button
      type="button"
      onClick={action}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={`md-focus ${isVibe ? 'vibe-icon-button' : 'w-8 h-8 max-md:w-11 max-md:h-11 flex shrink-0 items-center justify-center rounded-md3-sm hover:bg-dark-surfaceContainerHigh text-dark-onSurfaceVariant transition-colors'}`}
    >
      <I name={icon} size={size} />
    </button>
  )
  const actionButton = (
    icon: Parameters<typeof I>[0]['name'],
    label: string,
    action: () => void,
    ref?: Ref<HTMLButtonElement>,
  ) => (
    <button
      ref={ref}
      type="button"
      onClick={action}
      aria-label={label}
      title={label}
      className={`md-focus w-6 h-6 max-md:w-11 max-md:h-11 flex items-center justify-center rounded-md3-xs transition-colors ${isVibe ? 'hover:bg-white/15 text-white/55 hover:text-white/85' : 'hover:bg-dark-surfaceContainerHigh text-dark-onSurfaceVariant/55 hover:text-dark-onSurfaceVariant'}`}
    >
      <I name={icon} size={12} />
    </button>
  )
  const sidebar = (
    <aside
      aria-label={d('shell.workspace')}
      className={`${collapsed && !drawer ? 'w-14 items-center py-3' : 'w-64'} h-full min-h-0 shrink-0 flex flex-col overflow-y-auto bg-dark-surfaceDim border-r border-dark-onSurfaceVariant/10`}
      ref={sidebarMenusRef}
    >
      {collapsed && !drawer ? (
        <>
          <img
            src="/clerkbox-mark.webp"
            alt="ClerkBox"
            width="32"
            height="32"
            className="w-8 h-8 rounded-md3-sm mb-3 object-contain"
          />
          {iconButton('plus', d('sidebar.newChatAria'), newChat)}
          {iconButton('search', d('shell.search'), () => setSearchOpen(true))}
          <div className="flex-1" />
          {iconButton('settings', d('sidebar.settings'), localOnly)}
          {iconButton('user', d('sidebar.notLoggedIn'), localOnly)}
        </>
      ) : (
        <>
          <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-5 pb-4 max-md:pt-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src="/clerkbox-mark.webp"
                alt=""
                width="32"
                height="32"
                className="w-8 h-8 rounded-md3-sm shrink-0"
              />
              <div className="min-w-0">
                <span className="text-ui-sm font-semibold text-dark-onSurface">
                  ClerkBox
                </span>

              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <div
                role="radiogroup"
                aria-label={d('interfaceMode.toggleAria')}
                className="inline-flex items-center gap-0.5 rounded-md3-sm border border-dark-onSurfaceVariant/10 bg-dark-surfaceContainer/50 p-0.5"
              >
                {[false, true].map((value) => (
                  <button
                    key={String(value)}
                    type="button"
                    role="radio"
                    aria-checked={general === value}
                    tabIndex={general === value ? 0 : -1}
                    aria-label={d(`interfaceMode.${value ? 'general' : 'coding'}`)}
                    title={d(`interfaceMode.${value ? 'general' : 'coding'}`)}
                    onClick={() => setGeneral(value)}
                    className={`md-focus flex h-7 w-7 min-w-7 items-center justify-center rounded-md3-xs border transition-colors duration-200 ${general === value ? 'border-dark-onSurfaceVariant/10 bg-dark-surfaceBright text-dark-onSurface shadow-elevation-1' : 'border-transparent text-dark-onSurfaceVariant hover:bg-dark-surfaceContainerHigh hover:text-dark-onSurface'}`}
                  >
                    <I name={value ? 'briefcase' : 'square-terminal'} size={15} aria-hidden="true" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                data-sidebar-search
                aria-label={d('shell.search')}
                title={d('shell.search')}
                onClick={() => setSearchOpen(true)}
                className="md-focus flex h-9 w-9 max-md:h-11 max-md:w-11 shrink-0 items-center justify-center rounded-md3-sm text-dark-onSurfaceVariant/80 transition-colors hover:bg-dark-onSurface/[0.06] hover:text-dark-onSurface"
              >
                <I name="search" size={17} />
              </button>
              <button
                type="button"
                aria-label={d('common.close')}
                onClick={() => setDrawer(false)}
                className="md-focus hidden max-md:flex w-11 h-11 -mr-1 shrink-0 items-center justify-center rounded-md3-sm hover:bg-dark-surfaceContainerHigh transition-colors text-dark-onSurfaceVariant"
              >
                <I name="x" size={18} />
              </button>
            </div>
          </div>
          <nav
            aria-label={d('shell.workspace')}
            className="flex shrink-0 flex-col gap-0.5 px-2 pb-4"
          >
            <button
              type="button"
              aria-label={d('sidebar.startChat')}
              onClick={newChat}
              className={`md-focus relative flex items-center rounded-md3-sm text-ui-sm transition-colors min-h-9 w-full gap-2.5 px-2.5 py-1.5 text-left max-md:min-h-11 ${
                empty
                  ? 'bg-dark-onSurface/[0.09] font-medium text-dark-onSurface'
                  : 'text-dark-onSurfaceVariant hover:bg-dark-onSurface/[0.06] hover:text-dark-onSurface'
              }`}
            >
              <I name="square-pen" size={17} />
              <span>{d('sidebar.startChat')}</span>
            </button>
            <button
              type="button"
              aria-label={d('sidebar.plugins')}
              onClick={localOnly}
              className="md-focus relative flex items-center rounded-md3-sm text-ui-sm transition-colors min-h-9 w-full gap-2.5 px-2.5 py-1.5 text-left max-md:min-h-11 text-dark-onSurfaceVariant hover:bg-dark-onSurface/[0.06] hover:text-dark-onSurface"
            >
              <I name="puzzle" size={17} />
              <span>{d('sidebar.plugins')}</span>
            </button>
            <button
              type="button"
              aria-label={d('sidebar.more')}
              aria-haspopup="menu"
              aria-expanded={moreNavOpen}
              onClick={() => {
                setAvatarOpen(false)
                setMoreNavOpen(!moreNavOpen)
              }}
              className={`md-focus relative flex items-center rounded-md3-sm text-ui-sm transition-colors min-h-9 w-full gap-2.5 px-2.5 py-1.5 text-left max-md:min-h-11 ${moreNavOpen ? 'bg-dark-onSurface/[0.09] font-medium text-dark-onSurface' : 'text-dark-onSurfaceVariant hover:bg-dark-onSurface/[0.06] hover:text-dark-onSurface'}`}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="6.5" cy="6.5" r="3.5" />
                <circle cx="17.5" cy="6.5" r="3.5" />
                <circle cx="6.5" cy="17.5" r="3.5" />
                <circle cx="17.5" cy="17.5" r="3.5" />
              </svg>
              <span>{d('sidebar.more')}</span>
            </button>
            {moreNavOpen && (
              <div
                role="menu"
                aria-label={d('sidebar.more')}
                className="mt-1 rounded-md3-md border border-dark-onSurfaceVariant/15 bg-dark-surfaceContainerHigh p-1 shadow-elevation-2"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMoreNavOpen(false)
                    localOnly()
                  }}
                  className="md-focus flex min-h-9 w-full items-center gap-2.5 rounded-md3-sm px-2.5 py-1.5 text-left text-ui-sm text-dark-onSurfaceVariant hover:bg-dark-surfaceContainer"
                >
                  <I name="folder-open" size={15} />
                  <span>{t('demo.knowledgeLabel')}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMoreNavOpen(false)
                    localOnly()
                  }}
                  className="md-focus flex min-h-9 w-full items-center gap-2.5 rounded-md3-sm px-2.5 py-1.5 text-left text-ui-sm text-dark-onSurfaceVariant hover:bg-dark-surfaceContainer"
                >
                  <I name="calendar-clock" size={15} />
                  <span>{d('scheduledTasks.title')}</span>
                </button>
              </div>
            )}
          </nav>
          <div className="mx-3 shrink-0 border-t border-dark-onSurfaceVariant/10 pt-3 pb-2 pl-1 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="text-ui-sm font-medium text-dark-onSurfaceVariant/70">
                {d('project.sectionTitle')}
              </span>
              <button
                type="button"
                onClick={localOnly}
                aria-label={d('project.newProject')}
                title={d('project.newProject')}
                className="md-focus flex h-6 w-6 items-center justify-center rounded-md3-sm text-dark-onSurfaceVariant/70 hover:bg-dark-surfaceContainer hover:text-dark-onSurface"
              >
                <I name="plus" size={14} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setGroupOpen(!groupOpen)}
              aria-label={d(
                groupOpen ? 'sidebar.collapseAll' : 'sidebar.expandAll',
              )}
              className="md-focus w-7 h-7 max-md:w-11 max-md:h-11 flex items-center justify-center rounded-md3-sm text-dark-onSurfaceVariant/60 hover:bg-dark-surfaceContainer"
            >
              <I name="chevrons-down-up" size={13} />
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-3">
            <button
              type="button"
              onClick={() => setGroupOpen(!groupOpen)}
              aria-expanded={groupOpen}
              className="md-focus w-full flex min-h-8 items-center gap-2 px-2 py-1.5 max-md:min-h-11 rounded-md3-sm text-ui-xs text-dark-onSurfaceVariant hover:bg-dark-surfaceContainer"
            >
              <I name={groupOpen ? 'folder-open' : 'folder-closed'} size={15} />
              <span className="truncate flex-1 text-left text-ui-sm">ClerkBox</span>
              <I name="pin" size={11} className="shrink-0 text-md-primary" aria-hidden="true" />
              <span className="text-ui-xs text-dark-onSurfaceVariant/60 tabular-nums">
                {2 - deleted.length}
              </span>
              <I
                name="chevron-down"
                size={12}
                className={groupOpen ? '' : '-rotate-90'}
              />
            </button>
            {groupOpen && (
              <div className="flex flex-col gap-1 pt-1">
                {(['homepage', 'research'] as const)
                  .filter((value) => !deleted.includes(value))
                  .map((value) => (
                    <div
                      key={value}
                      className={`sidebar-session-row relative flex items-center gap-1 rounded-md3-sm border transition-colors ${session === value ? 'border-dark-onSurfaceVariant/10 bg-dark-surfaceBright text-dark-onSurface' : 'border-transparent text-dark-onSurfaceVariant hover:bg-dark-surfaceContainer'}`}
                    >
                      <button
                        type="button"
                        onClick={() => switchChat(value)}
                        aria-current={session === value ? 'page' : undefined}
                        className="md-focus min-h-9 flex-1 flex items-center gap-2.5 py-2 pl-3 text-ui-sm text-left min-w-0 rounded-md3-sm max-md:min-h-11"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">
                            {t(
                              `demo.${value === 'homepage' ? 'sessionTitle' : 'researchTitle'}`,
                            )}
                          </span>
                          <span
                            className={`mt-0.5 block truncate text-ui-xs ${value === 'homepage' ? 'text-md-primary' : 'text-dark-onSurfaceVariant/55'}`}
                          >
                            {t(value === 'homepage' ? 'demo.statusDone' : 'demo.statusIdle')}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={d('sidebar.deleteSessionAria')}
                        onClick={() => {
                          setDeleted((current) => [...current, value])
                          if (session === value) newChat()
                        }}
                        className="sidebar-session-delete md-focus mr-1 w-7 h-8 max-md:w-11 max-md:h-11 flex items-center justify-center rounded-md3-sm text-dark-onSurfaceVariant/60 hover:bg-md-error/15 hover:text-md-error"
                      >
                        <I name="trash-2" size={13} />
                      </button>
                    </div>
                  ))}
              </div>
            )}
            <div className="mt-2 flex min-h-8 items-center gap-2 rounded-md3-sm px-2 py-1.5 text-ui-xs font-medium text-dark-onSurfaceVariant/70">
              <I name="chevron-down" size={13} className="-rotate-90 shrink-0" />
              <span className="truncate">{d('project.unclassifiedGroup')}</span>
            </div>
          </div>
          <div className="relative shrink-0 border-t border-dark-onSurfaceVariant/10 px-3 py-3 flex flex-col gap-1">
            <button
              type="button"
              data-sidebar-vibe
              onClick={() => setMode('vibe')}
              aria-pressed={isVibe}
              aria-label={d('titlebar.vibeToggleAria')}
              title={d('titlebar.vibeEnter')}
              className="md-focus w-full flex min-h-9 items-center gap-2.5 px-3 py-2 max-md:min-h-11 rounded-md3-sm transition-colors text-ui-sm hover:bg-dark-surfaceContainerHigh text-dark-onSurfaceVariant"
            >
              <I name="sparkles" size={16} />
              <span>{d('titlebar.vibeCompact')}</span>
            </button>
            <button
              type="button"
              data-sidebar-avatar
              aria-haspopup="menu"
              aria-expanded={avatarOpen}
              onClick={() => {
                setMoreNavOpen(false)
                setAvatarOpen(!avatarOpen)
              }}
              aria-label={d('sidebar.notLoggedIn')}
              className="md-focus w-full flex min-h-10 items-center gap-2.5 px-3 py-2 max-md:min-h-11 rounded-md3-sm hover:bg-dark-surfaceContainerHigh transition-colors text-ui-sm text-dark-onSurfaceVariant"
            >
              <I name="user" size={16} className="shrink-0" />
              <span className="truncate">{d('sidebar.notLoggedIn')}</span>
            </button>
            {avatarOpen && (
              <div
                role="menu"
                aria-label={d('sidebar.notLoggedIn')}
                className="absolute bottom-full left-3 right-3 mb-2 z-40 rounded-md3-md border border-dark-onSurfaceVariant/15 bg-dark-surfaceDim p-1.5 text-dark-onSurface shadow-elevation-3"
              >
                <div className="flex w-full items-center gap-2.5 rounded-md3-sm px-2.5 py-2 text-left">
                  <span className="w-8 h-8 rounded-full bg-dark-surfaceContainerHigh text-dark-onSurfaceVariant shrink-0 flex items-center justify-center" aria-hidden="true">
                    <I name="user" size={18} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-ui-sm font-medium">
                    {d('sidebar.notLoggedIn')}
                  </span>
                </div>
                <div className="my-1.5 border-t border-dark-onSurfaceVariant/10" role="separator" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAvatarOpen(false)
                    localOnly()
                  }}
                  className="md-focus flex min-h-9 w-full items-center gap-2.5 rounded-md3-sm px-2.5 py-2 text-left text-ui-sm text-dark-onSurfaceVariant transition-colors hover:bg-dark-surfaceContainerHigh hover:text-dark-onSurface"
                >
                  <I name="globe" size={16} className="shrink-0" />
                  <span>{d('sidebar.remoteAccess')}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAvatarOpen(false)
                    localOnly()
                  }}
                  className="md-focus flex min-h-9 w-full items-center gap-2.5 rounded-md3-sm px-2.5 py-2 text-left text-ui-sm text-dark-onSurfaceVariant transition-colors hover:bg-dark-surfaceContainerHigh hover:text-dark-onSurface"
                >
                  <I name="settings" size={16} className="shrink-0" />
                  <span>{d('sidebar.settings')}</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  )

  const userMessage = (
    content: string,
    original = false,
    attached = false,
    plan = false,
  ): ReactNode => (
    <div className="message-action-scope flex justify-end">
      <div className="flex flex-col gap-1 items-end max-w-[85%] max-md:max-w-[92%]">
        {(original || attached) && (
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md3-md text-xs ${isVibe ? 'bg-white/10 border border-white/20 text-white/90' : 'bg-md-primaryContainer text-md-onPrimaryContainer'}`}
          >
            <I name="file-text" size={12} />
            <span className="truncate max-w-[200px]">brief.md</span>
          </div>
        )}
        <div
          className={`relative isolate min-w-0 break-words text-sm leading-relaxed px-4 py-2.5 rounded-md3-md ${isVibe ? 'text-white' : 'bg-md-primaryContainer text-md-onPrimaryContainer'}`}
        >
          {isVibe && (
            <Glass
              aria-hidden="true"
              variant="regular"
              data-glisse-refraction="off"
              style={glassTint(glassTransparency)}
              className="vibe-material vibe-material-bubble"
            />
          )}
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {(original || plan) && (
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-md3-sm px-2 py-0.5 text-[11px] font-medium ${isVibe ? 'bg-white/15 text-white/90' : 'bg-md-primary/15 text-md-primary'}`}
              >
                <I name="git-branch" size={11} />
                <span>Plan</span>
              </span>
            )}
            <span className="min-w-0 whitespace-pre-wrap break-words">
              {content}
            </span>
          </div>
        </div>
        <div
          className={`message-action-bar flex items-center gap-1 mt-0.5 transition-opacity px-1 ${isVibe ? 'text-white/60' : 'text-dark-onSurfaceVariant/55'}`}
        >
          {actionButton(
            copied ? 'check' : 'copy',
            d('common.copy'),
            () => void copy(content),
          )}
          {original && (
            <>
              {actionButton('pencil', d('chat.rewind.edit'), localOnly)}
              {actionButton(
                'rotate-ccw',
                d('chat.rewind.recall'),
                () => {
                  setWithFiles(false)
                  setRecallOpen(true)
                },
                triggerRef,
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )

  const traceChild = (id: string, labelKey: string, chip: string, detailKey: string) => {
    const open = !!traceItems[id]
    return (
      <div key={id} className="min-w-0">
        <button
          type="button"
          aria-expanded={open}
          data-tool-item={id}
          onClick={() => setTraceItems((cur) => ({ ...cur, [id]: !cur[id] }))}
          className={`md-focus group/tool inline-flex max-w-full min-w-0 items-center gap-2 self-start rounded-md3-xs py-1 text-left text-ui-sm transition-colors duration-100 ${isVibe ? 'text-white/75' : 'text-dark-onSurfaceVariant'}`}
        >
          <span className="min-w-0 max-w-[60%] truncate font-medium">
            {t('demo.' + labelKey)}
          </span>
          <span className="shrink-0" aria-hidden="true">·</span>
          <span className={`min-w-0 truncate ${isVibe ? 'text-white/60' : 'text-dark-onSurfaceVariant/80'}`}>{chip}</span>
          <I name="chevron-right" size={15} className={`stream-row-chevron shrink-0 transition-all duration-200 ${open ? 'rotate-90 opacity-100' : 'opacity-60 group-hover/tool:opacity-100'}`} />
        </button>
        {open && (
          <div className={`mt-1 mb-2 whitespace-pre-wrap break-words rounded-md3-xs px-3 py-2 text-ui-xs leading-relaxed ${isVibe ? 'bg-white/10 text-white/80' : 'bg-dark-surfaceContainer/80 text-dark-onSurfaceVariant'}`}>
            {t('demo.' + detailKey)}
          </div>
        )}
      </div>
    )
  }

  const toolTrace = (
    <div data-tool-trace className="flex w-full min-w-0 flex-col gap-1.5">
      <div className="w-full min-w-0">
        <button
          type="button"
          aria-expanded={!!traceGroups.explore}
          data-tool-group="explore"
          onClick={() => setTraceGroups((cur) => ({ ...cur, explore: !cur.explore }))}
          className={`md-focus group/toolgroup inline-flex max-w-full min-w-0 items-center gap-2 self-start rounded-md3-xs py-1 text-left text-ui-sm transition-colors duration-100 ${isVibe ? 'text-white/75' : 'text-dark-onSurfaceVariant'}`}
        >
          <span className="shrink-0"><I name="search" size={16} /></span>
          <span className="shrink-0 whitespace-nowrap font-medium">{t('demo.toolExplore')}</span>
          <span className="shrink-0" aria-hidden="true">·</span>
          <span className={`min-w-0 truncate ${isVibe ? 'text-white/60' : 'text-dark-onSurfaceVariant/80'}`}>{t('demo.toolExploreSummary')}</span>
          <I name="chevron-right" size={16} className={`stream-row-chevron shrink-0 transition-all duration-200 ${traceGroups.explore ? 'rotate-90 opacity-100' : 'opacity-70 group-hover/toolgroup:opacity-100'}`} />
        </button>
        {traceGroups.explore && (
          <div className="pt-1">
            <div className={`ml-2 flex flex-col gap-1 border-l pl-3.5 ${isVibe ? 'border-white/15' : 'border-dark-onSurfaceVariant/10'}`}>
              {traceChild('read1', 'toolRead', 'src/App.tsx', 'toolDetailRead1')}
              {traceChild('search', 'toolSearch', 'site.ts', 'toolDetailSearch')}
              {traceChild('read2', 'toolRead', 'desktop.ts', 'toolDetailRead2')}
            </div>
          </div>
        )}
      </div>
      <div className="w-full min-w-0">
        <button
          type="button"
          aria-expanded={!!traceGroups.terminal}
          data-tool-group="terminal"
          onClick={() => setTraceGroups((cur) => ({ ...cur, terminal: !cur.terminal }))}
          className={`md-focus group/toolgroup inline-flex max-w-full min-w-0 items-center gap-2 self-start rounded-md3-xs py-1 text-left text-ui-sm transition-colors duration-100 ${isVibe ? 'text-white/75' : 'text-dark-onSurfaceVariant'}`}
        >
          <span className="shrink-0"><I name="square-terminal" size={16} /></span>
          <span className="shrink-0 whitespace-nowrap font-medium">{t('demo.toolTerminal')}</span>
          <span className="shrink-0" aria-hidden="true">·</span>
          <span className={`min-w-0 truncate ${isVibe ? 'text-white/60' : 'text-dark-onSurfaceVariant/80'}`}>{t('demo.toolTerminalSummary')}</span>
          <I name="chevron-right" size={16} className={`stream-row-chevron shrink-0 transition-all duration-200 ${traceGroups.terminal ? 'rotate-90 opacity-100' : 'opacity-70 group-hover/toolgroup:opacity-100'}`} />
        </button>
        {traceGroups.terminal && (
          <div className="pt-1">
            <div className={`ml-2 flex flex-col gap-1 border-l pl-3.5 ${isVibe ? 'border-white/15' : 'border-dark-onSurfaceVariant/10'}`}>
              {traceChild('build', 'toolExec', 'npm run build', 'toolDetailBuild')}
            </div>
          </div>
        )}
      </div>
    </div>
  )

  const harnessLabel = d(
    harness === 'codex'
      ? 'chat.harnessCodex'
      : harness === 'dsh'
        ? 'chat.harnessDsh'
        : 'chat.harnessDefault',
  )
  const effortLabels = [
    t('demo.effortHigh'),
    t('demo.effortMedium'),
    t('demo.effortLow'),
  ]
  const composerWidth = empty && !isVibe ? 'max-w-3xl' : 'max-w-5xl'
  const composer = (
    <div
      className={
        empty && !isVibe
          ? 'shrink-0 px-0 py-2'
          : isVibe
            ? 'vibe-composer shrink-0 px-4 pb-4 pt-2 max-md:px-3 bg-transparent'
            : 'shrink-0 px-5 pb-4 pt-2 max-md:px-3 bg-dark-surface'
      }
    >
      <div className="mx-auto mb-1.5 w-full max-w-5xl px-1">
        <button
          type="button"
          onClick={localOnly}
          title={d('project.chooseProject')}
          className={`inline-flex h-7 max-w-full items-center gap-1.5 rounded-md3-sm px-2 text-ui-xs transition-colors ${isVibe ? 'text-white/75 hover:bg-white/10' : 'text-dark-onSurfaceVariant hover:bg-dark-surfaceContainer'}`}
        >
          <I name="folder-closed" size={13} />
          <span className="truncate font-medium">ClerkBox</span>
          <I name="chevron-down" size={11} className="opacity-60" />
        </button>
      </div>
      <div
        className={`chat-input-box relative flex flex-col ${composerWidth} mx-auto ${isVibe ? 'isolate rounded-[1.625rem] transition-colors' : 'bg-dark-surfaceBright rounded-full border border-dark-onSurfaceVariant/15 shadow-elevation-1 focus-within:border-md-primary/40 transition-[border-color,box-shadow]'} px-2.5 py-1.5 gap-1`}
      >
        {isVibe && (
          <Glass
            aria-hidden="true"
            variant="regular"
            style={glassTint(glassTransparency)}
            className="vibe-material vibe-material-composer"
          />
        )}
        {fixture.attachment && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-label={d('chat.attachRemove')}
              onClick={() => setChat({ attachment: false })}
              className={`flex items-center gap-1 px-2 py-1 rounded-md3-sm text-[11px] ${isVibe ? 'bg-white/10 text-white/80' : 'bg-dark-surfaceContainerHighest text-dark-onSurfaceVariant'}`}
            >
              <I name="file-text" size={11} />
              brief.md
              <I name="x" size={10} />
            </button>
          </div>
        )}
        <div className="flex min-h-9 min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setChat({ attachment: !fixture.attachment })}
            aria-label={d('chat.addMenuAria')}
            title={d('chat.addMenuAria')}
            className={`h-8 w-8 flex items-center justify-center rounded-full shrink-0 transition-colors ${isVibe ? 'text-white/75 hover:bg-white/15' : 'text-dark-onSurfaceVariant hover:bg-dark-surfaceContainer'}`}
          >
            <I name="plus" size={18} />
          </button>
          <div className="flex min-h-9 min-w-0 flex-1 flex-nowrap items-center gap-2 overflow-x-auto chat-input-chip-row">
            {fixture.plan && (
              <button
                type="button"
                title={d('chat.taskChipRemove')}
                onClick={() => setChat({ plan: false })}
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md3-sm text-sm font-medium shrink-0 ${isVibe ? 'bg-white/15 text-white/90' : 'bg-md-primary/15 text-md-primary'}`}
              >
                <I name="git-branch" size={14} />
                Plan
                <I name="x" size={11} className="opacity-50" />
              </button>
            )}
            <textarea
              ref={inputRef}
              aria-label={d('chat.messageInputAria')}
              placeholder={
                fixture.plan
                  ? d('chat.taskPlaceholder')
                  : isVibe
                    ? d('chat.placeholderVibe')
                    : d('chat.placeholderWorkDir', { name: 'clerkbox' })
              }
              rows={1}
              value={fixture.draft}
              onChange={(event) => setChat({ draft: event.target.value })}
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter' &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing &&
                  event.nativeEvent.keyCode !== 229
                ) {
                  event.preventDefault()
                  send()
                }
              }}
              className={`min-w-[48px] flex-1 bg-transparent text-ui-sm max-md:text-ui-base leading-relaxed resize-none outline-none min-h-9 max-h-[200px] py-1 ${isVibe ? 'text-white/90 placeholder-white/50' : 'text-dark-onSurface placeholder-dark-onSurfaceVariant/60'}`}
            />
          </div>
          <button
            type="button"
            disabled={!fixture.draft.trim() && !fixture.attachment}
            onClick={send}
            aria-label={d('chat.sendMessageAria')}
            title={d('chat.sendMessageAria')}
            className={`chat-toolbar-send md-focus flex h-9 w-9 max-md:h-11 max-md:w-11 shrink-0 items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${isVibe ? 'bg-white/25 text-white hover:bg-white/35' : 'bg-md-primary text-md-onPrimary hover:bg-md-primary/90'}`}
          >
            <I name="send" size={16} />
          </button>
        </div>
      </div>
      <div
        ref={toolbarRef}
        className={`chat-input-toolbar relative mx-auto mt-1.5 flex w-full ${composerWidth} min-w-0 items-center gap-1.5 flex-nowrap overflow-visible py-0.5 ${isVibe ? 'text-white/80' : 'text-dark-onSurfaceVariant'}`}
      >
        <span
          data-composer-ignore-fit
          className={`chat-toolbar-disclaimer pointer-events-none absolute left-1/2 top-1/2 hidden max-w-[34%] -translate-x-1/2 -translate-y-1/2 truncate text-center text-ui-xs md:block ${isVibe ? 'text-white/40' : 'text-dark-onSurfaceVariant/45'}`}
        >
          {d('chat.disclaimer')}
        </span>
        <button
          type="button"
          onClick={() => setWorkbench(!workbench)}
          aria-label={d('chat.selectFolderAria')}
          title={d('chat.selectFolderAria')}
          className={`h-8 max-md:h-11 max-md:px-3 flex items-center gap-1 px-2 flex-shrink-0 rounded-md3-sm transition-colors ${isVibe ? 'text-white/75 hover:bg-white/10' : 'text-dark-onSurfaceVariant hover:bg-dark-surfaceContainer'}`}
        >
          <I name="folder-open" size={16} />
          <span className="chat-toolbar-label text-ui-xs font-medium">clerkbox</span>
        </button>
        <button
          type="button"
          aria-label={d('chat.approvalAria')}
          onClick={() => setApproval(!approval)}
          className={`h-8 max-md:h-11 max-md:px-3 flex items-center gap-1.5 px-2.5 flex-shrink-0 rounded-md3-sm transition-colors ${isVibe ? 'text-white/80 hover:bg-white/10' : 'text-dark-onSurfaceVariant hover:bg-dark-surfaceContainer'}`}
        >
          <I name="shield-check" size={14} />
          <span className="chat-toolbar-label text-ui-xs font-medium">
            {d(
              approval
                ? 'chat.approvalManualTitle'
                : 'chat.approvalAutoTitle',
            )}
          </span>
          <I name="chevron-down" size={12} />
        </button>
        <button
          type="button"
          aria-label={d('chat.harnessMenuLabel')}
          title={d('chat.harnessMenuLabel')}
          onClick={() =>
            setHarness(
              harness === 'default' ? 'codex' : harness === 'codex' ? 'dsh' : 'default',
            )
          }
          className={`md-focus flex min-h-9 items-center justify-center gap-1 rounded-md3-sm px-2 shrink-0 transition-colors ${
            harness !== 'default'
              ? 'bg-md-tertiary/10 text-md-tertiary hover:bg-md-tertiary/20'
              : isVibe
                ? 'text-white/80 hover:bg-white/10'
                : 'text-dark-onSurfaceVariant hover:bg-dark-surfaceContainer'
          }`}
        >
          <I name="layers" size={14} aria-hidden="true" />
          <span className="chat-toolbar-label whitespace-nowrap text-ui-xs font-medium">
            {harnessLabel}
          </span>
          <I name="chevron-down" size={11} />
        </button>
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => setEffortIndex((effortIndex + 1) % 3)}
          title={d('chat.thinkingLevel')}
          aria-label={`${t('demo.model')} · ${effortLabels[effortIndex]}`}
          className={`md-focus flex min-h-9 items-center gap-1.5 rounded-md3-sm px-2 shrink-0 transition-colors ${isVibe ? 'text-white/85 hover:bg-white/10' : 'text-dark-onSurface hover:bg-dark-surfaceContainer'}`}
        >
          <I name="brain" size={14} className="opacity-70" />
          <span className="chat-toolbar-model-label max-w-40 truncate text-ui-xs font-medium">
            {t('demo.model')}
          </span>
          <span
            className={`chat-toolbar-label whitespace-nowrap border-s pl-1.5 text-ui-xs ${isVibe ? 'border-white/15 text-white/70' : 'border-dark-onSurfaceVariant/20 text-dark-onSurfaceVariant'}`}
          >
            {effortLabels[effortIndex]}
          </span>
          <I name="chevron-down" size={12} className="opacity-70" />
        </button>
      </div>
    </div>
  )

  return (
    <div
      className="product-demo"
      data-scenario={mode}
      data-source="ClerkBox 4.5.0"
      data-ready={!isVibe || backgroundLoaded || backgroundFailed}
      onCompositionStart={() => {
        composing.current = true
      }}
      onCompositionEnd={() => {
        composing.current = false
      }}
    >
      <div className="product-demo-controls">
        <span className="product-demo-label">{t('demo.interactive')}</span>
        <div className="demo-controls-right">
          <div
            role="tablist"
            aria-label={t('demo.scenarios')}
            className="product-demo-scenarios"
          >
            {SCENARIOS.map((value, index) => (
              <button
                key={value}
                type="button"
                role="tab"
                id={`${id}-tab-${value}`}
                aria-controls={`${id}-preview`}
                aria-selected={mode === value}
                tabIndex={mode === value ? 0 : -1}
                ref={(element) => {
                  tabs.current[index] = element
                }}
                onClick={() => setMode(value)}
                onKeyDown={(event) => tabKey(event, index)}
              >
                {t(`demo.${value}`)}
              </button>
            ))}
          </div>
          <div className="demo-theme-anchor" ref={themeAnchorRef}>
            <button
              type="button"
              className="demo-theme-btn"
              aria-expanded={themeOpen}
              aria-haspopup="dialog"
              data-demo-theme-toggle
              onClick={() => setThemeOpen((open) => !open)}
            >
              <I name="palette" size={15} />
              <span>{t('demo.themePanelLabel')}</span>
              <span
                className="demo-theme-dot"
                style={{ background: activeSwatches.primary }}
                aria-hidden="true"
              />
            </button>
            {themeOpen && (
              <div
                className="demo-theme-popover"
                role="dialog"
                aria-label={t('demo.themePanelLabel')}
              >
                <div className="demo-theme-section-head">
                  <span>{d('appearance.themeMode')}</span>
                  <button
                    type="button"
                    className="demo-theme-reset"
                    data-theme-reset
                    onClick={() => {
                      setDemoTheme('light')
                      setColorScheme('classic')
                      setCustomSeedColor(DEFAULT_CUSTOM_SEED)
                    }}
                  >
                    {t('demo.themeReset')}
                  </button>
                </div>
                <div
                  className="demo-theme-modes"
                  role="group"
                  aria-label={d('appearance.themeMode')}
                >
                  {(['light', 'dark', 'system'] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      className="demo-theme-mode-btn"
                      data-theme-mode={value}
                      aria-pressed={demoTheme === value}
                      onClick={() => setDemoTheme(value)}
                    >
                      {d(`appearance.${value}`)}
                    </button>
                  ))}
                </div>
                <div className="demo-theme-section-head demo-theme-colors-head">
                  <span>{d('appearance.macaronTitle')}</span>
                </div>
                <p className="demo-theme-desc">{d('appearance.macaronDesc')}</p>
                <div className="demo-theme-grid">
                  {MACARON_PRESETS.map((preset) => {
                    const sw = schemeSwatches(preset.seed)
                    const selected = colorScheme === preset.id
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        className="demo-theme-preset"
                        data-color-scheme={preset.id}
                        aria-pressed={selected}
                        onClick={() => setColorScheme(preset.id)}
                      >
                        <span
                          className="demo-theme-swatch"
                          style={{
                            background: `conic-gradient(${sw.primary} 0 33%, ${sw.secondary} 33% 66%, ${sw.tertiary} 66% 100%)`,
                          }}
                        >
                          {selected && <I name="check" size={14} />}
                        </span>
                        <span className="demo-theme-name">
                          {d('macaron.' + preset.id)}
                        </span>
                      </button>
                    )
                  })}
                  <label
                    className={`demo-theme-preset demo-theme-custom${colorScheme === 'custom' ? ' is-selected' : ''}`}
                    title={d('appearance.customColor')}
                  >
                    <span
                      className="demo-theme-swatch"
                      style={{
                        background: `conic-gradient(${customSwatches.primary} 0 33%, ${customSwatches.secondary} 33% 66%, ${customSwatches.tertiary} 66% 100%)`,
                      }}
                    >
                      {colorScheme === 'custom' ? (
                        <I name="check" size={14} />
                      ) : (
                        <I name="palette" size={12} />
                      )}
                    </span>
                    <span className="demo-theme-name">{d('appearance.custom')}</span>
                    <input
                      type="color"
                      value={customSeedColor}
                      aria-label={d('appearance.customSeedAriaLabel')}
                      onChange={(event) => {
                        setCustomSeedColor(event.target.value)
                        setColorScheme('custom')
                      }}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <div
        ref={frameRef}
        className="product-demo-window"
        id={`${id}-preview`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${mode}`}
        style={
          {
            ...themeVars,
            '--vibe-reading-opacity': (100 - glassTransparency) / 100,
            colorScheme: effectiveDark ? 'dark' : 'light',
          } as CSSProperties
        }
      >
        <div
          data-theme={isVibe ? 'dark' : undefined}
          className={`desktop-replica app-window relative flex h-full w-full overflow-hidden rounded-xl border ${isVibe ? 'vibe-shell text-white border-transparent' : 'bg-dark-surface text-dark-onSurface border-dark-onSurfaceVariant/20'}`}
        >
          {isVibe && (
            <div className="desktop-vibe-background" aria-hidden="true">
              <img
                src="/product/vibe-background.jpg"
                alt=""
                onLoad={() => setBackgroundLoaded(true)}
                onError={() => setBackgroundFailed(true)}
              />
            </div>
          )}
          {!isVibe && <div className="desktop-sidebar">{sidebar}</div>}
          <div className="workspace-shell relative z-10 flex flex-1 flex-col min-h-0 min-w-0">
            {isVibe ? (
              <header className="vibe-toolbar">
                <Toolbar
                  aria-label="VIBE"
                  className="vibe-toolbar-main"
                  items={[
                    [
                      {
                        label: d('vibe.sessions'),
                        icon: <I name="panel-left" size={17} />,
                        onSelect: () => setDrawer(!drawer),
                        pressed: drawer,
                      },
                      {
                        label: d('sidebar.newChatAria'),
                        icon: <I name="plus" size={18} />,
                        onSelect: newChat,
                      },
                      {
                        label: d('shell.search'),
                        icon: <I name="search" size={16} />,
                        onSelect: () => setSearchOpen(true),
                      },
                    ],
                    <ToolbarTitle
                      title={<span title={title}>{title}</span>}
                      subtitle="VIBE"
                      className="vibe-title"
                    />,
                    'spacer',
                    <GlisseButton
                      type="button"
                      onClick={localOnly}
                      icon={<I name="music-2" size={17} />}
                      aria-label={d('vibe.music')}
                      title={d('vibe.music')}
                    />,
                    [
                      {
                        label: d('titlebar.toggleWorkbench'),
                        icon: <I name="panel-right" size={17} />,
                        onSelect: () => setWorkbench(!workbench),
                        pressed: workbench,
                      },
                      {
                        label: d('vibe.customize'),
                        icon: <I name="settings-2" size={17} />,
                        onSelect: () => setCustomize(true),
                        pressed: customize,
                      },
                    ],
                    <GlisseButton
                      type="button"
                      onClick={() => setMore(!more)}
                      icon={<I name="ellipsis" size={18} />}
                      aria-label={d('vibe.moreActions')}
                    />,
                    <GlisseButton
                      type="button"
                      className="vibe-exit"
                      onClick={() => setMode('work')}
                      icon={<I name="log-out" size={17} />}
                    >
                      {d('vibe.exit')}
                    </GlisseButton>,
                    [
                      {
                        label: d('titlebar.windowMinimize'),
                        icon: <I name="minus" size={16} />,
                        onSelect: localOnly,
                      },
                      {
                        label: d('titlebar.windowMaximize'),
                        icon: <I name="square" size={14} />,
                        onSelect: localOnly,
                      },
                      {
                        label: d('titlebar.windowClose'),
                        icon: <I name="x" size={16} />,
                        onSelect: localOnly,
                      },
                    ],
                  ]}
                />
              </header>
            ) : (
              <div
                data-source-part="TitleBar"
                className="relative z-30 h-11 shrink-0 max-md:h-14 flex items-center justify-between gap-3 px-3 max-md:gap-1 max-md:px-2 bg-dark-surface/90 border-b border-dark-onSurfaceVariant/10 select-none"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  {iconButton(
                    'panel-left',
                    d('titlebar.toggleSidebar'),
                    () =>
                      (frameRef.current?.clientWidth ?? window.innerWidth) < 768
                        ? setDrawer(!drawer)
                        : setCollapsed(!collapsed),
                    16,
                    !collapsed,
                  )}
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="truncate text-ui-xs font-medium text-dark-onSurface">
                      {title}
                    </span>
                    <span className="hidden xl:flex min-w-0 max-w-52 items-center gap-1.5 border-l border-dark-onSurfaceVariant/15 pl-2.5 text-ui-xs text-dark-onSurfaceVariant/60">
                      <I name="folder-open" size={13} />
                      <span className="truncate">clerkbox</span>
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <span className="mr-1 hidden md:block rounded-md3-xs bg-dark-surfaceContainerHigh px-1.5 py-0.5 text-xs text-dark-onSurfaceVariant">
                    v4.5.0
                  </span>
                  <div className="relative mr-2 desktop-context">
                    <button
                      type="button"
                      aria-label={d('chat.contextUsageTitle')}
                      onClick={localOnly}
                      className="w-8 h-8 max-md:w-10 max-md:h-10 flex items-center justify-center rounded-md3-sm hover:bg-dark-surfaceContainerHigh transition-colors"
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 18 18"
                        className="-rotate-90"
                      >
                        <circle
                          cx="9"
                          cy="9"
                          r="7.25"
                          fill="none"
                          strokeWidth="2"
                          className="stroke-dark-onSurfaceVariant/25"
                          strokeDasharray={2 * Math.PI * 7.25}
                        />
                      </svg>
                    </button>
                  </div>
                  {iconButton(
                    'panel-right',
                    d('titlebar.toggleWorkbench'),
                    () => setWorkbench(!workbench),
                    16,
                    workbench,
                  )}
                  <div className="desktop-window-controls flex items-center gap-1">
                    {iconButton(
                      'minus',
                      d('titlebar.windowMinimize'),
                      localOnly,
                    )}
                    {iconButton(
                      'square',
                      d('titlebar.windowMaximize'),
                      localOnly,
                      14,
                    )}
                    {iconButton('x', d('titlebar.windowClose'), localOnly)}
                  </div>
                </div>
              </div>
            )}
            <div
              className={`workspace-main relative flex flex-1 min-h-0 min-w-0 overflow-hidden ${isVibe ? 'vibe-workspace' : ''}`}
            >
              <div
                className={`workspace-chat min-h-0 min-w-0 flex-1 overflow-hidden ${isVibe ? 'vibe-reading-surface' : ''}`}
              >
                <div
                  className={`relative flex min-h-0 flex-col h-full overflow-hidden ${isVibe ? 'bg-transparent' : 'bg-dark-surface'}`}
                >
                  {empty ? (
                    <div
                      className={`relative z-10 flex-1 min-h-0 overflow-y-auto ${isVibe ? 'vibe-empty-layout' : ''}`}
                    >
                      <div
                        className={`flex min-h-full flex-col items-center justify-center px-4 py-8 sm:px-8 sm:py-12 ${isVibe ? 'vibe-empty-inner' : ''}`}
                      >
                        <div
                          className={`w-full max-w-3xl ${isVibe ? 'vibe-empty-content' : ''}`}
                        >
                          <div
                            className={isVibe ? 'vibe-empty-intro' : undefined}
                          >
                            <header
                              className={
                                isVibe ? 'vibe-welcome' : 'mb-7 sm:mb-8'
                              }
                            >
                              {isVibe ? (
                                <>
                                  <span className="text-ui-xs font-medium tracking-widest text-white/50">
                                    ClerkBox · VIBE
                                  </span>
                                  <h3 className="mt-4 text-ui-2xl font-medium tracking-tight text-white/90">
                                    {d('vibe.welcomeTitle')}
                                  </h3>
                                  <p className="mt-3 max-w-md text-ui-sm leading-relaxed text-white/60">
                                    {d('vibe.welcomeDescription')}
                                  </p>
                                </>
                              ) : (
                                <>
                                  <div className="mb-4 flex items-center gap-2.5">
                                    <img
                                      src="/product/new-chat-icon.webp"
                                      alt=""
                                      className="w-9 h-9 rounded-md3-md object-cover"
                                    />
                                    <span className="text-ui-xs font-medium text-dark-onSurfaceVariant/60">
                                      {d('shell.welcomeEyebrow')}
                                    </span>
                                  </div>
                                  <h3 className="text-ui-2xl font-semibold tracking-tight text-dark-onSurface">
                                    {d(
                                      general
                                        ? 'chat.emptyWelcomeGeneral'
                                        : 'chat.emptyWelcome',
                                    )}
                                  </h3>
                                  <p className="mt-3 max-w-xl text-ui-sm leading-relaxed text-dark-onSurfaceVariant">
                                    {d('shell.welcomeDescription')}
                                  </p>
                                </>
                              )}
                            </header>
                          </div>
                          {composer}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="relative flex-1 min-h-0 flex flex-col overflow-clip">
                        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 pb-6">
                          {!fixture.removed && session !== 'new' && (
                            <div className="pt-6">
                              <div className="flex flex-col gap-4">
                                {userMessage(prompt, true)}
                                <div className="message-action-scope flex w-full min-w-0 flex-col gap-4">
                                  {toolTrace}
                                  <div
                                    className={`min-w-0 break-words py-1 text-ui-sm leading-relaxed ${isVibe ? 'text-white/90' : 'text-dark-onSurface'}`}
                                  >
                                    <div className="markdown-body">
                                      <p>
                                        {t(
                                          session === 'research'
                                            ? 'demo.researchResponse'
                                            : 'demo.response',
                                        )}
                                      </p>
                                      <ol>
                                        <li>{t('demo.stepOne')}</li>
                                        <li>{t('demo.stepTwo')}</li>
                                        <li>{t('demo.stepThree')}</li>
                                      </ol>
                                    </div>
                                  </div>
                                  <div className="message-action-bar flex items-center gap-1 mt-0.5 pl-0.5">
                                    {actionButton(
                                      'copy',
                                      d('common.copy'),
                                      () => void copy(assistantText),
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                          {fixture.messages.map((message, index) => (
                            <div className="pt-6" key={index}>
                              {userMessage(
                                message.content,
                                false,
                                message.attachment,
                                message.plan,
                              )}
                            </div>
                          ))}
                          <div className="pt-6" />
                        </div>
                      </div>
                      {composer}
                    </>
                  )}
                  {empty && !isVibe && <DesktopThemeWaves />}
                </div>
              </div>
              {workbench && (
                <aside
                  aria-label={d('workbench.panelAria')}
                  className={`workbench-panel flex flex-col desktop-workbench ${isVibe ? 'vibe-workbench-panel liquid-glass-strong border-white/15 text-white' : 'border-l border-dark-onSurfaceVariant/10 bg-dark-surfaceDim'}`}
                >
                  <div
                    className={`relative z-10 flex min-h-12 shrink-0 items-center gap-1 px-2 py-1.5 ${isVibe ? '' : 'bg-dark-surfaceContainer/40'}`}
                  >
                    <div
                      role="tablist"
                      aria-label={d('workbench.panelAria')}
                      className="flex min-w-0 flex-1 flex-wrap items-center gap-1"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected="true"
                        className={`md-focus flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-md3-sm border px-1.5 text-ui-xs ${isVibe ? 'border-white/15 bg-white/15 text-white' : 'border-dark-onSurfaceVariant/10 bg-dark-surface text-dark-onSurface'}`}
                      >
                        <I name="folder-open" size={14} />
                        {d('workbench.tabFiles')}
                      </button>
                      {[
                        ['workbench.tabOutline', 'layers'],
                        ['workbench.tabSideChat', 'message-square'],
                        ['workbench.tabGit', 'git-branch'],
                        ['workbench.tabBrowser', 'globe'],
                      ].map(([label, icon]) => (
                        <button
                          key={label}
                          type="button"
                          role="tab"
                          aria-selected="false"
                          onClick={localOnly}
                          className={`md-focus flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-md3-sm border px-1.5 text-ui-xs ${isVibe ? 'border-white/10 text-white/60' : 'border-transparent text-dark-onSurfaceVariant hover:bg-dark-surfaceContainerHigh'}`}
                        >
                          <I name={icon} size={14} />
                          {d(label)}
                        </button>
                      ))}
                    </div>
                    {iconButton('plus', d('workbench.addMenu'), localOnly, 15)}
                    {iconButton(
                      'panel-right',
                      d('titlebar.toggleWorkbench'),
                      () => setWorkbench(false),
                      15,
                    )}
                  </div>
                  <div className="flex h-full min-h-0">
                    <div className="h-full w-[32%] min-w-[112px] max-w-56 overflow-y-auto border-r border-dark-onSurfaceVariant/10">
                      <div className="py-1">
                        <div className="flex items-center justify-between px-2 mb-2">
                          <span className="text-xs text-dark-onSurfaceVariant/50 truncate flex-1">
                            D:\Projects\clerkbox
                          </span>
                        </div>
                        <div className="flex items-center gap-1 py-1 px-2 text-xs">
                          <I name="chevron-down" size={12} />
                          <I name="folder-open" size={14} />
                          <span>clerkbox</span>
                        </div>
                        <button
                          type="button"
                          onClick={localOnly}
                          className="flex items-center gap-2 py-1 pl-7 text-xs text-dark-onSurfaceVariant"
                        >
                          <I name="file-text" size={14} />
                          brief.md
                        </button>
                      </div>
                    </div>
                    <div className="relative flex h-full min-w-0 flex-1 flex-col">
                      <div className="flex min-h-11 items-center gap-2 border-b border-dark-onSurfaceVariant/10 px-2 py-1 text-ui-xs">
                        {iconButton(
                          'panel-left-close',
                          d('workbench.hideFileList'),
                          localOnly,
                          14,
                        )}
                      </div>
                      <div className="flex h-full flex-col items-center justify-center gap-3 px-5 py-6 text-ui-sm text-center text-dark-onSurfaceVariant">
                        <I name="file" size={28} className="opacity-60" />
                        <span className="leading-relaxed">
                          {d('workbench.previewEmpty')}
                        </span>
                      </div>
                    </div>
                  </div>
                </aside>
              )}
            </div>
          </div>
          {drawer && (
            <div className="desktop-drawer">
              <button
                type="button"
                className="desktop-drawer-backdrop"
                aria-label={d('common.close')}
                onClick={() => setDrawer(false)}
              />
              <div className="desktop-drawer-panel">{sidebar}</div>
            </div>
          )}
        </div>
        {more && (
          <dialog
            ref={moreRef}
            aria-label={d('vibe.moreActions')}
            className="desktop-more vibe-popover vibe-more liquid-glass-strong"
            onCancel={(event) => cancelDialog(event, () => setMore(false))}
            onClick={(event) => {
              if (event.target === event.currentTarget) setMore(false)
            }}
          >
            <button
              type="button"
              onClick={() => {
                setMore(false)
                localOnly()
              }}
            >
              <I name="settings" size={16} />
              {d('sidebar.settings')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMore(false)
                localOnly()
              }}
            >
              <I name="maximize" size={16} />
              {d('vibe.fullscreen')}
            </button>
            <button type="button" onClick={() => setMode('work')}>
              <I name="log-out" size={16} />
              {d('vibe.exit')}
            </button>
          </dialog>
        )}
        {searchOpen && (
          <dialog
            ref={searchRef}
            aria-label={d('commands.palette')}
            className={`desktop-search flex max-h-[78dvh] w-full max-w-xl flex-col overflow-hidden rounded-md3-lg border shadow-elevation-3 outline-none ${isVibe ? 'liquid-glass-strong text-white' : 'border-dark-onSurfaceVariant/15 bg-dark-surface text-dark-onSurface'}`}
            onCancel={(event) =>
              cancelDialog(event, () => setSearchOpen(false))
            }
            onClick={(event) => {
              if (event.target === event.currentTarget) setSearchOpen(false)
            }}
          >
            <div
              className={`flex shrink-0 items-center gap-3 border-b px-4 ${isVibe ? 'border-white/15' : 'border-dark-onSurfaceVariant/10'}`}
            >
              <I
                name="search"
                size={16}
                className="shrink-0 text-dark-onSurfaceVariant/60"
              />
              <input
                autoFocus
                role="combobox"
                aria-label={d('commandPalette.placeholder')}
                aria-autocomplete="list"
                aria-expanded="true"
                aria-controls={`${id}-search-list`}
                aria-activedescendant={
                  searchMatches.length
                    ? `${id}-search-${Math.min(searchIndex, searchMatches.length - 1)}`
                    : undefined
                }
                placeholder={d('commandPalette.placeholder')}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setSearchIndex(0)
                }}
                onKeyDown={(event) => {
                  if (
                    event.nativeEvent.isComposing ||
                    event.nativeEvent.keyCode === 229
                  )
                    return
                  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    event.preventDefault()
                    setSearchIndex(
                      (index) =>
                        (index +
                          (event.key === 'ArrowDown' ? 1 : -1) +
                          Math.max(1, searchMatches.length)) %
                        Math.max(1, searchMatches.length),
                    )
                  } else if (event.key === 'Enter' && searchMatches.length) {
                    event.preventDefault()
                    switchChat(
                      searchMatches[
                        Math.min(searchIndex, searchMatches.length - 1)
                      ],
                    )
                  }
                }}
                className={`h-14 min-w-0 flex-1 bg-transparent text-ui-base outline-none ${isVibe ? 'placeholder:text-white/50' : 'placeholder:text-dark-onSurfaceVariant/60'}`}
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label={d('common.close')}
                className="md-focus flex h-9 w-9 shrink-0 items-center justify-center rounded-md3-sm text-dark-onSurfaceVariant hover:bg-dark-surfaceContainer"
              >
                <I name="x" size={17} />
              </button>
            </div>
            <div
              id={`${id}-search-list`}
              role="listbox"
              aria-label={d('commands.palette')}
              className="min-h-0 overflow-y-auto overscroll-contain p-2"
            >
              {searchMatches.length === 0 ? (
                <p className="px-4 py-10 text-center text-ui-sm opacity-60">
                  {d('commandPalette.noResults')}
                </p>
              ) : (
                <p
                  role="presentation"
                  className="px-3 pb-2 pt-3 text-ui-xs font-medium opacity-60"
                >
                  {d(
                    search.trim()
                      ? 'commandPalette.sessions'
                      : 'commandPalette.recentSessions',
                  )}
                </p>
              )}
              {searchMatches.map((value, index) => (
                <button
                  key={value}
                  id={`${id}-search-${index}`}
                  type="button"
                  role="option"
                  aria-selected={
                    index === Math.min(searchIndex, searchMatches.length - 1)
                  }
                  tabIndex={-1}
                  onMouseEnter={() => setSearchIndex(index)}
                  className={`flex min-h-11 w-full items-center gap-3 rounded-md3-sm px-3 py-2.5 text-left text-ui-sm transition-colors ${index === searchIndex ? (isVibe ? 'bg-white/15 text-white' : 'bg-dark-surfaceContainerHigh text-dark-onSurface') : isVibe ? 'text-white/75' : 'text-dark-onSurfaceVariant'}`}
                  onClick={() => switchChat(value)}
                >
                  <I
                    name="message-square"
                    size={15}
                    className="shrink-0 opacity-60"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">
                      {t(
                        `demo.${value === 'homepage' ? 'sessionTitle' : 'researchTitle'}`,
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-ui-xs opacity-60">
                      clerkbox
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <div
              className={`flex shrink-0 items-center gap-4 border-t px-4 py-3 text-ui-xs ${isVibe ? 'border-white/15 text-white/60' : 'border-dark-onSurfaceVariant/10 text-dark-onSurfaceVariant/60'}`}
            >
              <span className="inline-flex items-center gap-1">
                <I name="arrow-up" size={12} />
                <I name="arrow-down" size={12} />
                {d('commandPalette.navigate')}
              </span>
              <span className="inline-flex items-center gap-1">
                <I name="corner-down-left" size={13} />
                {d('commandPalette.execute')}
              </span>
              <span className="ml-auto tabular-nums" role="status">
                {d('commandPalette.resultCount', {
                  count: searchMatches.length,
                })}
              </span>
            </div>
          </dialog>
        )}

        {recallOpen && (
          <dialog
            ref={recallRef}
            className="desktop-rewind"
            aria-labelledby={`${id}-rewind-title`}
            aria-describedby={`${id}-rewind-description`}
            onCancel={(event) =>
              cancelDialog(event, () => setRecallOpen(false))
            }
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing && event.key === 'Escape')
                event.preventDefault()
              if (
                event.key === 'Enter' &&
                (event.ctrlKey || event.metaKey) &&
                !event.nativeEvent.isComposing
              )
                recall()
            }}
          >
            <div className="shrink-0 px-5 py-4 border-b border-dark-onSurfaceVariant/10 flex items-center gap-2">
              <h2
                id={`${id}-rewind-title`}
                className="flex-1 text-sm font-semibold"
              >
                {d('chat.rewind.recallTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setRecallOpen(false)}
                aria-label={d('common.close')}
                className="md-focus flex h-9 w-9 shrink-0 items-center justify-center rounded-md3-sm text-dark-onSurfaceVariant hover:bg-dark-surfaceContainerHigh"
              >
                <I name="x" size={15} />
              </button>
            </div>
            <div className="min-h-0 px-5 py-4 overflow-y-auto space-y-4 text-ui-sm leading-relaxed">
              <p
                id={`${id}-rewind-description`}
                className="text-dark-onSurfaceVariant"
              >
                {d('chat.rewind.willRemove', {
                  count: 2 + fixture.messages.length,
                })}
              </p>
              <section className="min-w-0 rounded-md3-md border border-dark-onSurfaceVariant/10 bg-dark-surfaceContainer/60 px-3 py-3">
                <h3 className="mb-2 text-ui-xs font-medium text-dark-onSurfaceVariant">
                  {d('chat.rewind.selectedMessage')}
                </h3>
                <p className="text-ui-sm whitespace-pre-wrap">{prompt}</p>
                <div className="mt-2 flex min-w-0 flex-wrap gap-1.5 text-ui-xs text-dark-onSurfaceVariant">
                  <span className="rounded-md3-xs bg-md-primary/10 px-2 py-1 text-md-primary">
                    {d('chat.rewind.selectedTaskMode', { mode: 'Plan' })}
                  </span>
                  <span className="rounded-md3-xs bg-dark-surfaceContainerHigh px-2 py-1">
                    brief.md
                  </span>
                </div>
              </section>
              <p className="text-dark-onSurfaceVariant/75">
                {d('chat.rewind.restoreDraft')}
              </p>
              <label className="flex items-start gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={withFiles}
                  onChange={(event) => setWithFiles(event.target.checked)}
                />
                <span className="text-dark-onSurfaceVariant">
                  {d('chat.rewind.withFiles')}
                </span>
              </label>
              {!withFiles && (
                <p className="text-[11px] text-dark-onSurfaceVariant/70">
                  {d('chat.rewind.filesKept')}
                </p>
              )}
              <div>
                <div className="text-[11px] font-medium mb-1 text-dark-onSurfaceVariant">
                  {d(
                    withFiles
                      ? 'chat.rewind.willRestore'
                      : 'chat.rewind.affectedFiles',
                    { count: 1 },
                  )}
                </div>
                <div className="flex items-center justify-between gap-3 font-mono text-[11px] text-dark-onSurfaceVariant/85">
                  <span>…/src/App.tsx</span>
                  <span className="opacity-70">428 B</span>
                </div>
              </div>
              {(fixture.draft.trim() || fixture.attachment || fixture.plan) && (
                <p role="alert" className="text-ui-xs text-md-error">
                  {d('chat.rewind.draftConflict')}
                </p>
              )}
            </div>
            <div className="shrink-0 flex flex-wrap items-center justify-end gap-2 px-5 py-4 border-t border-dark-onSurfaceVariant/10 bg-dark-surfaceContainer/40">
              <button
                type="button"
                autoFocus
                onClick={() => setRecallOpen(false)}
                className="md-focus min-h-10 max-md:min-h-11 px-4 py-2 rounded-md3-sm text-sm text-dark-onSurfaceVariant hover:bg-dark-surfaceContainerHigh"
              >
                {d('chat.rewind.cancel')}
              </button>
              <button
                type="button"
                disabled={
                  !!fixture.draft.trim() || fixture.attachment || fixture.plan
                }
                onClick={recall}
                className="md-focus min-h-10 max-md:min-h-11 px-4 py-2 rounded-md3-sm text-sm font-medium bg-md-error text-white hover:bg-md-error/90 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {d('chat.rewind.confirm')}
              </button>
            </div>
          </dialog>
        )}
        {customize && (
          <dialog
            ref={customizeRef}
            className="desktop-customize isolate overflow-y-auto"
            data-theme="dark"
            aria-labelledby={`${id}-customize-title`}
            onCancel={(event) => cancelDialog(event, () => setCustomize(false))}
          >
            <Glass
              aria-hidden="true"
              variant="regular"
              style={glassTint(glassTransparency)}
              className="vibe-material vibe-material-panel"
            />
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 p-5">
              <div className="min-w-0">
                <h2
                  id={`${id}-customize-title`}
                  className="text-ui-lg font-semibold"
                >
                  {d('vibe.customizeTitle')}
                </h2>
                <p className="mt-1 text-ui-xs leading-relaxed text-white/60">
                  {d('vibe.settingsDescription')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomize(false)}
                aria-label={d('common.close')}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md3-sm text-white/70 hover:bg-white/10"
              >
                <I name="x" size={18} />
              </button>
            </header>
            <div className="mx-5 mt-4 flex shrink-0 gap-1 rounded-md3-md bg-black/20 p-1" role="tablist" aria-label={d('vibe.customizeTitle')}>
              <button
                type="button"
                role="tab"
                aria-selected={vibeTab === 'background'}
                onClick={() => setVibeTab('background')}
                className={`flex min-h-10 flex-1 items-center justify-center gap-2 rounded-md3-sm px-3 py-2 text-ui-xs ${vibeTab === 'background' ? 'bg-white/10 font-medium text-white' : 'text-white/60 hover:text-white/80'}`}
              >
                <I name="image" size={15} />
                {d('vibe.tabBackground')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={vibeTab === 'audio'}
                onClick={() => setVibeTab('audio')}
                className={`flex min-h-10 flex-1 items-center justify-center gap-2 rounded-md3-sm px-3 py-2 text-ui-xs ${vibeTab === 'audio' ? 'bg-white/10 font-medium text-white' : 'text-white/60 hover:text-white/80'}`}
              >
                <I name="music-2" size={15} />
                {d('vibe.tabAudio')}
              </button>
            </div>
            {vibeTab === 'background' ? (
              <div className="p-5 space-y-4">
                <fieldset>
                  <legend className="mb-2 text-ui-xs font-medium text-white/80">
                    {d('vibe.backgroundSource')}
                  </legend>
                  <div className="grid grid-cols-3 gap-2">
                    {(['single', 'slideshow', 'glass'] as const).map((value) => (
                      <label
                        key={value}
                        className={`flex cursor-pointer min-h-10 items-center justify-center gap-2 rounded-md3-sm border px-3 py-2 text-ui-xs ${reading === value ? 'border-white/40 bg-white/10' : 'border-white/15'}`}
                      >
                        <input
                          type="radio"
                          name={`${id}-background`}
                          checked={reading === value}
                          onChange={() => setReading(value)}
                          className="accent-white"
                        />
                        {d(
                          `vibe.${value === 'single' ? 'bgModeSingle' : value === 'slideshow' ? 'bgModeSlideshow' : 'bgModeGlass'}`,
                        )}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="flex items-center gap-3 rounded-md3-md border border-white/10 bg-black/10 p-3">
                  <img
                    src="/product/vibe-background.jpg"
                    alt=""
                    className="h-12 w-16 shrink-0 rounded-md3-sm object-cover"
                  />
                  <div className="min-w-0 flex-1 text-ui-xs">
                    <p className="text-white/60">{d('vibe.background')}</p>
                    <p className="mt-0.5 truncate font-medium text-white/90">
                      {d('vibe.forest')}
                    </p>
                    <p className="mt-0.5 text-white/55">{d('vibe.builtinImage')}</p>
                  </div>
                </div>
                <div className="space-y-2 border-t border-white/10 pt-4">
                  <label className="block space-y-2 text-ui-xs text-white/80">
                    <span className="flex items-center justify-between gap-3">
                      <span>{d('vibe.glassTransparency')}</span>
                      <output>{glassTransparency}%</output>
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={glassTransparency}
                      aria-label={d('vibe.glassTransparency')}
                      onChange={(event) =>
                        setGlassTransparency(Number(event.target.value))
                      }
                      className="h-8 w-full cursor-pointer accent-white"
                    />
                  </label>
                  <p className="text-ui-xs leading-relaxed text-white/50">
                    {d('vibe.glassTransparencyHint')}
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-ui-xs text-white/50">
                      {t('demo.vibeBackgroundNote')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setGlassTransparency(38)}
                      className="shrink-0 rounded-md3-sm px-2.5 py-1.5 text-ui-xs text-white/80 hover:bg-white/10"
                    >
                      {d('vibe.resetGlass')}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                <p className="text-ui-sm font-medium text-white/90">
                  {d('vibe.audioSource')}
                </p>
                <div className="flex flex-wrap gap-2 text-ui-xs">
                  <span className="rounded-md3-sm bg-white/15 px-3 py-1.5 font-medium text-white">
                    {d('vibe.sourceOff')}
                  </span>
                  <span className="rounded-md3-sm border border-white/15 px-3 py-1.5 text-white/70">
                    {d('vibe.sourceFile')}
                  </span>
                  <span className="rounded-md3-sm border border-white/15 px-3 py-1.5 text-white/70">
                    {d('vibe.sourceFolder')}
                  </span>
                  <span className="rounded-md3-sm border border-white/15 px-3 py-1.5 text-white/70">
                    {d('vibe.sourceUrl')}
                  </span>
                  <span className="rounded-md3-sm border border-white/15 px-3 py-1.5 text-white/70">
                    {d('vibe.audioModeSystem')}
                  </span>
                </div>
                <p className="text-ui-xs leading-relaxed text-white/70">
                  {d('vibe.audioSilentHint')}
                </p>
                <button
                  type="button"
                  onClick={localOnly}
                  className="flex min-h-10 w-full items-center justify-center gap-2 rounded-md3-sm bg-white/15 px-3 py-2 text-ui-xs font-medium text-white hover:bg-white/20"
                >
                  <I name="music-2" size={15} />
                  {d('vibe.openPlayer')}
                </button>
              </div>
            )}
          </dialog>
        )}
      </div>
      <div className="product-demo-caption">
        <span>{t(`demo.${mode}Caption`)}</span>
        <small>
          {t('demo.disclaimer')}{' '}
          <button
            type="button"
            onClick={() => {
              setChats({ homepage: fresh(), research: fresh(), new: fresh() })
              setDeleted([])
              setSession('homepage')
              setFilesRestored(false)
              setNotice(t('demo.resetNotice'))
            }}
          >
            {t('demo.reset')}
          </button>
        </small>
      </div>
      <div className="product-demo-notice" role="status">
        {notice || (filesRestored ? t('demo.fileRestored') : '')}
      </div>
    </div>
  )
}
