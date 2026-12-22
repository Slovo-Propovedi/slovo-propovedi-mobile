import { BackHandler, Platform } from 'react-native'
import { createListFocusModel, useDpadListFocusBack } from 'shared/lib/list-navigation'
import { ctx } from 'shared/lib/reatom-ctx'
import { renderHookWithProviders } from 'shared/mocks'
import { usePlaylistSearchBack } from './usePlaylistSearchBack'

let mockIsDpadPlatform = true

jest.mock('shared/lib/tv/isDpadNavigationPlatform', () => ({
  isDpadNavigationPlatform: () => mockIsDpadPlatform,
}))

const ELEMENT_COUNT = 2

// Mirrors React Native's Android dispatch: the newest subscription sees Back
// first, and the first consumer stops the walk.
type BackPressHandler = Parameters<typeof BackHandler.addEventListener>[1]

// The only fields a layer handler may read; React Native dispatches this shape.
const BACK_PRESS_EVENT = { timeStamp: 0, type: 'hardwareBackPress' }

const installBackRegistry = () => {
  const layers: Array<{ handler: BackPressHandler }> = []
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
    const layer = { handler }
    layers.push(layer)

    return {
      remove: () => {
        const index = layers.indexOf(layer)
        if (index !== -1) layers.splice(index, 1)
      },
    }
  })
  const dispatchBack = () => [...layers].reverse().some(layer => layer.handler(BACK_PRESS_EVENT))

  return { dispatchBack, layers }
}

describe('usePlaylistSearchBack', () => {
  const closeSearch = jest.fn()

  beforeEach(() => {
    mockIsDpadPlatform = true
    closeSearch.mockClear()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('listens on D-pad platforms only while the pill is open', async () => {
    const { layers } = installBackRegistry()
    const { rerender } = await renderHookWithProviders(
      ({ visible }: { visible: boolean }) => usePlaylistSearchBack(visible, closeSearch),
      { initialProps: { visible: false } },
    )

    expect(layers).toHaveLength(0)

    await rerender({ visible: true })
    expect(layers).toHaveLength(1)

    await rerender({ visible: false })
    expect(layers).toHaveLength(0)
  })

  test('consumes Back while the pill is open', async () => {
    const { dispatchBack } = installBackRegistry()
    const { rerender } = await renderHookWithProviders(
      ({ visible }: { visible: boolean }) => usePlaylistSearchBack(visible, closeSearch),
      { initialProps: { visible: false } },
    )
    await rerender({ visible: true })

    expect(dispatchBack()).toBe(true)
    expect(closeSearch).toHaveBeenCalledTimes(1)
  })

  test('does not listen off the D-pad platforms', async () => {
    mockIsDpadPlatform = false
    const { layers } = installBackRegistry()
    await renderHookWithProviders(() => usePlaylistSearchBack(true, closeSearch))

    expect(layers).toHaveLength(0)
  })

  test('skips the Back layer on a non-touch TV', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    try {
      const { layers } = installBackRegistry()
      await renderHookWithProviders(() => usePlaylistSearchBack(true, closeSearch))

      expect(layers).toHaveLength(0)
    } finally {
      isTvSpy.mockRestore()
      restorePlatform.restore()
    }
  })

  test('the search closes before an entered list exits on Back', async () => {
    const { dispatchBack } = installBackRegistry()
    const model = createListFocusModel(ELEMENT_COUNT)
    const { rerender } = await renderHookWithProviders(
      ({ visible }: { visible: boolean }) => {
        useDpadListFocusBack(model)
        usePlaylistSearchBack(visible, closeSearch)
      },
      { initialProps: { visible: false } },
    )
    model.enter(ctx)
    expect(ctx.get(model.enteredAtom)).toBe(true)

    // Opening the pill registers its layer after the always-mounted list one.
    await rerender({ visible: true })
    expect(dispatchBack()).toBe(true)
    expect(closeSearch).toHaveBeenCalledTimes(1)
    expect(ctx.get(model.enteredAtom)).toBe(true)

    // The collapse removed the search layer: the next Back exits the list.
    await rerender({ visible: false })
    expect(dispatchBack()).toBe(true)
    expect(ctx.get(model.enteredAtom)).toBe(false)
  })
})
