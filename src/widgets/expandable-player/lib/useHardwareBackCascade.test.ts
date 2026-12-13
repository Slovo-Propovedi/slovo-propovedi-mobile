import { act } from '@testing-library/react-native'
import { router } from 'expo-router'
import { BackHandler } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player'
import { createListFocusModel } from 'shared/lib/list-navigation'
import { ctx } from 'shared/lib/reatom-ctx'
import { renderHookWithProviders } from 'shared/mocks'
import { inlineListFocusAtom } from '../model/inlineListFocusAtom'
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

type BackHandlerCallback = Parameters<typeof BackHandler.addEventListener>[1]

let backHandler: BackHandlerCallback | null = null

const pressBack = () => {
  if (backHandler === null) throw new Error('Back handler was not registered')

  return backHandler({ timeStamp: 0, type: 'hardwareBackPress' })
}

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
    backHandler = null
    mockIsDpadPlatform = false
    isPlayerExpandedAtom(ctx, false)
    inlineListFocusAtom(ctx, null)
    showDetailsAtom(ctx, false)
    showMenuAtom(ctx, false)
    showPlaylistAtom(ctx, false)
    showSoundSettingsAtom(ctx, false)
    mockedRouter.back.mockClear()
    mockedRouter.canGoBack.mockReturnValue(true)

    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_eventName, callback) => {
      backHandler = callback
      return { remove: jest.fn() }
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
      handled = pressBack() === true
    })

    expect(handled).toBe(true)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(false)
    expect(mockedRouter.back).not.toHaveBeenCalled()
  })

  test('falls through to router history when no player layer is open', async () => {
    await renderHookWithProviders(() => useHardwareBackCascade())

    await act(async () => {
      expect(pressBack()).toBe(true)
    })

    expect(mockedRouter.back).toHaveBeenCalledTimes(1)
  })

  test('leaves the inline list focus before closing the playlist on a D-pad platform', async () => {
    mockIsDpadPlatform = true
    const model = enterInlineList()
    showPlaylistAtom(ctx, true)
    await renderHookWithProviders(() => useHardwareBackCascade())

    let handled = false
    await act(async () => {
      handled = pressBack() === true
    })

    expect(handled).toBe(true)
    expect(ctx.get(model.enteredAtom)).toBe(false)
    expect(ctx.get(showPlaylistAtom)).toBe(true)

    // The next Back is the playlist layer: the queue returns to the cover.
    await act(async () => {
      pressBack()
    })

    expect(ctx.get(showPlaylistAtom)).toBe(false)
  })

  test('keeps the list-focus layer inert off the D-pad platforms', async () => {
    const model = enterInlineList()
    showPlaylistAtom(ctx, true)
    await renderHookWithProviders(() => useHardwareBackCascade())

    await act(async () => {
      pressBack()
    })

    expect(ctx.get(model.enteredAtom)).toBe(true)
    expect(ctx.get(showPlaylistAtom)).toBe(false)
  })

  test('closes an open player menu before leaving list focus', async () => {
    mockIsDpadPlatform = true
    const model = enterInlineList()
    showMenuAtom(ctx, true)
    await renderHookWithProviders(() => useHardwareBackCascade())

    await act(async () => {
      pressBack()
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
      pressBack()
    })
    expect(ctx.get(showDetailsAtom)).toBe(false)
    expect(ctx.get(showSoundSettingsAtom)).toBe(true)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)

    await act(async () => {
      pressBack()
    })
    expect(ctx.get(showSoundSettingsAtom)).toBe(false)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)

    await act(async () => {
      pressBack()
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
      pressBack()
    })
    expect(ctx.get(showMenuAtom)).toBe(false)
    expect(ctx.get(model.enteredAtom)).toBe(true)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)

    // The queue owns D-pad focus: this Back leaves the list, not the screen.
    await act(async () => {
      pressBack()
    })
    expect(ctx.get(model.enteredAtom)).toBe(false)
    expect(ctx.get(showPlaylistAtom)).toBe(true)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)

    // The inline queue view then returns to the cover.
    await act(async () => {
      pressBack()
    })
    expect(ctx.get(showPlaylistAtom)).toBe(false)
    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)

    // Only the last Back collapses; router history is never touched.
    await act(async () => {
      pressBack()
    })
    expect(ctx.get(isPlayerExpandedAtom)).toBe(false)
    expect(mockedRouter.back).not.toHaveBeenCalled()
  })
})
