import {
  argbFromHex,
  hexFromArgb,
  redFromArgb,
  greenFromArgb,
  blueFromArgb,
  Hct,
  SchemeTonalSpot,
  MaterialDynamicColors,
} from '@material/material-color-utilities'

/** Presets identical to desktop src/lib/theme-engine.ts (Settings → Appearance). */
export const MACARON_PRESETS = [
  { id: 'classic', seed: '#5F6368' },
  { id: 'sakura', seed: '#F4A7B9' },
  { id: 'mint', seed: '#98D8C8' },
  { id: 'lavender', seed: '#B4A7D6' },
  { id: 'sky', seed: '#A7C7E7' },
  { id: 'peach', seed: '#FFB59E' },
  { id: 'cream', seed: '#F0D9A8' },
] as const

export const DEFAULT_CUSTOM_SEED = '#F4A7B9'

export type DemoThemeMode = 'light' | 'dark' | 'system'

export function resolveSeed(colorScheme: string, customSeedColor: string): string {
  if (colorScheme === 'custom') return customSeedColor || DEFAULT_CUSTOM_SEED
  return MACARON_PRESETS.find((p) => p.id === colorScheme)?.seed ?? MACARON_PRESETS[0].seed
}

function rgbComponents(argb: number): string {
  return `${redFromArgb(argb)} ${greenFromArgb(argb)} ${blueFromArgb(argb)}`
}

function buildScheme(seedHex: string, dark: boolean): SchemeTonalSpot {
  return new SchemeTonalSpot(Hct.fromInt(argbFromHex(seedHex)), dark, 0)
}

/**
 * Pure, scoped counterpart of desktop applyColorScheme: returns the exact
 * --md-* and mirrored --dark-* variables for a demo container's inline style.
 */
export function buildThemeVars(seedHex: string, dark: boolean): Record<string, string> {
  const scheme = buildScheme(seedHex, dark)
  const c = MaterialDynamicColors
  const argb = (color: (typeof c)['primary']) => color.getArgb(scheme)
  const entries: Array<[string, number]> = [
    ['--md-primary-rgb', argb(c.primary)],
    ['--md-onPrimary-rgb', argb(c.onPrimary)],
    ['--md-primaryContainer-rgb', argb(c.primaryContainer)],
    ['--md-onPrimaryContainer-rgb', argb(c.onPrimaryContainer)],
    ['--md-secondary-rgb', argb(c.secondary)],
    ['--md-onSecondary-rgb', argb(c.onSecondary)],
    ['--md-secondaryContainer-rgb', argb(c.secondaryContainer)],
    ['--md-onSecondaryContainer-rgb', argb(c.onSecondaryContainer)],
    ['--md-tertiary-rgb', argb(c.tertiary)],
    ['--md-onTertiary-rgb', argb(c.onTertiary)],
    ['--md-tertiaryContainer-rgb', argb(c.tertiaryContainer)],
    ['--md-onTertiaryContainer-rgb', argb(c.onTertiaryContainer)],
    ['--md-surface-rgb', argb(c.surface)],
    ['--md-surfaceDim-rgb', argb(c.surfaceDim)],
    ['--md-surfaceBright-rgb', argb(c.surfaceBright)],
    ['--md-surfaceContainer-rgb', argb(c.surfaceContainer)],
    ['--md-surfaceContainerHigh-rgb', argb(c.surfaceContainerHigh)],
    ['--md-surfaceContainerHighest-rgb', argb(c.surfaceContainerHighest)],
    ['--md-onSurface-rgb', argb(c.onSurface)],
    ['--md-onSurfaceVariant-rgb', argb(c.onSurfaceVariant)],
    ['--md-outline-rgb', argb(c.outline)],
    ['--md-outlineVariant-rgb', argb(c.outlineVariant)],
    ['--md-error-rgb', argb(c.error)],
    ['--md-onError-rgb', argb(c.onError)],
  ]
  const mirror: Array<[string, number]> = [
    ['--dark-surface-rgb', argb(c.surface)],
    ['--dark-surfaceDim-rgb', argb(c.surfaceDim)],
    ['--dark-surfaceBright-rgb', argb(c.surfaceBright)],
    ['--dark-surfaceContainer-rgb', argb(c.surfaceContainer)],
    ['--dark-surfaceContainerHigh-rgb', argb(c.surfaceContainerHigh)],
    ['--dark-surfaceContainerHighest-rgb', argb(c.surfaceContainerHighest)],
    ['--dark-onSurface-rgb', argb(c.onSurface)],
    ['--dark-onSurfaceVariant-rgb', argb(c.onSurfaceVariant)],
  ]
  const vars: Record<string, string> = {}
  for (const [name, value] of [...entries, ...mirror]) vars[name] = rgbComponents(value)
  return vars
}

/** Three-swatch preview identical to desktop schemeSwatches. */
export function schemeSwatches(seedHex: string): { primary: string; secondary: string; tertiary: string } {
  const scheme = buildScheme(seedHex, false)
  const c = MaterialDynamicColors
  return {
    primary: hexFromArgb(c.primary.getArgb(scheme)),
    secondary: hexFromArgb(c.secondaryContainer.getArgb(scheme)),
    tertiary: hexFromArgb(c.tertiaryContainer.getArgb(scheme)),
  }
}
