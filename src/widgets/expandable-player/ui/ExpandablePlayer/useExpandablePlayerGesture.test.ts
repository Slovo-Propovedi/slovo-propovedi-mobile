import { act } from '@testing-library/react-native'
import { makeMutable } from 'react-native-reanimated'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { useFullscreenPanGesture } from '../../model/useFullscreenPanGesture'
import { useMiniPanGesture } from '../../model/useMiniPanGesture'
import { useExpandablePlayerGesture } from './useExpandablePlayerGesture'

jest.mock('../../model/useMiniPanGesture', () => ({ useMiniPanGesture: jest.fn(() => ({})) }))
jest.mock('../../model/useFullscreenPanGesture', () => ({
  useFullscreenPanGesture: jest.fn(() => ({})),
}))
// The player barrel pulls the expo-audio native graph; the gesture only needs
// the two sheet actions, which live in the audio-free playerSheet module.
jest.mock('entities/player', () => jest.requireActual('entities/player/playerSheet'))

const mockedUseMiniPanGesture = jest.mocked(useMiniPanGesture)
const progress = makeMutable(0)

const renderGesture = async () =>
  renderHookWithProviders(() =>
    useExpandablePlayerGesture({
      disabled: false,
      expanded: false,
      progress,
      screenHeight: 800,
      tabBarHeight: 90,
    }),
  )

const renderParams = () => mockedUseMiniPanGesture.mock.calls[0][0]

describe('useExpandablePlayerGesture pre-mount lifecycle', () => {
  beforeEach(() => {
    mockedUseMiniPanGesture.mockClear()
    jest.mocked(useFullscreenPanGesture).mockClear()
  })

  test('exposes the drag pre-mount and clears it through the consumed callback', async () => {
    const { result } = await renderGesture()
    expect(result.current.containerProps.preMounted).toBe(false)

    await act(async () => {
      renderParams().onPreMount?.()
    })
    expect(result.current.containerProps.preMounted).toBe(true)

    await act(async () => {
      result.current.containerProps.onPreMountConsumed()
    })
    expect(result.current.containerProps.preMounted).toBe(false)
  })

  test('wires the gesture end callback to the same pre-mount clear', async () => {
    const { result } = await renderGesture()

    expect(renderParams().onPreMountEnd).toBe(result.current.containerProps.onPreMountConsumed)
  })
})
