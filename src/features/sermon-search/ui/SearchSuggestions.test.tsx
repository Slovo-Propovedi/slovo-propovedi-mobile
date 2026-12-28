import { createCtx } from '@reatom/framework'
import { act, fireEvent, waitFor } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { preachersMocks, sermonsMocks } from 'shared/api/generated'
import { renderWithProviders } from 'shared/mocks'
import { TAB_BAR_ISLAND_HEIGHT_EXPANDED } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { searchQueryAtom } from '../model'
import { distinctValuesAtom } from '../model-distinctValues'
import { SearchBar } from './SearchBar'
import { SearchSuggestions } from './SearchSuggestions'
import { SUGGESTION_AVATAR_SIZE } from './suggestionListMetrics'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

// Jest hoists mock factories above imports, so the factory may only reference
// `mock`-prefixed bindings. This alias keeps the namespace import intact.
const mockCreateDistinctValuesResponse =
  sermonsMocks.getSermonControllerGetDistinctValuesResponseMock

jest.mock('shared/api', () => ({
  mapAllSermonsResponse: jest.fn(),
  sermonsApi: {
    getSermons: () => ({
      sermonControllerFindAll: jest.fn(),
      sermonControllerGetDistinctValues: jest
        .fn()
        .mockResolvedValue(mockCreateDistinctValuesResponse()),
    }),
  },
}))

const SEARCH_PLACEHOLDER = 'Проповеди, проповедники, название книги'
const IVAN_ZLATOUST = 'Иван Златоуст'
const IOANN_KRONSHTADTSKY = 'Иоанн Кронштадтский'
const IVAN_HINT = preachersMocks.getPreacherControllerFindOneResponseMock({
  avatar: null,
  name: IVAN_ZLATOUST,
})
const IOANN_HINT = preachersMocks.getPreacherControllerFindOneResponseMock({
  avatar: null,
  name: IOANN_KRONSHTADTSKY,
})
const DISTINCT_VALUES = sermonsMocks.getSermonControllerGetDistinctValuesResponseMock({
  artists: [],
  books: ['Матфея', 'Иоанна'],
  preachers: [IVAN_HINT, IOANN_HINT],
})

const focusAndType = async (input: TestInstance, text: string) => {
  await act(async () => {
    fireEvent(input, 'focus')
  })
  await fireEvent.changeText(input, text)
}

const SCROLL_HOST_TYPES = new Set(['RCTScrollView', 'ScrollView'])

const findScrollAncestor = (element: TestInstance): TestInstance => {
  let current: null | TestInstance = element.parent

  while (current !== null) {
    if (SCROLL_HOST_TYPES.has(current.type)) return current
    current = current.parent
  }

  throw new Error('Expected a scroll host ancestor, none found')
}

describe('<SearchBar> suggestions', () => {
  test('shows suggestions matching the typed query', async () => {
    const ctx = createCtx()
    distinctValuesAtom(ctx, DISTINCT_VALUES)
    const { getByPlaceholderText, getByText, queryByText } = await renderWithProviders(
      <SearchBar />,
      { ctx },
    )

    await focusAndType(getByPlaceholderText(SEARCH_PLACEHOLDER), 'иван')

    expect(getByText(IVAN_ZLATOUST)).toBeTruthy()
    expect(getByText('проповедник')).toBeTruthy()
    expect(queryByText(IOANN_KRONSHTADTSKY)).toBeNull()
  })

  test('opens the dropdown upward, above the bottom search pill', async () => {
    const ctx = createCtx()
    distinctValuesAtom(ctx, DISTINCT_VALUES)
    const { getByPlaceholderText, getByText } = await renderWithProviders(<SearchBar />, { ctx })

    await focusAndType(getByPlaceholderText(SEARCH_PLACEHOLDER), 'иван')

    const dropdown = findScrollAncestor(getByText(IVAN_ZLATOUST))
    const dropdownStyle = StyleSheet.flatten(dropdown.props.style)

    expect(dropdownStyle.bottom).toBe(TAB_BAR_ISLAND_HEIGHT_EXPANDED + INDENTS.low)
    expect(dropdownStyle.top).toBeUndefined()
  })

  test('hides suggestions when the query is cleared', async () => {
    const ctx = createCtx()
    distinctValuesAtom(ctx, DISTINCT_VALUES)
    const { getByPlaceholderText, getByText, queryByText } = await renderWithProviders(
      <SearchBar />,
      { ctx },
    )
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await focusAndType(input, 'иван')
    expect(getByText(IVAN_ZLATOUST)).toBeTruthy()

    await fireEvent.changeText(input, '')
    expect(queryByText(IVAN_ZLATOUST)).toBeNull()
  })

  test('hides suggestions when nothing matches', async () => {
    const ctx = createCtx()
    distinctValuesAtom(ctx, DISTINCT_VALUES)
    const { getByPlaceholderText, queryByText } = await renderWithProviders(<SearchBar />, {
      ctx,
    })

    await focusAndType(getByPlaceholderText(SEARCH_PLACEHOLDER), 'zzz')

    expect(queryByText(IVAN_ZLATOUST)).toBeNull()
  })

  test('hides suggestions when the input loses focus', async () => {
    const ctx = createCtx()
    distinctValuesAtom(ctx, DISTINCT_VALUES)
    const { getByPlaceholderText, getByText, queryByText } = await renderWithProviders(
      <SearchBar />,
      { ctx },
    )
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await focusAndType(input, 'иван')
    expect(getByText(IVAN_ZLATOUST)).toBeTruthy()

    await act(async () => {
      fireEvent(input, 'blur')
    })
    expect(queryByText(IVAN_ZLATOUST)).toBeNull()
  })

  test('tapping a suggestion fills the input and the query atom', async () => {
    const ctx = createCtx()
    distinctValuesAtom(ctx, DISTINCT_VALUES)
    const { getByPlaceholderText, getByRole } = await renderWithProviders(<SearchBar />, { ctx })
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await focusAndType(input, 'иван')
    await fireEvent.press(getByRole('button', { name: /Иван Златоуст/ }))

    await waitFor(() => expect(input.props.value).toBe(IVAN_ZLATOUST))
    expect(ctx.get(searchQueryAtom)).toBe(IVAN_ZLATOUST)
  })

  test('hides the dropdown after a suggestion is selected', async () => {
    const ctx = createCtx()
    distinctValuesAtom(ctx, DISTINCT_VALUES)
    const { getByPlaceholderText, getByRole, queryByRole } = await renderWithProviders(
      <SearchBar />,
      { ctx },
    )
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await focusAndType(input, 'иван')
    await fireEvent.press(getByRole('button', { name: /Иван Златоуст/ }))

    expect(queryByRole('button', { name: /Иван Златоуст/ })).toBeNull()
  })
})

const SUGGESTION_SEPARATOR_TEST_ID = 'suggestion-separator'

describe('<SearchSuggestions> list variant', () => {
  const renderList = async (query: string, onSelect = jest.fn(), rowGutter?: number) => {
    const ctx = createCtx()
    distinctValuesAtom(ctx, DISTINCT_VALUES)
    const result = await renderWithProviders(
      <SearchSuggestions query={query} variant='list' onSelect={onSelect} rowGutter={rowGutter} />,
      { ctx },
    )

    return { ...result, onSelect }
  }

  test('renders the matching values and category captions', async () => {
    const { getByText, queryByText } = await renderList('иван')

    expect(getByText(IVAN_ZLATOUST)).toBeTruthy()
    expect(getByText('проповедник')).toBeTruthy()
    expect(queryByText(IOANN_KRONSHTADTSKY)).toBeNull()
  })

  test('caps the list height and keeps taps from dismissing the keyboard', async () => {
    const { getByText } = await renderList('иван')
    const list = findScrollAncestor(getByText(IVAN_ZLATOUST))

    expect(StyleSheet.flatten(list.props.style).maxHeight).toBe(240)
    expect(list.props.keyboardShouldPersistTaps).toBe('handled')
    expect(list.props.keyboardDismissMode).toBe('on-drag')
  })

  test('lays the rows out in flow without the popup chrome', async () => {
    const { getByText } = await renderList('иван')
    const listStyle = StyleSheet.flatten(findScrollAncestor(getByText(IVAN_ZLATOUST)).props.style)

    expect(listStyle.position).toBeUndefined()
    expect(listStyle.boxShadow).toBeUndefined()
    expect(listStyle.elevation).toBeUndefined()
    expect(listStyle.backgroundColor).toBeUndefined()
  })

  test('separates consecutive rows with hairline dividers', async () => {
    const { getAllByTestId } = await renderList('и')

    expect(getAllByTestId(SUGGESTION_SEPARATOR_TEST_ID)).toHaveLength(2)
  })

  test('reports the tapped suggestion to the caller', async () => {
    const { getByRole, onSelect } = await renderList('иван')

    await fireEvent.press(getByRole('button', { name: /Иван Златоуст/ }))

    expect(onSelect).toHaveBeenCalledWith({
      avatar: IVAN_HINT.avatar,
      category: 'preacher',
      id: IVAN_HINT.id,
      value: IVAN_HINT.name,
    })
  })

  test('passes the page row gutter to the suggestion rows', async () => {
    const { getByRole } = await renderList('иван', jest.fn(), INDENTS.high)
    const rowStyle = StyleSheet.flatten(getByRole('button', { name: /Иван Златоуст/ }).props.style)

    expect(rowStyle).toMatchObject({ paddingHorizontal: INDENTS.high + INDENTS.middle })
  })

  test('runs the separators from the suggestion text column to the right edge', async () => {
    const { getAllByTestId } = await renderList('и', jest.fn(), INDENTS.high)
    const separatorStyle = StyleSheet.flatten(
      getAllByTestId(SUGGESTION_SEPARATOR_TEST_ID)[0].props.style,
    )

    expect(separatorStyle).toMatchObject({
      marginLeft: INDENTS.high + INDENTS.middle + SUGGESTION_AVATAR_SIZE + INDENTS.middle,
      marginRight: 0,
    })
  })
})
