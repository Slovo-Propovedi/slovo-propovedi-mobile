import { act, waitFor } from '@testing-library/react-native'
import { coversMocks } from 'shared/api/generated'
import { renderHookWithProviders } from 'shared/mocks'
import { useCovers } from './useCovers'

const mockFetchPage = jest.fn()

jest.mock('shared/api', () => ({
  fetchCoversPage: (...args: unknown[]) => mockFetchPage(...args),
}))

jest.mock('shared/model/error-dialog', () => ({ reportError: jest.fn() }))

// The 400ms search debounce runs on a timer; `waitFor` advances it inside act.
jest.useFakeTimers()

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => (() => void) | void) => {
    const { useEffect } = jest.requireActual('react') as {
      useEffect: (effect: () => (() => void) | void, deps: unknown[]) => void
    }

    useEffect(callback, [callback])
  },
}))

const buildCover = (id: string) =>
  coversMocks.getCoversControllerCreateResponseMock({ id, label: null })

const page = (items: ReturnType<typeof buildCover>[], total = items.length, offset = 0) => ({
  items,
  limit: 30,
  offset,
  total,
})

describe('useCovers', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('appends the next page until total ends the list', async () => {
    mockFetchPage
      .mockResolvedValueOnce(page([buildCover('first')], 2))
      .mockResolvedValueOnce(page([buildCover('second')], 2, 1))

    const { result } = await renderHookWithProviders(() => useCovers())

    await waitFor(() => expect(result.current.covers).toHaveLength(1))

    await act(async () => {
      await result.current.loadMore()
    })

    expect(result.current.covers.map(cover => cover.id)).toEqual(['first', 'second'])
    expect(mockFetchPage).toHaveBeenLastCalledWith('', 1)
    expect(result.current.hasMore).toBe(false)

    await act(async () => {
      await result.current.loadMore()
    })

    expect(mockFetchPage).toHaveBeenCalledTimes(2)
  })

  test('reloads from offset zero with the debounced search term', async () => {
    mockFetchPage.mockResolvedValue(page([]))

    const { result } = await renderHookWithProviders(() => useCovers())

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(mockFetchPage).toHaveBeenCalledWith('', 0)

    await act(async () => {
      result.current.setSearch('Пасха')
      jest.advanceTimersByTime(400)
    })

    await waitFor(() => expect(mockFetchPage).toHaveBeenLastCalledWith('Пасха', 0))
  })

  test('resets the offset to zero on pull-to-refresh', async () => {
    mockFetchPage
      .mockResolvedValueOnce(page([buildCover('first')], 2))
      .mockResolvedValueOnce(page([buildCover('second')], 2, 1))
      .mockResolvedValueOnce(page([buildCover('first')], 2))

    const { result } = await renderHookWithProviders(() => useCovers())

    await waitFor(() => expect(result.current.covers).toHaveLength(1))

    await act(async () => {
      await result.current.loadMore()
    })
    expect(mockFetchPage).toHaveBeenLastCalledWith('', 1)

    await act(async () => {
      await result.current.refresh()
    })

    expect(mockFetchPage).toHaveBeenLastCalledWith('', 0)
  })
})
