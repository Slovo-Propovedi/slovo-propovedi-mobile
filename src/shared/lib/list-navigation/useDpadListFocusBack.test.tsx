import { BackHandler } from 'react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { ctx } from '../reatom-ctx'
import { createListFocusModel } from './createListFocusModel'
import { useDpadListFocusBack, useExitListOnBlur } from './useDpadListFocusBack'

let mockIsDpadPlatform = true

jest.mock('../tv/isDpadNavigationPlatform', () => ({
  isDpadNavigationPlatform: () => mockIsDpadPlatform,
}))

const ELEMENT_COUNT = 2

const readBackListener = (addEventListener: jest.SpyInstance) => addEventListener.mock.calls[0][1]

describe('useDpadListFocusBack', () => {
  let addEventListener: jest.SpyInstance
  let removeListener: jest.Mock

  beforeEach(() => {
    mockIsDpadPlatform = true
    removeListener = jest.fn()
    addEventListener = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockReturnValue({ remove: removeListener })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('exits an entered list and consumes the event', async () => {
    const model = createListFocusModel(ELEMENT_COUNT)
    await renderHookWithProviders(() => useDpadListFocusBack(model))

    // The layer reads the model at event time: entry needs no React update.
    model.enter(ctx)

    expect(readBackListener(addEventListener)()).toBe(true)
    expect(ctx.get(model.enteredAtom)).toBe(false)
    expect(ctx.get(model.focusedIndexAtom)).toBe(-1)
  })

  test('passes the event through while the list is closed', async () => {
    const model = createListFocusModel(ELEMENT_COUNT)
    await renderHookWithProviders(() => useDpadListFocusBack(model))

    // A touch phone lives here: its list is never entered, so every Back on the
    // screen falls through to the player cascade and the router.
    expect(readBackListener(addEventListener)()).toBe(false)
  })

  test('does not listen off the D-pad platforms', async () => {
    mockIsDpadPlatform = false
    const model = createListFocusModel(ELEMENT_COUNT)
    await renderHookWithProviders(() => useDpadListFocusBack(model))

    expect(addEventListener).not.toHaveBeenCalled()
  })

  test('removes its listener on unmount', async () => {
    const model = createListFocusModel(ELEMENT_COUNT)
    const { unmount } = await renderHookWithProviders(() => useDpadListFocusBack(model))

    await unmount()

    expect(removeListener).toHaveBeenCalledTimes(1)
  })

  test('leaves the list when the owning screen loses focus', async () => {
    const model = createListFocusModel(ELEMENT_COUNT)
    const { ctx: providerCtx, rerender } = await renderHookWithProviders(
      ({ isFocused }: { isFocused: boolean }) => useExitListOnBlur(model, isFocused),
      { initialProps: { isFocused: true } },
    )
    model.enter(providerCtx)

    await rerender({ isFocused: false })

    expect(providerCtx.get(model.enteredAtom)).toBe(false)
  })

  test('keeps a focused screen’s list entered', async () => {
    const model = createListFocusModel(ELEMENT_COUNT)
    const { ctx: providerCtx } = await renderHookWithProviders(
      ({ isFocused }: { isFocused: boolean }) => useExitListOnBlur(model, isFocused),
      { initialProps: { isFocused: true } },
    )
    model.enter(providerCtx)

    expect(providerCtx.get(model.enteredAtom)).toBe(true)
  })
})
