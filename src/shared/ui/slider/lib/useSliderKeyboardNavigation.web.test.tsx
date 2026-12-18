import { renderHook } from '@testing-library/react-native'
import { createKeyEvent } from '../../../lib/testing'
import { type SliderFocusHandle } from './sliderFocus.types'
import { handleSliderTitleKeyDown } from './sliderKeyEvent'
import { useSliderKeyboardNavigation } from './useSliderKeyboardNavigation.web'

const SLIDE_NODE = { name: 'slide' }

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
}: {
  currentIndex?: number
  handle?: SliderFocusHandle
  isSuspended?: boolean
} = {}) => {
  const sliderHandle = handle ?? createHandle(currentIndex)
  const focusHandleRef = { current: sliderHandle }
  const { result } = await renderHook(() =>
    useSliderKeyboardNavigation({ focusHandleRef, isSuspended }),
  )

  return { handle: sliderHandle, onKeyDown: result.current.onKeyDown }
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

  test('clamps Left/Right at the ends without wrapping and blocks page scroll', async () => {
    const { handle, onKeyDown } = await renderNavigation({ currentIndex: 2 })
    const event = arrow('ArrowRight')

    onKeyDown?.(event)

    expect(handle.focusItem).not.toHaveBeenCalled()
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('Tab on a card skips to the next section header and consumes the key', async () => {
    const nextTitle = { focus: jest.fn() }
    const handle = createHandle(1, { getAdjacentTitle: jest.fn(() => nextTitle) })
    const { onKeyDown } = await renderNavigation({ handle })
    const event = createKeyEvent({ key: 'Tab', target: SLIDE_NODE })

    onKeyDown?.(event)

    expect(nextTitle.focus).toHaveBeenCalledTimes(1)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('Tab on the last card leaves the wrap to the page cycle', async () => {
    const handle = createHandle(2, { getAdjacentTitle: jest.fn(() => null), itemCount: 3 })
    const { onKeyDown } = await renderNavigation({ handle })
    const event = createKeyEvent({ key: 'Tab', target: SLIDE_NODE })

    onKeyDown?.(event)

    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  test('ArrowUp from the first card focuses its section header', async () => {
    const handle = createHandle(0, { focusTitle: jest.fn(() => true) })
    const { onKeyDown } = await renderNavigation({ handle })
    const event = arrow('ArrowUp')

    onKeyDown?.(event)

    expect(handle.focusTitle).toHaveBeenCalledWith(SLIDE_NODE)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('ArrowDown from the last card focuses the next section header', async () => {
    const nextTitle = { focus: jest.fn() }
    const handle = createHandle(2, { getAdjacentTitle: jest.fn(() => nextTitle), itemCount: 3 })
    const { onKeyDown } = await renderNavigation({ handle })
    const event = arrow('ArrowDown')

    onKeyDown?.(event)

    expect(nextTitle.focus).toHaveBeenCalledTimes(1)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('clamps ArrowDown on the last card when there is no next section', async () => {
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

  test('traverses three sliders down: header → card → last card → next header, clamping only at the block end', async () => {
    const SLIDER_COUNT = 3
    const CARD_COUNT = 3
    let focused = ''
    let currentNode: unknown = null
    const focusHandleRef: { current: null | SliderFocusHandle } = { current: null }
    const handles: SliderFocusHandle[] = []
    const sliders = Array.from({ length: SLIDER_COUNT }, (_unusedSlider, sliderIndex) => {
      const title = {
        focus: () => {
          focused = `header:${sliderIndex}`
          currentNode = title
          focusHandleRef.current = handles[sliderIndex]
        },
      }
      const cards = Array.from({ length: CARD_COUNT }, (_unusedCard, cardIndex) => ({
        focus: () => {
          focused = `card:${sliderIndex}:${cardIndex}`
          currentNode = cards[cardIndex]
        },
      }))
      const handle: SliderFocusHandle = {
        columnCount: CARD_COUNT,
        findItemIndex: target => cards.findIndex(node => node === target),
        focusItem: globalIndex => {
          cards[globalIndex]?.focus()
        },
        focusTitle: () => {
          title.focus()

          return true
        },
        getAdjacentTitle: (_from, direction) => {
          if (direction !== 'next' || sliderIndex + 1 >= SLIDER_COUNT) return null

          return sliders[sliderIndex + 1].title
        },
        itemCount: CARD_COUNT,
        rows: 1,
      }
      handles.push(handle)

      return { cards, handle, title }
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
    const pressTitleDown = (slider: number) =>
      handleSliderTitleKeyDown(createKeyEvent({ key: 'ArrowDown' }), handles[slider], false, null)

    // header 0 → first card → … → last card → header 1
    expect(pressTitleDown(0)).toBe(true)
    expect(focused).toBe('card:0:0')
    expect(pressOnCard('ArrowRight').preventDefault).toHaveBeenCalledTimes(1)
    expect(focused).toBe('card:0:1')
    pressOnCard('ArrowRight')
    expect(focused).toBe('card:0:2')
    pressOnCard('ArrowDown')
    expect(focused).toBe('header:1')

    // header 1 → card ↑ back to its own header, then down and across again.
    expect(pressTitleDown(1)).toBe(true)
    expect(focused).toBe('card:1:0')
    pressOnCard('ArrowUp')
    expect(focused).toBe('header:1')
    expect(pressTitleDown(1)).toBe(true)
    pressOnCard('ArrowRight')
    pressOnCard('ArrowRight')
    expect(focused).toBe('card:1:2')
    pressOnCard('ArrowDown')
    expect(focused).toBe('header:2')

    // The last slider clamps at the block edge instead of leaving the block.
    expect(pressTitleDown(2)).toBe(true)
    pressOnCard('ArrowRight')
    pressOnCard('ArrowRight')
    expect(focused).toBe('card:2:2')
    const clamp = pressOnCard('ArrowDown')
    expect(focused).toBe('card:2:2')
    expect(clamp.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('ignores a foreign event that has no key', async () => {
    const { handle, onKeyDown } = await renderNavigation()

    expect(() => onKeyDown?.(null)).not.toThrow()
    expect(handle.focusItem).not.toHaveBeenCalled()
  })
})
