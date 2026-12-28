import { createCtx } from '@reatom/framework'
import { act, waitFor } from '@testing-library/react-native'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { renderHookWithProviders, renderWithProviders } from 'shared/mocks'
import { searchInputRequestAtom, searchQueryAtom } from '../model'
import { setSearchFieldFocused } from '../model-searchField'
import { SearchBar } from '../ui/SearchBar'
import { useSearchUrlSync } from './useSearchUrlSync'

const mockSetParams = jest.fn()
let mockParams: { search?: string } = {}

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useLocalSearchParams: () => mockParams,
  usePathname: () => '/search',
  useRouter: () => ({
    setParams: (...args: unknown[]) => mockSetParams(...args),
  }),
}))

jest.mock('shared/api', () => ({
  mapAllSermonsResponse: jest.fn(),
  sermonsApi: {
    getSermons: () => ({
      sermonControllerFindAll: jest.fn(),
      sermonControllerGetDistinctValues: jest
        .fn()
        .mockResolvedValue({ artists: [], books: [], preachers: [] }),
    }),
  },
}))

const SEARCH_PLACEHOLDER = 'Проповеди, проповедники, название книги'

const syncHarness = () => {
  const Sync = () => {
    useSearchUrlSync()
    return null
  }
  return Sync
}

const DeepLinkSearch = () => {
  useSearchUrlSync()
  return <SearchBar showSuggestions={false} />
}

describe('useSearchUrlSync', () => {
  let platformSpy: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    mockParams = {}
    platformSpy = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    platformSpy.restore()
  })

  test('seeds search mode from a deep-linked ?search=', async () => {
    mockParams = { search: 'вера' }
    const ctx = createCtx()

    await renderHookWithProviders(() => useSearchUrlSync(), { ctx })
    await act(async () => {})

    expect(ctx.get(searchQueryAtom)).toBe('вера')
    expect(ctx.get(searchInputRequestAtom)?.text).toBe('вера')
    expect(mockSetParams).not.toHaveBeenCalled()
  })

  test('prefills the visible field from a deep-linked ?search= without echoing the URL', async () => {
    mockParams = { search: 'лиц' }
    const ctx = createCtx()

    const { getByPlaceholderText } = await renderWithProviders(<DeepLinkSearch />, { ctx })

    await waitFor(() => expect(getByPlaceholderText(SEARCH_PLACEHOLDER).props.value).toBe('лиц'))
    expect(ctx.get(searchQueryAtom)).toBe('лиц')
    expect(mockSetParams).not.toHaveBeenCalled()
  })

  test('does not fight a focused non-empty field when the URL param changes externally', async () => {
    const ctx = createCtx()
    const Sync = syncHarness()
    searchQueryAtom(ctx, 'моя')
    setSearchFieldFocused(ctx, true)
    const { rerender } = await renderWithProviders(<Sync />, { ctx })
    const requestBefore = ctx.get(searchInputRequestAtom)

    mockParams = { search: 'лиц' }
    await act(async () => {
      await rerender(<Sync />)
    })

    expect(ctx.get(searchQueryAtom)).toBe('моя')
    expect(ctx.get(searchInputRequestAtom)).toEqual(requestBefore)
  })

  test('adopts an external URL param while the field is not focused', async () => {
    const ctx = createCtx()
    const Sync = syncHarness()
    searchQueryAtom(ctx, 'моя')
    const { rerender } = await renderWithProviders(<Sync />, { ctx })

    mockParams = { search: 'лиц' }
    await act(async () => {
      await rerender(<Sync />)
    })

    expect(ctx.get(searchQueryAtom)).toBe('лиц')
    expect(ctx.get(searchInputRequestAtom)?.text).toBe('лиц')
  })

  test('does not re-seed when the mirrored query echoes back as the URL param', async () => {
    const ctx = createCtx()
    const Sync = syncHarness()
    const { rerender } = await renderWithProviders(<Sync />, { ctx })

    await act(async () => {
      searchQueryAtom(ctx, 'вера')
    })
    await waitFor(() => expect(mockSetParams).toHaveBeenCalledWith({ search: 'вера' }))
    const requestBefore = ctx.get(searchInputRequestAtom)

    mockParams = { search: 'вера' }
    await act(async () => {
      await rerender(<Sync />)
    })

    expect(ctx.get(searchInputRequestAtom)).toEqual(requestBefore)
    expect(ctx.get(searchQueryAtom)).toBe('вера')
  })

  test('mirrors a changed query into the current route params with a debounced setParams', async () => {
    const ctx = createCtx()
    await renderHookWithProviders(() => useSearchUrlSync(), { ctx })

    await act(async () => {
      searchQueryAtom(ctx, 'любовь')
    })

    await waitFor(() => expect(mockSetParams).toHaveBeenCalledWith({ search: 'любовь' }))
  })

  test('does not remount the screen that owns the focused input when the URL mirror fires', async () => {
    const ctx = createCtx()
    let mountCount = 0

    const FocusedField = () => {
      useEffect(() => {
        mountCount += 1
      }, [])

      return null
    }

    const Screen = () => {
      useSearchUrlSync()

      return <FocusedField />
    }

    await renderWithProviders(<Screen />, { ctx })

    await act(async () => {
      searchQueryAtom(ctx, 'любовь')
      await new Promise(resolve => setTimeout(resolve, 500))
    })

    expect(mockSetParams).toHaveBeenCalledWith({ search: 'любовь' })
    expect(mountCount).toBe(1)
  })

  test('strips the param when the query is cleared', async () => {
    mockParams = { search: 'вера' }
    const ctx = createCtx()
    await renderHookWithProviders(() => useSearchUrlSync(), { ctx })
    await act(async () => {})
    mockSetParams.mockClear()

    await act(async () => {
      searchQueryAtom(ctx, '')
    })

    await waitFor(() => expect(mockSetParams).toHaveBeenCalledWith({ search: undefined }))
  })

  test('is a no-op on native', async () => {
    platformSpy.restore()
    platformSpy = jest.replaceProperty(Platform, 'OS', 'ios')
    mockParams = { search: 'вера' }
    const ctx = createCtx()

    await renderHookWithProviders(() => useSearchUrlSync(), { ctx })
    await act(async () => {})

    expect(ctx.get(searchQueryAtom)).toBe('')
    expect(mockSetParams).not.toHaveBeenCalled()
  })
})
