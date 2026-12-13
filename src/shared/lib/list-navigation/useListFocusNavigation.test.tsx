import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { createKeyDownEvent } from '../testing/createKeyEvent'
import { useListFocusNavigation } from './useListFocusNavigation'

const ELEMENT_COUNT = 4

const ENTER_KEY = 'Tab'
const NEXT_KEY = 'ArrowDown'
const PREVIOUS_KEY = 'ArrowUp'

const renderNavigation = (options?: { onFocusedIndexChange?: (index: number) => void }) =>
  renderHookWithProviders(() => useListFocusNavigation({ elementCount: ELEMENT_COUNT, ...options }))

describe('useListFocusNavigation', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty> | undefined

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform?.restore()
  })

  test('keeps the first element as the only tab stop before entry', async () => {
    const { result } = await renderNavigation()

    expect(result.current.getElementBindings(0)).toMatchObject({
      highlighted: false,
      tabIndex: 0,
    })
    expect(result.current.getElementBindings(1).tabIndex).toBe(-1)
  })

  test('Tab enters the list and roves onto the first element', async () => {
    const { result } = await renderNavigation()

    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(ENTER_KEY))
    })

    expect(result.current.getElementBindings(0)).toMatchObject({
      highlighted: true,
      tabIndex: 0,
    })
    expect(result.current.getElementBindings(1).tabIndex).toBe(-1)
  })

  test('ArrowDown moves the roving tab stop to the next element', async () => {
    const { result } = await renderNavigation()
    const event = createKeyDownEvent(NEXT_KEY)

    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(ENTER_KEY))
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(event)
    })

    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(result.current.getElementBindings(0).tabIndex).toBe(-1)
    expect(result.current.getElementBindings(1)).toMatchObject({
      highlighted: true,
      tabIndex: 0,
    })
  })

  test('arrow keys do nothing before entry', async () => {
    const { result } = await renderNavigation()
    const event = createKeyDownEvent(NEXT_KEY)

    await act(async () => {
      result.current.containerProps.onKeyDown(event)
    })

    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(result.current.getElementBindings(0)).toMatchObject({
      highlighted: false,
      tabIndex: 0,
    })
  })

  test('ArrowUp at the first element keeps the tab stop there', async () => {
    const { result } = await renderNavigation()
    const event = createKeyDownEvent(PREVIOUS_KEY)

    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(ENTER_KEY))
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(event)
    })

    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(result.current.getElementBindings(0)).toMatchObject({
      highlighted: true,
      tabIndex: 0,
    })
  })

  test('Tab while entered exits the list', async () => {
    const { result } = await renderNavigation()

    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(ENTER_KEY))
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(ENTER_KEY))
    })

    // Outside the list the first row is the entry tab stop again, with no highlight.
    expect(result.current.getElementBindings(0)).toEqual({
      highlighted: false,
      onFocus: expect.any(Function),
      tabIndex: 0,
    })
    expect(result.current.getElementBindings(1).tabIndex).toBe(-1)
  })

  test('reports the roved element to the scroll integration point', async () => {
    const onFocusedIndexChange = jest.fn()
    const { result } = await renderNavigation({ onFocusedIndexChange })

    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(ENTER_KEY))
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
    })

    // Entry itself is not followed: real focus already landed on the element.
    expect(onFocusedIndexChange.mock.calls).toEqual([[1]])
  })

  test('entering by focus roves onto the focused element, not the first one', async () => {
    const { result } = await renderNavigation()

    await act(async () => {
      result.current.getElementBindings(2).onFocus()
    })

    expect(result.current.getElementBindings(2)).toMatchObject({
      highlighted: true,
      tabIndex: 0,
    })
    expect(result.current.getElementBindings(0).tabIndex).toBe(-1)
  })

  test('does not follow the entering focus event with a scroll', async () => {
    const onFocusedIndexChange = jest.fn()
    const { result } = await renderNavigation({ onFocusedIndexChange })

    await act(async () => {
      result.current.getElementBindings(2).onFocus()
    })

    expect(onFocusedIndexChange).not.toHaveBeenCalled()
  })

  test('arrow rove after a focus entry continues from the focused element', async () => {
    const onFocusedIndexChange = jest.fn()
    const { result } = await renderNavigation({ onFocusedIndexChange })

    await act(async () => {
      result.current.getElementBindings(2).onFocus()
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
    })

    expect(result.current.getElementBindings(3)).toMatchObject({
      highlighted: true,
      tabIndex: 0,
    })
    expect(onFocusedIndexChange.mock.calls).toEqual([[3]])
  })

  test('marks its container as a list-focus container', async () => {
    const { result } = await renderNavigation()
    const node = { dataset: {} as Record<string, string> }

    await act(async () => {
      result.current.containerProps.ref(node)
    })

    expect(node.dataset.listFocus).toBe('true')
  })

  test('keeps a handled key from reaching window-level shortcuts', async () => {
    const { result } = await renderNavigation()
    const enterEvent = createKeyDownEvent(ENTER_KEY)
    const nextEvent = createKeyDownEvent(NEXT_KEY)

    await act(async () => {
      result.current.containerProps.onKeyDown(enterEvent)
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(nextEvent)
    })

    expect(enterEvent.stopPropagation).toHaveBeenCalledTimes(1)
    expect(nextEvent.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('does not swallow an arrow before entry', async () => {
    const { result } = await renderNavigation()
    const event = createKeyDownEvent(NEXT_KEY)

    await act(async () => {
      result.current.containerProps.onKeyDown(event)
    })

    expect(event.stopPropagation).not.toHaveBeenCalled()
  })

  test('entering through focus keeps the list entered', async () => {
    const { result } = await renderNavigation()

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
    })

    expect(result.current.getElementBindings(0).highlighted).toBe(true)
  })

  test('stays inert outside the web platform', async () => {
    restorePlatform?.restore()
    const { result } = await renderNavigation()

    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(ENTER_KEY))
    })

    expect(result.current.getElementBindings(0).highlighted).toBe(false)
  })
})
