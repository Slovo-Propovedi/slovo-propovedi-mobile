import { createCtx } from '@reatom/framework'
import { act, screen } from '@testing-library/react-native'
import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { distinctValuesAtom } from 'features/sermon-search/model-distinctValues'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { searchHistoryAtom, type SearchHistoryEntry } from 'entities/search-history'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { renderWithProviders } from 'shared/mocks'
import { INDENTS } from 'shared/ui/theme'
import { SearchHintsRow } from './SearchHintsRow'

jest.mock('features/sermon-search', () => ({
  useSearchSuggestions: (query: string) => {
    const normalized = query.trim().toLowerCase()

    return normalized === 'вера'
      ? [{ avatar: null, category: 'preacher', id: 'hint-1', value: 'Вера' }]
      : []
  },
}))

const RESULTS_HINT = 'по результатам'
const SUGGESTIONS_HINT = 'по подсказкам'
const BOTH_HINT = 'по подсказкам и результатам'
const RESULTS_QUERY = 'вера'
const HISTORY_ENTRY: SearchHistoryEntry = {
  savedAt: 1,
  sermon: {
    artist: 'Иван',
    artwork: null,
    audioUrl: 'https://example.com/sermon.mp3',
    id: 'sermon-1',
    title: 'Проповедь о вере',
  },
}

const renderRow = async ({
  history = [],
  isKeyboardFocus = true,
  isListFocusWithin = true,
  isPlayerExpanded = false,
  query = RESULTS_QUERY,
  scope = 'listen' as const,
  showResults = true,
  showSuggestions = false,
}: {
  history?: SearchHistoryEntry[]
  isKeyboardFocus?: boolean
  isListFocusWithin?: boolean
  isPlayerExpanded?: boolean
  query?: string
  scope?: 'listen' | 'read'
  showResults?: boolean
  showSuggestions?: boolean
} = {}) => {
  const ctx = createCtx()
  isKeyboardFocusAtom(ctx, isKeyboardFocus)
  isPlayerExpandedAtom(ctx, isPlayerExpanded)
  distinctValuesAtom(ctx, { artists: ['Вера'], books: [], preachers: [] })
  searchHistoryAtom(ctx, history)

  const buildElement = (props?: { isListFocusWithin?: boolean }) => (
    <SearchHintsRow
      query={query}
      scope={scope}
      showResults={showResults}
      showSuggestions={showSuggestions}
      isListFocusWithin={props?.isListFocusWithin ?? isListFocusWithin}
    />
  )
  const result = await renderWithProviders(buildElement(), { ctx })

  return { ...result, buildElement, ctx }
}

const findStyleAncestor = (
  node: unknown,
  predicate: (style: Record<string, unknown>) => boolean,
): Record<string, unknown> | undefined => {
  let current = node as {
    parent?: unknown
    props?: { style?: StyleProp<ViewStyle> }
  } | null
  while (current) {
    const style = StyleSheet.flatten(current.props?.style) as Record<string, unknown> | undefined
    if (style !== undefined && predicate(style)) return style
    current = current.parent as typeof current
  }
  return undefined
}

const findOverlayStyle = (node: unknown) =>
  findStyleAncestor(node, style => style.position === 'absolute')

const findChipStyle = (node: unknown) =>
  findStyleAncestor(
    node,
    style => style.flexDirection === 'row' && style.borderRadius !== undefined,
  )

describe('<SearchHintsRow>', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('hides while focus stays in the field (typing), even with suggestions and results', async () => {
    await renderRow({
      isListFocusWithin: false,
      query: RESULTS_QUERY,
      showResults: true,
      showSuggestions: true,
    })

    expect(screen.queryByText(BOTH_HINT)).toBeNull()
    expect(screen.queryByText(SUGGESTIONS_HINT)).toBeNull()
    expect(screen.queryByText(RESULTS_HINT)).toBeNull()
  })

  test('shows the combined wording when focus is inside the list and both sections are present', async () => {
    await renderRow({ query: RESULTS_QUERY, showResults: true, showSuggestions: true })

    expect(screen.getByText('Tab')).toBeTruthy()
    expect(screen.getByText('к плееру')).toBeTruthy()
    expect(screen.getByText('↑/↓')).toBeTruthy()
    expect(screen.getByText(BOTH_HINT)).toBeTruthy()
  })

  test('shows the suggestions wording when focus is inside the list with only suggestions', async () => {
    await renderRow({
      isListFocusWithin: true,
      query: RESULTS_QUERY,
      showResults: false,
      showSuggestions: true,
    })

    expect(screen.getByText(SUGGESTIONS_HINT)).toBeTruthy()
    expect(screen.queryByText(BOTH_HINT)).toBeNull()
    expect(screen.queryByText(RESULTS_HINT)).toBeNull()
  })

  test('hides again when focus leaves the list', async () => {
    const { buildElement } = await renderRow({ query: RESULTS_QUERY })

    expect(screen.getByText(RESULTS_HINT)).toBeTruthy()

    await act(async () => {
      screen.rerender(buildElement({ isListFocusWithin: false }))
    })

    expect(screen.queryByText(RESULTS_HINT)).toBeNull()
  })

  test('floats above the list without covering row content or reserving layout space', async () => {
    await renderRow({ query: RESULTS_QUERY })

    const wording = screen.getByText(RESULTS_HINT)
    const overlay = findOverlayStyle(wording)

    expect(overlay).toMatchObject({
      alignItems: 'center',
      justifyContent: 'flex-end',
      left: 0,
      paddingHorizontal: INDENTS.high,
      position: 'absolute',
      right: 0,
    })
    // The layer hangs above the list; its bottom edge sits inside the row's
    // top pill chrome, above the content inset (INDENTS.middle).
    expect(Number(overlay?.top)).toBeLessThan(0)
    expect(Number(overlay?.top) + Number(overlay?.height)).toBeLessThan(INDENTS.middle)
    // The dense chip keeps the pill short enough to fit the gap.
    expect(findChipStyle(wording)).toMatchObject({ paddingVertical: INDENTS.lowest })
  })

  test('hides when the query is empty', async () => {
    await renderRow({ query: '', showResults: true, showSuggestions: true })

    expect(screen.queryByText(RESULTS_HINT)).toBeNull()
  })

  test('counts the recent searches list as suggestions content', async () => {
    await renderRow({
      history: [HISTORY_ENTRY],
      query: 'ве',
      showResults: false,
      showSuggestions: false,
    })

    expect(screen.getByText(SUGGESTIONS_HINT)).toBeTruthy()
  })

  test('shows the results wording when only results are present', async () => {
    await renderRow({ query: RESULTS_QUERY, showResults: true, showSuggestions: false })

    expect(screen.getByText(RESULTS_HINT)).toBeTruthy()
    expect(screen.queryByText(SUGGESTIONS_HINT)).toBeNull()
    expect(screen.queryByText(BOTH_HINT)).toBeNull()
  })

  test('stays hidden while keyboard modality is disarmed (pointer focus)', async () => {
    await renderRow({ isKeyboardFocus: false })

    expect(screen.queryByText(RESULTS_HINT)).toBeNull()
  })

  test('hides while the fullscreen player covers the page and returns on collapse', async () => {
    const { ctx } = await renderRow({ query: RESULTS_QUERY })

    expect(screen.getByText(RESULTS_HINT)).toBeTruthy()

    await act(async () => {
      isPlayerExpandedAtom(ctx, true)
    })

    expect(screen.queryByText(RESULTS_HINT)).toBeNull()

    await act(async () => {
      isPlayerExpandedAtom(ctx, false)
    })

    expect(screen.getByText(RESULTS_HINT)).toBeTruthy()
  })

  test('hides in the read scope', async () => {
    await renderRow({ query: RESULTS_QUERY, scope: 'read' })

    expect(screen.queryByText(RESULTS_HINT)).toBeNull()
  })
})
