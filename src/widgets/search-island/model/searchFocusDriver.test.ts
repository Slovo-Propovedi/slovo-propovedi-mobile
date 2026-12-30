import { createCtx } from '@reatom/framework'
import { Keyboard } from 'react-native'
import { setSearchFieldFocused } from 'features/sermon-search'
import { isSearchChromeRetractAtom } from 'features/sermon-search/@x/barMorph'
import { searchFocusMorphDriver } from './searchFocusDriver'

type KeyboardListener = (event: { endCoordinates: { height: number; screenY: number } }) => void

describe('searchFocusMorphDriver', () => {
  afterEach(() => {
    searchFocusMorphDriver.reset()
    jest.restoreAllMocks()
  })

  test('tucks the pill only from the search field focus, never from a keyboard event', () => {
    const ctx = createCtx()
    const listeners: KeyboardListener[] = []
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((
      _event: string,
      listener: KeyboardListener,
    ) => {
      listeners.push(listener)

      return { remove: jest.fn() }
    }) as unknown as typeof Keyboard.addListener)

    searchFocusMorphDriver.snap(ctx)

    // The login/admin forms open the IME: the tuck driver must stay put — its
    // only source is the search field focus state.
    for (const listener of listeners) listener({ endCoordinates: { height: 300, screenY: 500 } })

    expect(searchFocusMorphDriver.progress.value).toBe(0)
    expect(ctx.get(isSearchChromeRetractAtom)).toBe(false)

    setSearchFieldFocused(ctx, true)

    expect(ctx.get(isSearchChromeRetractAtom)).toBe(true)
  })
})
