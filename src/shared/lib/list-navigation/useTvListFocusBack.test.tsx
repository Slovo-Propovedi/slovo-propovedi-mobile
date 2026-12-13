import { BackHandler } from 'react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { ctx } from '../reatom-ctx'
import { createListFocusModel } from './createListFocusModel'
import { useTvListFocusBack } from './useTvListFocusBack'

let mockIsTV = true

jest.mock('../tv/isTVPlatform', () => ({
  isTVPlatform: () => mockIsTV,
}))

const ELEMENT_COUNT = 2

const readBackListener = (addEventListener: jest.SpyInstance) => addEventListener.mock.calls[0][1]

describe('useTvListFocusBack', () => {
  let addEventListener: jest.SpyInstance
  let removeListener: jest.Mock

  beforeEach(() => {
    mockIsTV = true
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
    await renderHookWithProviders(() => useTvListFocusBack(model))

    // The layer reads the model at event time: entry needs no React update.
    model.enter(ctx)

    expect(readBackListener(addEventListener)()).toBe(true)
    expect(ctx.get(model.enteredAtom)).toBe(false)
    expect(ctx.get(model.focusedIndexAtom)).toBe(-1)
  })

  test('passes the event through while the list is closed', async () => {
    const model = createListFocusModel(ELEMENT_COUNT)
    await renderHookWithProviders(() => useTvListFocusBack(model))

    expect(readBackListener(addEventListener)()).toBe(false)
  })

  test('does not listen off TV', async () => {
    mockIsTV = false
    const model = createListFocusModel(ELEMENT_COUNT)
    await renderHookWithProviders(() => useTvListFocusBack(model))

    expect(addEventListener).not.toHaveBeenCalled()
  })

  test('removes its listener on unmount', async () => {
    const model = createListFocusModel(ELEMENT_COUNT)
    const { unmount } = await renderHookWithProviders(() => useTvListFocusBack(model))

    await unmount()

    expect(removeListener).toHaveBeenCalledTimes(1)
  })
})
