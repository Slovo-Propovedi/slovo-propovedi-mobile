import { act } from '@testing-library/react-native'
import { router } from 'expo-router'
import { BackHandler } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player'
import { createListFocusModel } from 'shared/lib/list-navigation'
import { ctx } from 'shared/lib/reatom-ctx'
import { renderHookWithProviders } from 'shared/mocks'
import { inlineListFocusAtom } from '../model/inlineListFocusAtom'
import { queuePagerPageAtom, queuePagerProgressSv } from '../model/queuePagerState'
import { showDetailsAtom } from '../model/showDetailsAtom'
import { showMenuAtom } from '../model/showMenuAtom'
import { showPlaylistAtom } from '../model/showPlaylistAtom'
import { showSoundSettingsAtom } from '../model/showSoundSettingsAtom'
import { useHardwareBackCascade } from './useHardwareBackCascade'

let mockIsDpadPlatform = false

jest.mock('shared/lib/tv/isDpadNavigationPlatform', () => ({
  isDpadNavigationPlatform: () => mockIsDpadPlatform,
}))

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
}))

const mockedRouter = router as unknown as {
  back: jest.Mock
  canGoBack: jest.Mock
}

type BackPressHandler = Parameters<typeof BackHandler.addEventListener>[1]

// The only fields a layer handler may read; React Native dispatches this shape.
const BACK_PRESS_EVENT = { timeStamp: 0, type: 'hardwareBackPress' }

const backLayers: Array<{ handler: BackPressHandler }> = []

// Mirrors React Native's Android dispatch: the newest subscription sees Back
// first, and the first consumer stops the walk.
const dispatchBack = () => [...backLayers].reverse().some(layer => layer.handler(BACK_PRESS_EVENT))

// Enters a mounted inline queue exactly like the native D-pad gate does: the
// model owns the entered state and the cascade reads it at event time.
const enterInlineList = () => {
  const model = createListFocusModel(2)
  inlineListFocusAtom(ctx, model)
  model.enter(ctx)

  return model
}

describe('useHardwareBackCascade', () => {
  beforeEach(() => {
    backLayers.length = 0
    mockIsDpadPlatform = false
    isPlayerExpandedAtom(ctx, false)
    inlineListFocusAtom(ctx, null)
    showDetailsAtom(ctx, false)
    showMenuAtom(ctx, false)
    showPlaylistAtom(ctx, false)
    showSoundSettingsAtom(ctx, false)
    queuePagerPageAtom(ctx, 'queue')
    queuePagerProgressSv.value = 0
    mockedRouter.back.mockClear()
    mockedRouter.canGoBack.mockReturnValue(true)

    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_eventName, handler) => {
      const layer = { handler }
      backLayers.push(layer)

      return {
        remove: () => {
          const index = backLayers.indexOf(layer)
          if (index !== -1) backLayers.splice(index, 1)
        },
      }
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('closes the expanded player before walking back through router history', async () => {
    isPlayerExpandedAtom(ctx, true)
    await renderHookWithProviders(() => useHardwareBackCascade())
    let handled = false
    await act(async () => {
      handled = dispatchBack()
    })

    expect(handled).toBe(true)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(false)
    expect(mockedRouter.back).not.toHaveBeenCalled()
  })

  test('peels the history page back to the queue before closing the queue', async () => {
    isPlayerExpandedAtom(ctx, true)
    showPlaylistAtom(ctx, true)
    queuePagerPageAtom(ctx, 'history')
    queuePagerProgressSv.value = 1
    await renderHookWithProviders(() => useHardwareBackCascade())

    let handled = false
    await act(async () => {
      handled = dispatchBack()
    })

    expect(handled).toBe(true)
    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
    expect(queuePagerProgressSv.value).toBe(0)
    expect(ctx.get(showPlaylistAtom)).toBe(true)

    await act(async () => {
      dispatchBack()
    })
    expect(ctx.get(showPlaylistAtom)).toBe(false)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)
  })

  test('owns no layer while the player is collapsed, leaving Back to the navigator', async () => {
    await renderHookWithProviders(() => useHardwareBackCascade())

    expect(backLayers).toHaveLength(0)
  })

  test('registers above the navigator layer that mounted with the app', async () => {
    await renderHookWithProviders(() => useHardwareBackCascade())

    // expo-router's NavigationContainer registers its own hardware-back layer
    // from an ancestor effect at app mount, so it joins the stack after this
    // still-collapsed hook and would otherwise pop a route first.
    BackHandler.addEventListener('hardwareBackPress', () => {
      if (!mockedRouter.canGoBack()) return false
      mockedRouter.back()
      return true
    })

    await act(async () => {
      isPlayerExpandedAtom(ctx, true)
    })

    expect(backLayers).toHaveLength(2)

    let handled = false
    await act(async () => {
      handled = dispatchBack()
    })

    expect(handled).toBe(true)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(false)
    expect(mockedRouter.back).not.toHaveBeenCalled()
  })

  test('leaves the inline list focus before closing the playlist on a D-pad platform', async () => {
    mockIsDpadPlatform = true
    const model = enterInlineList()
    isPlayerExpandedAtom(ctx, true)
    showPlaylistAtom(ctx, true)
    await renderHookWithProviders(() => useHardwareBackCascade())

    let handled = false
    await act(async () => {
      handled = dispatchBack()
    })

    expect(handled).toBe(true)
    expect(ctx.get(model.enteredAtom)).toBe(false)
    expect(ctx.get(showPlaylistAtom)).toBe(true)

    // The next Back is the playlist layer: the queue returns to the cover.
    await act(async () => {
      dispatchBack()
    })

    expect(ctx.get(showPlaylistAtom)).toBe(false)
  })

  test('keeps the list-focus layer inert off the D-pad platforms', async () => {
    const model = enterInlineList()
    isPlayerExpandedAtom(ctx, true)
    showPlaylistAtom(ctx, true)
    await renderHookWithProviders(() => useHardwareBackCascade())

    await act(async () => {
      dispatchBack()
    })

    expect(ctx.get(model.enteredAtom)).toBe(true)
    expect(ctx.get(showPlaylistAtom)).toBe(false)
  })

  test('closes an open player menu before leaving list focus', async () => {
    mockIsDpadPlatform = true
    const model = enterInlineList()
    isPlayerExpandedAtom(ctx, true)
    showMenuAtom(ctx, true)
    await renderHookWithProviders(() => useHardwareBackCascade())

    await act(async () => {
      dispatchBack()
    })

    expect(ctx.get(showMenuAtom)).toBe(false)
    expect(ctx.get(model.enteredAtom)).toBe(true)
  })

  test('closes the details overlay and the sound settings before the player', async () => {
    showDetailsAtom(ctx, true)
    showSoundSettingsAtom(ctx, true)
    isPlayerExpandedAtom(ctx, true)
    await renderHookWithProviders(() => useHardwareBackCascade())

    // Every Back peels off exactly one overlay layer; the player stays expanded.
    await act(async () => {
      dispatchBack()
    })
    expect(ctx.get(showDetailsAtom)).toBe(false)
    expect(ctx.get(showSoundSettingsAtom)).toBe(true)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)

    await act(async () => {
      dispatchBack()
    })
    expect(ctx.get(showSoundSettingsAtom)).toBe(false)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)

    await act(async () => {
      dispatchBack()
    })
    expect(ctx.get(isPlayerExpandedAtom)).toBe(false)
    expect(mockedRouter.back).not.toHaveBeenCalled()
  })

  test('peels the D-pad fullscreen layers one per Back down to the collapse', async () => {
    mockIsDpadPlatform = true
    const model = enterInlineList()
    isPlayerExpandedAtom(ctx, true)
    showMenuAtom(ctx, true)
    showPlaylistAtom(ctx, true)
    await renderHookWithProviders(() => useHardwareBackCascade())

    // Menu is topmost.
    await act(async () => {
      dispatchBack()
    })
    expect(ctx.get(showMenuAtom)).toBe(false)
    expect(ctx.get(model.enteredAtom)).toBe(true)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)

    // The queue owns D-pad focus: this Back leaves the list, not the screen.
    await act(async () => {
      dispatchBack()
    })
    expect(ctx.get(model.enteredAtom)).toBe(false)
    expect(ctx.get(showPlaylistAtom)).toBe(true)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)

    // The inline queue view then returns to the cover.
    await act(async () => {
      dispatchBack()
    })
    expect(ctx.get(showPlaylistAtom)).toBe(false)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)

    // Only the last Back collapses; router history is never touched.
    await act(async () => {
      dispatchBack()
    })
    expect(ctx.get(isPlayerExpandedAtom)).toBe(false)
    expect(mockedRouter.back).not.toHaveBeenCalled()
  })
})
