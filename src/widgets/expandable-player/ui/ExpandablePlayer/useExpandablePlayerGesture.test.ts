import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx } from 'shared/mocks'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { playerFocusRequestAtom } from '../../model/playerFocusRequest'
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

const channels = {
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(400),
  forceWide: false,
  fullScreenHeightShared: makeMutable(800),
  screenWidthShared: makeMutable(400),
  tabBarHeightShared: makeMutable(90),
  wideBottomInsetShared: makeMutable(12),
}

const renderGesture = async () =>
  renderHookWithProviders(() =>
    useExpandablePlayerGesture({
      channels,
      disabled: false,
      expanded: false,
      progress,
      tabBarHeight: 90,
    }),
  )

const renderParams = () => mockedUseMiniPanGesture.mock.calls[0][0]

describe('useExpandablePlayerGesture screen mount', () => {
  beforeEach(() => {
    mockedUseMiniPanGesture.mockClear()
    jest.mocked(useFullscreenPanGesture).mockClear()
  })

  test('leaves the fullscreen mount to the expanded flip, with no drag pre-mount callback', async () => {
    const { result } = await renderGesture()

    expect(result.current.containerProps).not.toHaveProperty('preMounted')
    expect(result.current.containerProps).not.toHaveProperty('onPreMountConsumed')
    expect(renderParams()).not.toHaveProperty('onPreMount')
    expect(renderParams()).not.toHaveProperty('onPreMountEnd')
  })

  describe('keyboard-only autofocus request', () => {
    let restorePlatform: ReturnType<typeof jest.replaceProperty>

    beforeEach(() => {
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
      playerFocusRequestAtom(getSharedTestCtx(), null)
    })

    afterEach(() => {
      restorePlatform.restore()
    })

    test('requests play/pause focus when the pill expands from a keyboard activation', async () => {
      isKeyboardFocusAtom(getSharedTestCtx(), true)
      const { result } = await renderGesture()

      await act(async () => {
        result.current.handleMiniTap()
      })

      expect(getSharedTestCtx().get(playerFocusRequestAtom)).toBe('playPause')
    })

    test('does not request focus on a pointer expand', async () => {
      isKeyboardFocusAtom(getSharedTestCtx(), false)
      const { result } = await renderGesture()

      await act(async () => {
        result.current.handleMiniTap()
      })

      expect(getSharedTestCtx().get(playerFocusRequestAtom)).toBeNull()
    })

    test('does not request focus on a drag expand', async () => {
      isKeyboardFocusAtom(getSharedTestCtx(), true)
      await renderGesture()

      await act(async () => {
        renderParams().onOpen?.()
      })

      expect(getSharedTestCtx().get(playerFocusRequestAtom)).toBeNull()
    })
  })
})
