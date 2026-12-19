import { createKeyEvent } from '../../../lib/testing/createKeyEvent'
import { type SliderFocusHandle } from './sliderFocus.types'
import { handleSliderTitleKeyDown } from './sliderKeyEvent'
import { type SliderTabExit } from './sliderTabExit.types'

const TITLE_NODE = { name: 'title' }

const createTabExit = (overrides: Partial<SliderTabExit> = {}): SliderTabExit => ({
  exitBackward: jest.fn(() => true),
  exitForward: jest.fn(() => true),
  focusPill: jest.fn(() => true),
  ...overrides,
})

const createHandle = () =>
  ({
    columnCount: 2,
    findItemIndex: () => null,
    focusEntry: jest.fn(() => true),
    focusItem: jest.fn(),
    focusPreviousEntry: jest.fn(() => true),
    itemCount: 2,
    rows: 1,
  }) satisfies SliderFocusHandle

describe('handleSliderTitleKeyDown', () => {
  test('ArrowDown on the section header enters its remembered card', () => {
    const handle = createHandle()
    const event = createKeyEvent({ key: 'ArrowDown' })

    expect(handleSliderTitleKeyDown(event, handle, false, createTabExit())).toBe(true)
    expect(handle.focusEntry).toHaveBeenCalledTimes(1)
    expect(handle.focusItem).not.toHaveBeenCalled()
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('ArrowUp on the section header reaches the previous slider remembered card', () => {
    const handle = createHandle()
    const event = createKeyEvent({ key: 'ArrowUp', target: TITLE_NODE })

    expect(handleSliderTitleKeyDown(event, handle, false, createTabExit())).toBe(true)
    expect(handle.focusPreviousEntry).toHaveBeenCalledWith(TITLE_NODE)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('ArrowUp on the first slider header clamps and still consumes the key', () => {
    const handle = createHandle()
    handle.focusPreviousEntry = jest.fn(() => false)
    const event = createKeyEvent({ key: 'ArrowUp' })

    expect(handleSliderTitleKeyDown(event, handle, false, createTabExit())).toBe(true)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('Tab on the section header focuses the mini-player pill, not its remembered card', () => {
    const handle = createHandle()
    const tabExit = createTabExit()
    const event = createKeyEvent({ key: 'Tab', target: TITLE_NODE })

    expect(handleSliderTitleKeyDown(event, handle, false, tabExit)).toBe(true)
    expect(tabExit.focusPill).toHaveBeenCalledTimes(1)
    expect(tabExit.exitForward).not.toHaveBeenCalled()
    expect(handle.focusEntry).not.toHaveBeenCalled()
    expect(handle.focusItem).not.toHaveBeenCalled()
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('Tab on the section header exits forward when the pill is absent', () => {
    const handle = createHandle()
    const tabExit = createTabExit({ focusPill: null })
    const event = createKeyEvent({ key: 'Tab', target: TITLE_NODE })

    expect(handleSliderTitleKeyDown(event, handle, false, tabExit)).toBe(true)
    expect(tabExit.exitForward).toHaveBeenCalledWith(TITLE_NODE)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('Tab keeps natural order when the next tabbable is already outside the region', () => {
    const handle = createHandle()
    const tabExit = createTabExit({ exitForward: jest.fn(() => false), focusPill: null })
    const event = createKeyEvent({ key: 'Tab', target: TITLE_NODE })

    expect(handleSliderTitleKeyDown(event, handle, false, tabExit)).toBe(false)
    expect(tabExit.exitForward).toHaveBeenCalledWith(TITLE_NODE)
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  test('Tab on the section header still exits before the list publishes its handle', () => {
    const tabExit = createTabExit()
    const event = createKeyEvent({ key: 'Tab', target: TITLE_NODE })

    expect(handleSliderTitleKeyDown(event, null, false, tabExit)).toBe(true)
    expect(tabExit.focusPill).toHaveBeenCalledTimes(1)
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('Shift+Tab on the section header exits to the last cluster control', () => {
    const handle = createHandle()
    const tabExit = createTabExit()
    const event = createKeyEvent({ key: 'Tab', shiftKey: true, target: TITLE_NODE })

    expect(handleSliderTitleKeyDown(event, handle, false, tabExit)).toBe(true)
    expect(tabExit.exitBackward).toHaveBeenCalledTimes(1)
    expect(tabExit.focusPill).not.toHaveBeenCalled()
    expect(handle.focusEntry).not.toHaveBeenCalled()
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('Shift+Tab keeps natural order when the page has no chrome stops', () => {
    const handle = createHandle()
    const tabExit = createTabExit({ exitBackward: jest.fn(() => false) })
    const event = createKeyEvent({ key: 'Tab', shiftKey: true, target: TITLE_NODE })

    expect(handleSliderTitleKeyDown(event, handle, false, tabExit)).toBe(false)
    expect(tabExit.exitBackward).toHaveBeenCalledTimes(1)
    expect(tabExit.focusPill).not.toHaveBeenCalled()
    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(event.stopPropagation).not.toHaveBeenCalled()
  })

  test('ignores other keys and a suspended slider', () => {
    const handle = createHandle()
    const tabExit = createTabExit()
    const enter = createKeyEvent({ key: 'Enter' })
    const down = createKeyEvent({ key: 'ArrowDown' })

    expect(handleSliderTitleKeyDown(enter, handle, false, tabExit)).toBe(false)
    expect(handleSliderTitleKeyDown(down, handle, true, tabExit)).toBe(false)
    expect(handle.focusEntry).not.toHaveBeenCalled()
  })
})
