import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// `public/index.html` is the SPA shell Expo serves for every web route: the
// dev server and `expo export` replace its `%WEB_TITLE%` / `%LANG_ISO_CODE%`
// placeholders. The keyboard behavior lives entirely in its viewport meta.
const WEB_SHELL = readFileSync(join(__dirname, '../../../../../public/index.html'), 'utf8')
const VIEWPORT_META = WEB_SHELL.match(/<meta\s+name="viewport"[\s\S]*?\/>/)?.[0] ?? ''

// Browsers ignore unknown `interactive-widget` values and fall back to resizing
// the layout viewport, which squeezes the page and carries the bottom chrome
// above the keyboard. Only these three keywords exist.
const VALID_INTERACTIVE_WIDGET =
  /interactive-widget=(overlays-content|resizes-content|resizes-visual)\b/

describe('web shell viewport meta', () => {
  test('uses a keyword browsers actually understand', () => {
    expect(VIEWPORT_META).toMatch(VALID_INTERACTIVE_WIDGET)
  })

  test('overlays the keyboard instead of shrinking the layout viewport', () => {
    expect(VIEWPORT_META).toContain('interactive-widget=overlays-content')
  })
})
