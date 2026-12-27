import { renderHook } from '@testing-library/react-native'
import { createKeyEvent } from '../../../lib/testing'
import { type SliderFocusHandle } from './sliderFocus.types'
import { handleSliderTitleKeyDown } from './sliderKeyEvent'
import { type SliderTabExit } from './sliderTabExit.types'
import { useSliderKeyboardNavigation } from './useSliderKeyboardNavigation.web'

const SLIDE_NODE = { name: 'slide' }

const createTabExit = (overrides: Partial<SliderTabExit> = {}): SliderTabExit => ({
  exitBackward: jest.fn(() => true),
  exitForward: jest.fn(() => true),
  focusPill: jest.fn(() => true),
  ...overrides,
})

const createHandle = (
  currentIndex: number,
  overrides: Partial<SliderFocusHandle> = {},
): SliderFocusHandle => ({
  columnCount: 3,
  findItemIndex: target => (target === SLIDE_NODE ? currentIndex : null),
  focusItem: jest.fn(),
  itemCount: 3,
  rows: 1,
  ...overrides,
})

const renderNavigation = async ({
  currentIndex = 0,
  handle,
  isSuspended = false,
  tabExit,
}: {
  currentIndex?: number
  handle?: SliderFocusHandle
  isSuspended?: (() => boolean) | boolean
  tabExit?: SliderTabExit
} = {}) => {
  const sliderHandle = handle ?? createHandle(currentIndex)
  const focusHandleRef = { current: sliderHandle }
  const exits = tabExit ?? createTabExit()
  const { result } = await renderHook(() =>
    useSliderKeyboardNavigation({ focusHandleRef, isSuspended, tabExit: exits }),
  )

  return { handle: sliderHandle, onKeyDown: result.current.onKeyDown, tabExit: exits }
}

const arrow = (key: string) => createKeyEvent({ key, target: SLIDE_NODE })

describe('useSliderKeyboardNavigation (web)', () => {
  test('moves focus to the next slide on ArrowRight', async () => {
    const { handle, onKeyDown } = await renderNavigation()
    const event = arrow('ArrowRight')

    onKeyDown?.(event)

    expect(handle.focusItem).toHaveBeenCalledWith(1)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('moves focus to the previous slide on ArrowLeft', async () => {
    const { handle, onKeyDown } = await renderNavigation({ currentIndex: 1 })
    const event = arrow('ArrowLeft')

    onKeyDown?.(event)

    expect(handle.focusItem).toHaveBeenCalledWith(0)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('clamps ArrowDown on the bottom row of a column and blocks page scroll', async () => {
    const handle = createHandle(0, { columnCount: 2, itemCount: 4, rows: 2 })
    const { onKeyDown } = await renderNavigation({ handle })
    const event = arrow('ArrowDown')

    onKeyDown?.(event)

    expect(handle.focusItem).not.toHaveBeenCalled()
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('moves down within a multi-row column', async () => {
    // column-reverse: local index 1 sits above local index 0.
    const handle = createHandle(1, { columnCount: 2, itemCount: 4, rows: 2 })
    const { onKeyDown } = await renderNavigation({ handle })
    const event = arrow('ArrowDown')

    onKeyDown?.(event)

    expect(handle.focusItem).toHaveBeenCalledWith(0)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('moves up within a multi-row column', async () => {
    const handle = createHandle(0, { columnCount: 2, itemCount: 4, rows: 2 })
    const { onKeyDown } = await renderNavigation({ handle })
    const event = arrow('ArrowUp')

    onKeyDown?.(event)

    expect(handle.focusItem).toHaveBeenCalledWith(1)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('wraps Right from the last card to the first card and blocks page scroll', async () => {
    const { handle, onKeyDown } = await renderNavigation({ currentIndex: 2 })
    const event = arrow('ArrowRight')

    onKeyDown?.(event)

    expect(handle.focusItem).toHaveBeenCalledWith(0)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('wraps Left from the first card to the last card and blocks page scroll', async () => {
    const { handle, onKeyDown } = await renderNavigation({ currentIndex: 0 })
    const event = arrow('ArrowLeft')

    onKeyDown?.(event)

    expect(handle.focusItem).toHaveBeenCalledWith(2)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('wraps Left within a multi-row slider to the last column of the same row', async () => {
    const handle = createHandle(0, { columnCount: 2, itemCount: 4, rows: 2 })
    const { onKeyDown } = await renderNavigation({ handle })
    const event = arrow('ArrowLeft')

    onKeyDown?.(event)

    expect(handle.focusItem).toHaveBeenCalledWith(2)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('Tab on a card focuses the mini-player pill and consumes the key', async () => {
    const tabExit = createTabExit()
    const { onKeyDown } = await renderNavigation({ tabExit })
    const event = createKeyEvent({ key: 'Tab', target: SLIDE_NODE })

    onKeyDown?.(event)

    expect(tabExit.focusPill).toHaveBeenCalledTimes(1)
    expect(tabExit.exitForward).not.toHaveBeenCalled()
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('Tab on a card exits the region forward when the pill is absent', async () => {
    const tabExit = createTabExit({ focusPill: null })
    const { onKeyDown } = await renderNavigation({ tabExit })
    const event = createKeyEvent({ key: 'Tab', target: SLIDE_NODE })

    onKeyDown?.(event)

    expect(tabExit.exitForward).toHaveBeenCalledWith(SLIDE_NODE)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('Tab keeps the natural order when the next tabbable is already outside the region', async () => {
    const tabExit = createTabExit({ exitForward: jest.fn(() => false), focusPill: null })
    const { onKeyDown } = await renderNavigation({ tabExit })
    const event = createKeyEvent({ key: 'Tab', target: SLIDE_NODE })

    onKeyDown?.(event)

    expect(tabExit.exitForward).toHaveBeenCalledWith(SLIDE_NODE)
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  test('Shift+Tab on a card exits the region backward and consumes the key', async () => {
    const tabExit = createTabExit()
    const { onKeyDown } = await renderNavigation({ tabExit })
    const event = createKeyEvent({ key: 'Tab', shiftKey: true, target: SLIDE_NODE })

    onKeyDown?.(event)

    expect(tabExit.exitBackward).toHaveBeenCalledTimes(1)
    expect(tabExit.focusPill).not.toHaveBeenCalled()
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('header Left/Right are consumed no-ops and keep focus on the header', async () => {
    const handle = createHandle(1, { focusItem: jest.fn(), focusPreviousEntry: jest.fn() })
    const tabExit = createTabExit()
    for (const key of ['ArrowLeft', 'ArrowRight']) {
      const event = createKeyEvent({ key, target: { name: 'header' } })
      expect(handleSliderTitleKeyDown(event, handle, false, tabExit)).toBe(true)
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(event.stopPropagation).toHaveBeenCalledTimes(1)
      expect(handle.focusItem).not.toHaveBeenCalled()
      expect(handle.focusPreviousEntry).not.toHaveBeenCalled()
    }
  })

  test('ArrowUp from any card focuses its own section header', async () => {
    const handle = createHandle(2, { focusTitle: jest.fn(() => true) })
    const { onKeyDown } = await renderNavigation({ handle })
    const event = arrow('ArrowUp')

    onKeyDown?.(event)

    expect(handle.focusTitle).toHaveBeenCalledWith(SLIDE_NODE)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('ArrowDown from any card focuses the next section header', async () => {
    const nextTitle = { focus: jest.fn() }
    const handle = createHandle(1, { getAdjacentTitle: jest.fn(() => nextTitle) })
    const { onKeyDown } = await renderNavigation({ handle })
    const event = arrow('ArrowDown')

    onKeyDown?.(event)

    expect(nextTitle.focus).toHaveBeenCalledTimes(1)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('clamps ArrowDown when there is no next section', async () => {
    const handle = createHandle(2, { getAdjacentTitle: jest.fn(() => null), itemCount: 3 })
    const { onKeyDown } = await renderNavigation({ handle })
    const event = arrow('ArrowDown')

    onKeyDown?.(event)

    expect(event.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('leaves a key pressed outside a slide unhandled', async () => {
    const handle = createHandle(0)
    const { onKeyDown } = await renderNavigation({ handle })
    const event = createKeyEvent({ key: 'ArrowRight', target: { name: 'body' } })

    onKeyDown?.(event)

    expect(handle.focusItem).not.toHaveBeenCalled()
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  test('ignores keys it does not own', async () => {
    const { handle, onKeyDown } = await renderNavigation()
    const event = arrow('Enter')

    onKeyDown?.(event)

    expect(handle.focusItem).not.toHaveBeenCalled()
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  test('stays inert while the expanded player owns the keyboard', async () => {
    const { handle, onKeyDown } = await renderNavigation({ isSuspended: true })
    const event = arrow('ArrowRight')

    onKeyDown?.(event)

    expect(handle.focusItem).not.toHaveBeenCalled()
    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(event.stopPropagation).not.toHaveBeenCalled()
  })

  test('stays inert before the list publishes its handle', async () => {
    const focusHandleRef = { current: null }
    const { result } = await renderHook(() =>
      useSliderKeyboardNavigation({ focusHandleRef, isSuspended: false }),
    )
    const event = arrow('ArrowRight')

    result.current.onKeyDown?.(event)

    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  test('walks three sliders by arrows: remembered card ↔ own header ↔ next header, wrapping at the row ends', async () => {
    const SLIDER_COUNT = 3
    const CARD_COUNT = 3
    let focused = ''
    let currentNode: unknown = null
    const focusHandleRef: { current: null | SliderFocusHandle } = { current: null }
    const handles: SliderFocusHandle[] = []
    const titles: { focus: () => void }[] = []
    Array.from({ length: SLIDER_COUNT }).forEach((_unusedSlider, sliderIndex) => {
      let rememberedIndex = 0
      const title = {
        focus: () => {
          focused = `header:${sliderIndex}`
          currentNode = title
          focusHandleRef.current = handles[sliderIndex]
        },
      }
      titles.push(title)
      const cards = Array.from({ length: CARD_COUNT }, (_unusedCard, cardIndex) => ({
        focus: () => {
          focused = `card:${sliderIndex}:${cardIndex}`
          currentNode = cards[cardIndex]
          focusHandleRef.current = handles[sliderIndex]
        },
      }))
      const handle: SliderFocusHandle = {
        columnCount: CARD_COUNT,
        findItemIndex: target => cards.findIndex(node => node === target),
        focusEntry: () => {
          cards[rememberedIndex]?.focus()

          return true
        },
        focusItem: globalIndex => {
          rememberedIndex = globalIndex
          cards[globalIndex]?.focus()
        },
        focusPreviousEntry: () => {
          if (sliderIndex === 0) {
            handles[SLIDER_COUNT - 1]?.focusItem(CARD_COUNT - 1)

            return true
          }

          return handles[sliderIndex - 1]?.focusEntry?.() === true
        },
        focusTitle: () => {
          title.focus()

          return true
        },
        getAdjacentTitle: (_from, direction) => {
          if (direction !== 'next') return null
          if (sliderIndex + 1 >= SLIDER_COUNT) return titles[0]

          return titles[sliderIndex + 1]
        },
        itemCount: CARD_COUNT,
        rows: 1,
      }
      handles.push(handle)
    })
    focusHandleRef.current = handles[0]
    const { result } = await renderHook(() =>
      useSliderKeyboardNavigation({ focusHandleRef, isSuspended: false }),
    )
    const pressOnCard = (key: string) => {
      const event = createKeyEvent({ key, target: currentNode ?? undefined })
      result.current.onKeyDown?.(event)

      return event
    }
    const tabExit = createTabExit()
    const pressTitle = (key: string, slider: number) =>
      handleSliderTitleKeyDown(
        createKeyEvent({ key, target: titles[slider] }),
        handles[slider],
        false,
        tabExit,
      )

    // header 0 → remembered card → arrow across the row → any card ↓ → header 1
    expect(pressTitle('ArrowDown', 0)).toBe(true)
    expect(focused).toBe('card:0:0')
    expect(pressOnCard('ArrowRight').preventDefault).toHaveBeenCalledTimes(1)
    expect(focused).toBe('card:0:1')
    pressOnCard('ArrowRight')
    expect(focused).toBe('card:0:2')
    pressOnCard('ArrowDown')
    expect(focused).toBe('header:1')

    // header ↑ reaches the previous slider remembered card (2), then ↓ returns.
    expect(pressTitle('ArrowUp', 1)).toBe(true)
    expect(focused).toBe('card:0:2')
    pressOnCard('ArrowDown')
    expect(focused).toBe('header:1')

    // header 1 ↓ enters its own remembered card, ↑ from it returns to its header.
    expect(pressTitle('ArrowDown', 1)).toBe(true)
    expect(focused).toBe('card:1:0')
    pressOnCard('ArrowUp')
    expect(focused).toBe('header:1')
    expect(pressTitle('ArrowDown', 1)).toBe(true)
    pressOnCard('ArrowRight')
    pressOnCard('ArrowRight')
    expect(focused).toBe('card:1:2')
    // Left/Right wrap within this slider and never cross to another slider.
    expect(pressOnCard('ArrowRight').preventDefault).toHaveBeenCalledTimes(1)
    expect(focused).toBe('card:1:0')
    pressOnCard('ArrowLeft')
    expect(focused).toBe('card:1:2')
    pressOnCard('ArrowLeft')
    expect(focused).toBe('card:1:1')
    pressOnCard('ArrowLeft')
    expect(focused).toBe('card:1:0')
    expect(pressOnCard('ArrowLeft').preventDefault).toHaveBeenCalledTimes(1)
    expect(focused).toBe('card:1:2')
    pressOnCard('ArrowDown')
    expect(focused).toBe('header:2')

    // The last slider's last card wraps down to the first slider's header.
    expect(pressTitle('ArrowDown', 2)).toBe(true)
    pressOnCard('ArrowRight')
    pressOnCard('ArrowRight')
    expect(focused).toBe('card:2:2')
    const wrapDown = pressOnCard('ArrowDown')
    expect(focused).toBe('header:0')
    expect(wrapDown.preventDefault).toHaveBeenCalledTimes(1)

    // The first header ↑ wraps to the last slider's last card.
    const firstWrap = createKeyEvent({ key: 'ArrowUp', target: titles[0] })
    expect(handleSliderTitleKeyDown(firstWrap, handles[0], false, tabExit)).toBe(true)
    expect(firstWrap.preventDefault).toHaveBeenCalledTimes(1)
    expect(focused).toBe('card:2:2')
    expect(pressTitle('ArrowUp', 2)).toBe(true)
    expect(focused).toBe('card:1:2')
  })

  test('reads a suspension getter per key event without a render subscription', async () => {
    let suspended = true
    const { handle, onKeyDown } = await renderNavigation({ isSuspended: () => suspended })
    const blocked = arrow('ArrowRight')

    onKeyDown?.(blocked)
    expect(handle.focusItem).not.toHaveBeenCalled()

    suspended = false
    const allowed = arrow('ArrowRight')

    onKeyDown?.(allowed)
    expect(handle.focusItem).toHaveBeenCalledWith(1)
  })

  test('ignores a foreign event that has no key', async () => {
    const { handle, onKeyDown } = await renderNavigation()

    expect(() => onKeyDown?.(null)).not.toThrow()
    expect(handle.focusItem).not.toHaveBeenCalled()
  })
})
