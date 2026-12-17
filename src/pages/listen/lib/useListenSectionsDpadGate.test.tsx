import { act } from '@testing-library/react-native'
import { BackHandler, Platform } from 'react-native'
import { ctx as appCtx } from 'shared/lib/reatom-ctx'
import { isDpadNavigationPlatform } from 'shared/lib/tv'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { useListenSectionsDpadGate } from './useListenSectionsDpadGate'

jest.mock('expo-router', () => ({ useIsFocused: () => true }))

const renderGate = () =>
  renderHookWithProviders(
    () => {
      const gate = useListenSectionsDpadGate()

      return { gate }
    },
    { ctx: appCtx },
  )

describe('useListenSectionsDpadGate', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty> | undefined
  let addEventListener: jest.SpyInstance
  let removeListener: jest.Mock

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    removeListener = jest.fn()
    addEventListener = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockReturnValue({ remove: removeListener })
  })

  afterEach(() => {
    jest.restoreAllMocks()
    restorePlatform?.restore()
  })

  test('gates inner focus behind the closed container and joins the vertical chain', async () => {
    const { result } = await renderGate()
    const { gate } = result.current
    const keyTarget = gate.bindings.keyTarget

    expect(isDpadNavigationPlatform()).toBe(true)
    expect(keyTarget?.focusable).toBe(true)
    expect(keyTarget?.hasTVPreferredFocus).toBe(true)
    expect(keyTarget?.showFocusRing).toBe(false)
    expect(isDpadNavigationPlatform()).toBe(true)
    expect(keyTarget?.onPressIn).toBeDefined()
  })

  test('OK enters, focuses the first registered card and Back exits to the container', async () => {
    const { ctx, result } = await renderGate()
    const { gate } = result.current
    const keyTarget = gate.bindings.keyTarget
    const firstCard = { requestTVFocus: jest.fn() }

    gate.registerEntryNode(firstCard as never)
    await act(async () => {
      keyTarget?.onPressIn()
      keyTarget?.onPressOut()
    })
    expect(ctx.get(gate.model.enteredAtom)).toBe(true)
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 20))
    })
    expect(firstCard.requestTVFocus).toHaveBeenCalledTimes(1)

    const onBack = addEventListener.mock.calls[0][1] as () => boolean
    await act(async () => {
      expect(onBack()).toBe(true)
    })
    expect(ctx.get(gate.model.enteredAtom)).toBe(false)
  })

  test('does not gate on web', async () => {
    restorePlatform?.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const { result } = await renderGate()

    expect(result.current.gate.bindings.keyTarget).toBeUndefined()
  })
})
