import { act } from '@testing-library/react-native'
import { Platform, type ViewInstance } from 'react-native'
import { getSharedTestCtx, renderHookWithProviders } from '../../mocks/renderWithProviders'
import { isKeyboardFocusAtom } from '../focus-visibility/isKeyboardFocus'
import { createFakeTabCycleDom } from '../tab-cycle/fakeTabCycleDom.test-helper'
import { createKeyDownEvent, createKeyEvent } from '../testing/createKeyEvent'
import { focusPreviousRegionEntry } from './regionEntry'
import { useListFocusNavigation } from './useListFocusNavigation'

const ELEMENT_COUNT = 4

const ENTER_KEY = 'Tab'
const NEXT_KEY = 'ArrowDown'
const PREVIOUS_KEY = 'ArrowUp'

const renderNavigation = (options?: {
  elementCount?: number
  nodesRef?: { current: Map<number, null | ViewInstance> }
  onFocusedIndexChange?: (index: number) => void
  tabThrough?: boolean
}) =>
  renderHookWithProviders(
    (props: { elementCount: number }) =>
      useListFocusNavigation({
        elementCount: props.elementCount,
        nodesRef: options?.nodesRef,
        onFocusedIndexChange: options?.onFocusedIndexChange,
        tabThrough: options?.tabThrough,
      }),
    { initialProps: { elementCount: options?.elementCount ?? ELEMENT_COUNT } },
  )

const installListDom = () => {
  const dom = createFakeTabCycleDom([
    { attrs: { role: 'button' }, id: 'before' },
    {
      attrs: {},
      children: [
        { attrs: { 'data-list-focus-stop': 'true', role: 'button' }, id: 'row-a' },
        { attrs: { 'data-list-focus-stop': 'true', role: 'button' }, id: 'row-b' },
      ],
      id: 'list',
    },
    { attrs: { role: 'button' }, id: 'after' },
  ])
  Object.defineProperty(global, 'document', {
    configurable: true,
    value: {
      get activeElement() {
        return dom.getActive()
      },
      documentElement: { style: { setProperty: jest.fn() } },
      getElementById: (id: string) => (id === 'root' ? dom.root : null),
    },
    writable: true,
  })

  return {
    dom,
    restore: () => {
      Object.defineProperty(global, 'document', {
        configurable: true,
        value: undefined,
        writable: true,
      })
    },
  }
}

describe('useListFocusNavigation', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty> | undefined

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
  })

  afterEach(() => {
    restorePlatform?.restore()
  })

  test('publishes the web list role on the container props and not on native', async () => {
    const web = await renderNavigation()
    expect(web.result.current.containerProps).toMatchObject({ accessibilityRole: 'list' })

    restorePlatform?.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const native = await renderNavigation()
    expect(native.result.current.containerProps.accessibilityRole).toBeUndefined()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  test('keeps the first element as the only tab stop before entry', async () => {
    const { result } = await renderNavigation()

    expect(result.current.getElementBindings(0)).toMatchObject({
      highlighted: false,
      tabIndex: 0,
    })
    expect(result.current.getElementBindings(1).tabIndex).toBe(-1)
  })

  test('a Tab keydown bubbling from a header control does not enter or highlight', async () => {
    // The list header (add-all button, search field, mic) renders inside the
    // same container, so its Tab keydown bubbles here while DOM focus is still
    // on that header control. Entry belongs to the entry element's own focus.
    const { result } = await renderNavigation()
    const event = createKeyDownEvent(ENTER_KEY)

    await act(async () => {
      result.current.containerProps.onKeyDown(event)
    })

    expect(result.current.getElementBindings(0)).toMatchObject({
      highlighted: false,
      tabIndex: 0,
    })
    expect(event.stopPropagation).not.toHaveBeenCalled()
  })

  test('the entry element focus enters the list and roves onto the first element', async () => {
    const { result } = await renderNavigation()

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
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
      result.current.getElementBindings(0).onFocus()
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

  test('ArrowUp at the first element wraps to the last element', async () => {
    const { result } = await renderNavigation()
    const event = createKeyDownEvent(PREVIOUS_KEY)

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(event)
    })

    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(result.current.getElementBindings(0).tabIndex).toBe(-1)
    expect(result.current.getElementBindings(ELEMENT_COUNT - 1)).toMatchObject({
      highlighted: true,
      tabIndex: 0,
    })
  })

  test('ArrowDown at the last element wraps to the first element', async () => {
    const { result } = await renderNavigation()
    const event = createKeyDownEvent(NEXT_KEY)

    await act(async () => {
      result.current.getElementBindings(ELEMENT_COUNT - 1).onFocus()
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(event)
    })

    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(result.current.getElementBindings(ELEMENT_COUNT - 1).tabIndex).toBe(-1)
    expect(result.current.getElementBindings(0)).toMatchObject({
      highlighted: true,
      tabIndex: 0,
    })
  })

  test('Tab while entered exits the list', async () => {
    const { result } = await renderNavigation()

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(ENTER_KEY))
    })

    // Outside the list the first row is the entry tab stop again, with no highlight.
    expect(result.current.getElementBindings(0)).toEqual({
      focused: false,
      highlighted: false,
      onFocus: expect.any(Function),
      tabIndex: 0,
    })
    expect(result.current.getElementBindings(1).tabIndex).toBe(-1)
  })

  test('a focus after a forward Tab exit enters the list again', async () => {
    const { ctx, result } = await renderNavigation()

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(ENTER_KEY))
    })
    await act(async () => {
      result.current.getElementBindings(2).onFocus()
    })

    expect(ctx.get(result.current.model.enteredAtom)).toBe(true)
    expect(ctx.get(result.current.model.focusedIndexAtom)).toBe(2)
  })

  test('Tab leaves the list on the next tabbable after its container', async () => {
    const env = installListDom()
    try {
      const { ctx, result } = await renderNavigation()
      await act(async () => {
        result.current.containerProps.ref(env.dom.getNode('list'))
      })
      await act(async () => {
        result.current.getElementBindings(0).onFocus()
      })
      const event = createKeyDownEvent(ENTER_KEY)
      await act(async () => {
        result.current.containerProps.onKeyDown(event)
      })

      // The row is not the end of the Tab walk: one Tab jumps over the remaining
      // rows and lands on the first control outside the list.
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(ctx.get(result.current.model.enteredAtom)).toBe(false)
    } finally {
      env.restore()
    }
  })

  test('Shift+Tab leaves the list on the tabbable before its container', async () => {
    const env = installListDom()
    try {
      const { ctx, result } = await renderNavigation()
      await act(async () => {
        result.current.containerProps.ref(env.dom.getNode('list'))
      })
      await act(async () => {
        result.current.getElementBindings(1).onFocus()
      })
      const event = createKeyDownEvent(ENTER_KEY, { shiftKey: true })
      await act(async () => {
        result.current.containerProps.onKeyDown(event)
      })

      expect(env.dom.getActive()?.id).toBe('before')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(ctx.get(result.current.model.enteredAtom)).toBe(false)
    } finally {
      env.restore()
    }
  })

  test('a click on another element while entered re-anchors the rove and scrolls', async () => {
    const onFocusedIndexChange = jest.fn()
    const { ctx, result } = await renderNavigation({ onFocusedIndexChange })

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
    })
    await act(async () => {
      result.current.getElementBindings(3).onFocus()
    })

    expect(ctx.get(result.current.model.focusedIndexAtom)).toBe(3)
    expect(result.current.getElementBindings(3)).toMatchObject({
      highlighted: true,
      tabIndex: 0,
    })
    expect(onFocusedIndexChange.mock.calls).toEqual([[1], [3]])
  })

  test('reports the roved element to the scroll integration point', async () => {
    const onFocusedIndexChange = jest.fn()
    const { result } = await renderNavigation({ onFocusedIndexChange })

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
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

  test('reads live entry state when a key arrives before the commit', async () => {
    const { result } = await renderNavigation()
    const down = createKeyDownEvent(NEXT_KEY)

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
      result.current.containerProps.onKeyDown(down)
    })

    expect(down.preventDefault).toHaveBeenCalledTimes(1)
    expect(result.current.getElementBindings(1)).toMatchObject({
      highlighted: true,
      tabIndex: 0,
    })
  })

  test('ignores keys bubbling from an excluded footer inside the list region', async () => {
    const { result } = await renderNavigation()
    const excludedTarget = {
      closest: (selector: string) =>
        selector === '[data-list-focus-exclude]' ? ({} as unknown) : null,
    }

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
    })
    const down = createKeyEvent({ key: NEXT_KEY, target: excludedTarget })
    const up = createKeyEvent({ key: PREVIOUS_KEY, target: excludedTarget })
    await act(async () => {
      result.current.containerProps.onKeyDown(down)
      result.current.containerProps.onKeyDown(up)
    })

    expect(down.preventDefault).not.toHaveBeenCalled()
    expect(up.preventDefault).not.toHaveBeenCalled()
    expect(result.current.getElementBindings(0).tabIndex).toBe(0)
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
    const nextEvent = createKeyDownEvent(NEXT_KEY)
    const exitEvent = createKeyDownEvent(ENTER_KEY)

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(nextEvent)
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(exitEvent)
    })

    expect(nextEvent.stopPropagation).toHaveBeenCalledTimes(1)
    expect(exitEvent.stopPropagation).toHaveBeenCalledTimes(1)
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

  test('drops the highlight in pointer modality while the rove stays put', async () => {
    const { ctx, result } = await renderNavigation()

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
    })
    await act(async () => {
      isKeyboardFocusAtom(ctx, false)
    })

    expect(result.current.getElementBindings(0)).toMatchObject({
      highlighted: false,
      tabIndex: 0,
    })
    expect(ctx.get(result.current.model.focusedIndexAtom)).toBe(0)
  })

  test('paints the highlight again once the keyboard takes over', async () => {
    const { ctx, result } = await renderNavigation()

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
    })
    await act(async () => {
      isKeyboardFocusAtom(ctx, false)
    })
    await act(async () => {
      isKeyboardFocusAtom(ctx, true)
    })

    expect(result.current.getElementBindings(0).highlighted).toBe(true)
  })

  test('keeps the entered list when the element count grows', async () => {
    const { ctx, rerender, result } = await renderNavigation()

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
    })
    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
    })
    await rerender({ elementCount: ELEMENT_COUNT + 8 })

    expect(ctx.get(result.current.model.enteredAtom)).toBe(true)
    expect(ctx.get(result.current.model.focusedIndexAtom)).toBe(1)
  })

  test('drops focus back to the container when the list empties while entered', async () => {
    const { ctx, rerender, result } = await renderNavigation()

    await act(async () => {
      result.current.getElementBindings(0).onFocus()
    })
    await rerender({ elementCount: 0 })

    expect(ctx.get(result.current.model.enteredAtom)).toBe(false)
    expect(ctx.get(result.current.model.focusedIndexAtom)).toBe(-1)
    expect(ctx.get(result.current.model.containerFocusRequestAtom)).toBe(true)
  })

  test('drops the native highlight while pointer modality disarms it', async () => {
    restorePlatform?.restore()
    const { ctx, result } = await renderNavigation()

    await act(async () => {
      isKeyboardFocusAtom(ctx, false)
    })
    await act(async () => {
      result.current.getElementBindings(0).onFocus()
    })

    expect(result.current.getElementBindings(0).highlighted).toBe(false)

    await act(async () => {
      isKeyboardFocusAtom(ctx, true)
    })

    expect(result.current.getElementBindings(0).highlighted).toBe(true)
  })

  test('publishes a region entry that focuses the remembered row of the list', async () => {
    const env = installListDom()
    try {
      const nodesRef = { current: new Map<number, null | ViewInstance>() }
      const asNode = (id: string) => env.dom.getNode(id) as unknown as ViewInstance
      nodesRef.current.set(0, asNode('before'))
      nodesRef.current.set(1, asNode('row-a'))
      nodesRef.current.set(2, asNode('row-b'))
      nodesRef.current.set(3, asNode('after'))
      const { result } = await renderNavigation({ nodesRef })
      await act(async () => {
        result.current.containerProps.ref(env.dom.getNode('list'))
      })
      await act(async () => {
        result.current.getElementBindings(2).onFocus()
      })
      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(ENTER_KEY))
      })
      env.dom.getNode('after').focus()
      let focused = false
      await act(async () => {
        focused = focusPreviousRegionEntry(env.dom.getNode('after'), env.dom.root)
      })

      expect(focused).toBe(true)
      expect(env.dom.getActive()?.id).toBe('row-b')
    } finally {
      env.restore()
    }
  })

  test('region entry falls back to the first row when the remembered row is unmounted', async () => {
    const env = installListDom()
    try {
      const nodesRef = { current: new Map<number, null | ViewInstance>() }
      nodesRef.current.set(0, env.dom.getNode('row-a') as unknown as ViewInstance)
      const { result } = await renderNavigation({ nodesRef })
      await act(async () => {
        result.current.containerProps.ref(env.dom.getNode('list'))
      })
      await act(async () => {
        result.current.getElementBindings(2).onFocus()
      })
      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(ENTER_KEY))
      })
      env.dom.getNode('after').focus()
      let focused = false
      await act(async () => {
        focused = focusPreviousRegionEntry(env.dom.getNode('after'), env.dom.root)
      })

      expect(focused).toBe(true)
      expect(env.dom.getActive()?.id).toBe('row-a')
    } finally {
      env.restore()
    }
  })

  describe('tab-through items', () => {
    test('keeps every item in the native tab order', async () => {
      const { result } = await renderNavigation({ tabThrough: true })

      for (let index = 0; index < ELEMENT_COUNT; index += 1)
        expect(result.current.getElementBindings(index).tabIndex).toBe(0)
    })

    test('still roves the highlight with arrows and wraps at the ends', async () => {
      const { result } = await renderNavigation({ tabThrough: true })

      await act(async () => {
        result.current.getElementBindings(0).onFocus()
      })
      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })

      expect(result.current.getElementBindings(0).highlighted).toBe(false)
      expect(result.current.getElementBindings(1).highlighted).toBe(true)
      expect(result.current.getElementBindings(1).tabIndex).toBe(0)

      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(PREVIOUS_KEY))
        result.current.containerProps.onKeyDown(createKeyDownEvent(PREVIOUS_KEY))
      })

      expect(result.current.getElementBindings(ELEMENT_COUNT - 1)).toMatchObject({
        highlighted: true,
        tabIndex: 0,
      })
    })

    test('leaves Tab to the page cycle instead of exiting the list', async () => {
      const { result } = await renderNavigation({ tabThrough: true })

      await act(async () => {
        result.current.getElementBindings(1).onFocus()
      })
      const event = createKeyDownEvent(ENTER_KEY)
      await act(async () => {
        result.current.containerProps.onKeyDown(event)
      })

      expect(event.preventDefault).not.toHaveBeenCalled()
      expect(event.stopPropagation).not.toHaveBeenCalled()
      expect(result.current.getElementBindings(1).highlighted).toBe(true)
    })

    test('does not mark the container as an entered roving list', async () => {
      const { result } = await renderNavigation({ tabThrough: true })
      const node = { dataset: {} as Record<string, string> }

      await act(async () => {
        result.current.containerProps.ref(node)
        result.current.getElementBindings(0).onFocus()
      })

      expect(node.dataset.listFocus).toBe('true')
      expect(node.dataset.listFocusEntered).toBeUndefined()
    })
  })
})
