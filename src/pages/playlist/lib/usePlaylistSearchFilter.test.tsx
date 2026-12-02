import { act } from '@testing-library/react-native'
import { type SermonData } from 'entities/sermon'
import { renderHookWithProviders } from 'shared/mocks'
import { playlistSearchQueryAtom } from '../model'
import { usePlaylistSearchFilter } from './usePlaylistSearchFilter'

const DEBOUNCE_MS = 400

const buildSermon = (overrides: Partial<SermonData>): SermonData => ({
  artist: 'Автор',
  artwork: null,
  id: 'sermon',
  title: 'Проповедь',
  ...overrides,
})

const FAITH = buildSermon({ artist: 'Иоанн Златоуст', id: 'faith', title: 'О вере' })
const HOPE = buildSermon({ artist: 'Пётр', id: 'hope', title: 'О надежде' })
const SERMONS = [FAITH, HOPE]

const advanceDebounce = () =>
  act(async () => {
    jest.advanceTimersByTime(DEBOUNCE_MS)
  })

describe('usePlaylistSearchFilter', () => {
  beforeEach(() => {
    // RNTL flushes with setImmediate, which faking would deadlock.
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  test('a newly mounted screen starts empty although a frozen one still holds a query', async () => {
    const frozen = await renderHookWithProviders(() => usePlaylistSearchFilter(SERMONS))

    await act(async () => {
      playlistSearchQueryAtom(frozen.ctx, 'надежде')
    })
    await advanceDebounce()
    expect(frozen.result.current.filteredSermons).toEqual([HOPE])

    // React Navigation keeps the first playlist screen mounted while a second
    // one opens: the new screen must not inherit the frozen query.
    const fresh = await renderHookWithProviders(() => usePlaylistSearchFilter(SERMONS))

    expect(fresh.result.current.isQueryEmpty).toBe(true)
    await advanceDebounce()
    expect(fresh.result.current.filteredSermons).toBe(SERMONS)
    expect(fresh.result.current.isFilterActive).toBe(false)
  })
})
