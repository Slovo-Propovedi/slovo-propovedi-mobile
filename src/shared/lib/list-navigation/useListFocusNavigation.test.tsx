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

  test('reports every roved element to the scroll integration point', async () => {
    const onFocusedIndexChange = jest.fn()
    const { result } = await renderNavigation({ onFocusedIndexChange })

    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(ENTER_KEY))
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
    })

    expect(onFocusedIndexChange.mock.calls).toEqual([[0], [1]])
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
