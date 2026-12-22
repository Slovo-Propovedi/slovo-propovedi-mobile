import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { Platform, type ViewInstance } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { requestNativeFocus } from 'shared/lib/tv'
import { renderHookWithProviders } from 'shared/mocks'
import { useSettingsOpenFocus } from './useSettingsOpenFocus'

jest.mock('shared/lib/tv', () => ({
  ...jest.requireActual('shared/lib/tv'),
  requestNativeFocus: jest.fn(),
}))

const mockedRequestNativeFocus = jest.mocked(requestNativeFocus)

const mockMatchMedia = (matches: boolean) => {
  window.matchMedia = jest.fn().mockReturnValue({
    addEventListener: jest.fn(),
    matches,
    removeEventListener: jest.fn(),
  })
}

const renderOpenFocus = async (keyboardArrived: boolean) => {
  const ctx = createCtx()
  isKeyboardFocusAtom(ctx, keyboardArrived)
  const hook = await renderHookWithProviders(() => useSettingsOpenFocus(), { ctx })
  const node = { focus: jest.fn() }
  await act(async () => {
    hook.result.current(node as unknown as ViewInstance)
  })

  return { hook, node }
}

describe('useSettingsOpenFocus', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    mockedRequestNativeFocus.mockClear()
  })

  afterEach(() => {
    restorePlatform?.restore()
  })

  test('focuses the first item on desktop web keyboard arrival', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    mockMatchMedia(true)

    const { node } = await renderOpenFocus(true)

    expect(node.focus).toHaveBeenCalledTimes(1)
  })

  test('does not focus on pointer-opened desktop web settings', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    mockMatchMedia(true)

    const { node } = await renderOpenFocus(false)

    expect(node.focus).not.toHaveBeenCalled()
  })

  test('does not focus on touch web even with keyboard modality', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    mockMatchMedia(false)

    const { node } = await renderOpenFocus(true)

    expect(node.focus).not.toHaveBeenCalled()
  })

  test('requests native focus on TV when the page opens', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    try {
      const { node } = await renderOpenFocus(false)

      expect(mockedRequestNativeFocus).toHaveBeenCalledWith(node)
    } finally {
      isTvSpy.mockRestore()
    }
  })

  test('does not request native focus on Android phones and tablets', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
    try {
      await renderOpenFocus(false)

      expect(mockedRequestNativeFocus).not.toHaveBeenCalled()
    } finally {
      isTvSpy.mockRestore()
    }
  })
})
