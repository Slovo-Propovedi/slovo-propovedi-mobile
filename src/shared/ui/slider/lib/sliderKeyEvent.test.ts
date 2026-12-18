import { createKeyEvent } from '../../../lib/testing/createKeyEvent'
import { type SliderFocusHandle } from './sliderFocus.types'
import { handleSliderTitleKeyDown } from './sliderKeyEvent'

const createHandle = () =>
  ({
    columnCount: 2,
    findItemIndex: () => null,
    focusEntry: jest.fn(() => true),
    focusItem: jest.fn(),
    itemCount: 2,
    rows: 1,
  }) satisfies SliderFocusHandle

describe('handleSliderTitleKeyDown', () => {
  test('ArrowDown on the section header enters its slider at the first card', () => {
    const handle = createHandle()
    const event = createKeyEvent({ key: 'ArrowDown' })

    expect(handleSliderTitleKeyDown(event, handle, false)).toBe(true)
    expect(handle.focusItem).toHaveBeenCalledWith(0)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('Tab on the section header enters its remembered card', () => {
    const handle = createHandle()
    const event = createKeyEvent({ key: 'Tab' })

    expect(handleSliderTitleKeyDown(event, handle, false)).toBe(true)
    expect(handle.focusEntry).toHaveBeenCalledTimes(1)
    expect(handle.focusItem).not.toHaveBeenCalled()
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('Shift+Tab on the section header is left to the natural order', () => {
    const handle = createHandle()
    const event = createKeyEvent({ key: 'Tab', shiftKey: true })

    expect(handleSliderTitleKeyDown(event, handle, false)).toBe(false)
    expect(handle.focusEntry).not.toHaveBeenCalled()
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  test('ignores other keys and a suspended slider', () => {
    const handle = createHandle()
    const enter = createKeyEvent({ key: 'Enter' })
    const down = createKeyEvent({ key: 'ArrowDown' })

    expect(handleSliderTitleKeyDown(enter, handle, false)).toBe(false)
    expect(handleSliderTitleKeyDown(down, handle, true)).toBe(false)
    expect(handle.focusItem).not.toHaveBeenCalled()
  })
})
