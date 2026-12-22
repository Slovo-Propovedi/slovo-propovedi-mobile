import { createCtx } from '@reatom/framework'
import { act, screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { distinctValuesAtom } from 'features/sermon-search/model-distinctValues'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { searchHistoryAtom, type SearchHistoryEntry } from 'entities/search-history'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { renderWithProviders } from 'shared/mocks'
import { SearchHintsRow } from './SearchHintsRow'

jest.mock('features/sermon-search', () => ({
  useSearchSuggestions: (query: string) => {
    const normalized = query.trim().toLowerCase()

    return normalized === 'вера' ? [{ category: 'artist', value: 'Вера' }] : []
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
  isSubmitted = false,
  query = RESULTS_QUERY,
  scope = 'listen' as const,
  showResults = true,
  showSuggestions = false,
}: {
  history?: SearchHistoryEntry[]
  isKeyboardFocus?: boolean
  isListFocusWithin?: boolean
  isPlayerExpanded?: boolean
  isSubmitted?: boolean
  query?: string
  scope?: 'listen' | 'read'
  showResults?: boolean
  showSuggestions?: boolean
} = {}) => {
  const ctx = createCtx()
  isKeyboardFocusAtom(ctx, isKeyboardFocus)
  isPlayerExpandedAtom(ctx, isPlayerExpanded)
  distinctValuesAtom(ctx, { artists: ['Вера'], books: [] })
  searchHistoryAtom(ctx, history)

  const buildElement = () => (
    <SearchHintsRow
      query={query}
      scope={scope}
      showResults={showResults}
      isSubmitted={isSubmitted}
      showSuggestions={showSuggestions}
      isListFocusWithin={isListFocusWithin}
    />
  )
  const result = await renderWithProviders(buildElement(), { ctx })

  return { ...result, buildElement, ctx }
}

describe('<SearchHintsRow>', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('shows the combined wording when suggestions and results are both present', async () => {
    await renderRow({ query: RESULTS_QUERY, showResults: true, showSuggestions: true })

    expect(screen.getByText('Tab')).toBeTruthy()
    expect(screen.getByText('к плееру')).toBeTruthy()
    expect(screen.getByText('↑/↓')).toBeTruthy()
    expect(screen.getByText(BOTH_HINT)).toBeTruthy()
  })

  test('shows the suggestions wording when only suggestions are present', async () => {
    await renderRow({ query: RESULTS_QUERY, showResults: false, showSuggestions: true })

    expect(screen.getByText(SUGGESTIONS_HINT)).toBeTruthy()
    expect(screen.queryByText(BOTH_HINT)).toBeNull()
    expect(screen.queryByText(RESULTS_HINT)).toBeNull()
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

  test('stays hidden while keyboard modality is disarmed', async () => {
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

  test('hides when no content is rendered', async () => {
    await renderRow({ query: 'ве', showResults: false, showSuggestions: false })

    expect(screen.queryByText(SUGGESTIONS_HINT)).toBeNull()
  })

  test('hides while typing when focus is outside the list group', async () => {
    await renderRow({
      isListFocusWithin: false,
      query: RESULTS_QUERY,
      showResults: true,
      showSuggestions: true,
    })

    expect(screen.queryByText(BOTH_HINT)).toBeNull()
  })

  test('stays pinned after submit even without list focus', async () => {
    await renderRow({
      isListFocusWithin: false,
      isSubmitted: true,
      query: RESULTS_QUERY,
      showResults: true,
      showSuggestions: false,
    })

    expect(screen.getByText(RESULTS_HINT)).toBeTruthy()
  })
})
