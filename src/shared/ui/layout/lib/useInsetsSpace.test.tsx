import { act } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { renderHookWithProviders } from '../../../mocks/renderWithProviders'
import { usePersistentSharedValue } from '../../../mocks/usePersistentSharedValue'
import { useInsetsSpace } from './useInsetsSpace'

const mockedWithTiming = Reanimated.withTiming as jest.Mock

describe('useInsetsSpace', () => {
  beforeEach(() => {
    mockedWithTiming.mockClear()
    jest
      .spyOn(Reanimated, 'useSharedValue')
      .mockImplementation(usePersistentSharedValue as unknown as typeof Reanimated.useSharedValue)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('the bottom chrome space snaps on every delivery', async () => {
    let target = 20
    const { rerender, result } = await renderHookWithProviders(() => useInsetsSpace(target))

    expect(mockedWithTiming).not.toHaveBeenCalled()
    expect(result.current).toEqual({ height: 20 })

    target = 34
    await act(async () => {
      await rerender(undefined)
    })

    expect(mockedWithTiming).not.toHaveBeenCalled()
    await act(async () => {
      await rerender(undefined)
    })
    expect(result.current).toEqual({ height: 34 })
  })
})
