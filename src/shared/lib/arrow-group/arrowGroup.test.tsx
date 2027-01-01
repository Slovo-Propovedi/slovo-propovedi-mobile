import { act } from '@testing-library/react-native'
import { Platform, type ViewInstance } from 'react-native'
import { getSharedTestCtx, renderHookWithProviders } from '../../mocks/renderWithProviders'
import { isKeyboardFocusAtom } from '../focus-visibility/isKeyboardFocus'
import { createKeyEvent } from '../testing/createKeyEvent'
import { installFakeDom } from '../testing/installFakeDom'
import { useArrowGroup } from './useArrowGroup'
import { useDomArrowGroup } from './useDomArrowGroup'
import { useMenuArrowFocus } from './useMenuArrowFocus'

interface TestNode {
  focus: jest.Mock
  setAttribute: jest.Mock
  tabIndex: number
}

const createNode = (): TestNode & ViewInstance =>
  ({ focus: jest.fn(), setAttribute: jest.fn(), tabIndex: 0 }) as unknown as TestNode & ViewInstance

const createScrollNode = () =>
  ({ ...createNode(), scrollIntoView: jest.fn() }) as unknown as {
    scrollIntoView: jest.Mock
  } & TestNode &
    ViewInstance

const createContainer = (nodes: unknown[]) => {
  const container: {
    contains: (target: unknown) => boolean
    focus: jest.Mock
    querySelectorAll: jest.Mock
    tabIndex: number
  } = {
    contains: target => target === container || nodes.includes(target),
    focus: jest.fn(),
    querySelectorAll: jest.fn(() => nodes),
    tabIndex: 0,
  }

  return container
}

const renderGroup = (
  options: {
    isSuspended?: boolean
    itemCount?: number
    orientation?: 'horizontal' | 'vertical'
  } = {},
) =>
  renderHookWithProviders(() =>
    useArrowGroup({
      isSuspended: options.isSuspended,
      itemCount: options.itemCount ?? 3,
      orientation: options.orientation ?? 'vertical',
    }),
  )

describe('useArrowGroup', () => {
  test('ArrowDown moves DOM focus to the next registered member and blocks scroll', async () => {
    const { result } = await renderGroup()
    const first = createNode()
    const second = createNode()
    await act(async () => {
      result.current.getItemRef(0)(first)
      result.current.getItemRef(1)(second)
    })
    const event = createKeyEvent({ key: 'ArrowDown', target: first })

    await act(async () => {
      result.current.containerProps.onKeyDown(event)
    })

    expect(second.focus).toHaveBeenCalledTimes(1)
    expect(first.focus).not.toHaveBeenCalled()
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('wraps at both ends and still prevents page scroll', async () => {
    const { result } = await renderGroup({ itemCount: 2 })
    const first = createNode()
    const last = createNode()
    await act(async () => {
      result.current.getItemRef(0)(first)
      result.current.getItemRef(1)(last)
    })
    const up = createKeyEvent({ key: 'ArrowUp', target: first })
    const down = createKeyEvent({ key: 'ArrowDown', target: last })

    await act(async () => {
      result.current.containerProps.onKeyDown(up)
      result.current.containerProps.onKeyDown(down)
    })

    expect(last.focus).toHaveBeenCalledTimes(1)
    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(up.preventDefault).toHaveBeenCalledTimes(1)
    expect(down.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('horizontal group uses Left/Right and ignores Up/Down', async () => {
    const { result } = await renderGroup({ orientation: 'horizontal' })
    const first = createNode()
    const second = createNode()
    await act(async () => {
      result.current.getItemRef(0)(first)
      result.current.getItemRef(1)(second)
    })
    const vertical = createKeyEvent({ key: 'ArrowDown', target: first })
    const right = createKeyEvent({ key: 'ArrowRight', target: first })

    await act(async () => {
      result.current.containerProps.onKeyDown(vertical)
      result.current.containerProps.onKeyDown(right)
    })

    expect(vertical.preventDefault).not.toHaveBeenCalled()
    expect(second.focus).toHaveBeenCalledTimes(1)
  })

  test('Tab is left to the browser so it exits the group normally', async () => {
    const { result } = await renderGroup()
    const first = createNode()
    await act(async () => {
      result.current.getItemRef(0)(first)
    })
    const tab = createKeyEvent({ key: 'Tab', target: first })

    await act(async () => {
      result.current.containerProps.onKeyDown(tab)
    })

    expect(first.focus).not.toHaveBeenCalled()
    expect(tab.preventDefault).not.toHaveBeenCalled()
    expect(tab.stopPropagation).not.toHaveBeenCalled()
  })
})

describe('useDomArrowGroup', () => {
  const renderAttachedGroup = async (nodes: unknown[]) => {
    const first = nodes[0]
    const container = createContainer(nodes)
    const rendered = await renderHookWithProviders(
      (_props: { tick?: number }) => useDomArrowGroup({ orientation: 'horizontal' }),
      { initialProps: {} },
    )
    ;(rendered.result.current.containerRef as { current: unknown }).current = container
    await act(async () => {
      rendered.rerender({ tick: 1 })
    })

    return { ...rendered, container, first }
  }

  test('arms roving on mount: the container is the only tab stop, members are -1', async () => {
    const first = createNode()
    const second = createNode()
    const { container } = await renderAttachedGroup([first, second])

    expect(container.tabIndex).toBe(0)
    expect(first.tabIndex).toBe(-1)
    expect(second.tabIndex).toBe(-1)
  })

  test('Left/Right on the focused container move focus into its first button', async () => {
    const first = createNode()
    const second = createNode()
    const { container, result } = await renderAttachedGroup([first, second])

    const right = createKeyEvent({ key: 'ArrowRight', target: container })
    await act(async () => {
      result.current.containerProps.onKeyDown(right)
    })

    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(second.focus).not.toHaveBeenCalled()
    expect(right.preventDefault).toHaveBeenCalledTimes(1)
    expect(right.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('single-member group leaves arrows untouched and still enters its member on Tab', async () => {
    const only = createNode()
    const { container, result } = await renderAttachedGroup([only])

    const rightOnContainer = createKeyEvent({ key: 'ArrowRight', target: container })
    const leftOnMember = createKeyEvent({ key: 'ArrowLeft', target: only })
    await act(async () => {
      result.current.containerProps.onKeyDown(rightOnContainer)
      result.current.containerProps.onKeyDown(leftOnMember)
    })

    expect(only.focus).not.toHaveBeenCalled()
    expect(rightOnContainer.preventDefault).not.toHaveBeenCalled()
    expect(leftOnMember.preventDefault).not.toHaveBeenCalled()

    const tab = createKeyEvent({ key: 'Tab', target: container })
    await act(async () => {
      result.current.containerProps.onKeyDown(tab)
    })

    expect(only.focus).toHaveBeenCalledTimes(1)
    expect(tab.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('Tab on the focused container enters its first button and consumes the event', async () => {
    const first = createNode()
    const second = createNode()
    const { container, result } = await renderAttachedGroup([first, second])

    const tab = createKeyEvent({ key: 'Tab', target: container })
    await act(async () => {
      result.current.containerProps.onKeyDown(tab)
    })

    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(second.focus).not.toHaveBeenCalled()
    expect(tab.preventDefault).toHaveBeenCalledTimes(1)
    expect(tab.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('Shift+Tab from a member returns to the container', async () => {
    const first = createNode()
    const second = createNode()
    const { container, result } = await renderAttachedGroup([first, second])

    const shiftTab = createKeyEvent({ key: 'Tab', shiftKey: true, target: second })
    await act(async () => {
      result.current.containerProps.onKeyDown(shiftTab)
    })

    expect(container.focus).toHaveBeenCalledTimes(1)
    expect(second.focus).not.toHaveBeenCalled()
    expect(shiftTab.preventDefault).toHaveBeenCalledTimes(1)
    expect(shiftTab.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('plain Tab on a member is left to the page cycle', async () => {
    const first = createNode()
    const second = createNode()
    const { result } = await renderAttachedGroup([first, second])

    const tab = createKeyEvent({ key: 'Tab', target: first })
    await act(async () => {
      result.current.containerProps.onKeyDown(tab)
    })

    expect(second.focus).not.toHaveBeenCalled()
    expect(tab.preventDefault).not.toHaveBeenCalled()
  })

  test('Tab on the container re-enters the last-focused button', async () => {
    const first = createNode()
    const second = createNode()
    const { container, result } = await renderAttachedGroup([first, second])

    const right = createKeyEvent({ key: 'ArrowRight', target: container })
    const rightAgain = createKeyEvent({ key: 'ArrowRight', target: first })
    const shiftTab = createKeyEvent({ key: 'Tab', shiftKey: true, target: second })
    const tab = createKeyEvent({ key: 'Tab', target: container })
    await act(async () => {
      result.current.containerProps.onKeyDown(right)
      result.current.containerProps.onKeyDown(rightAgain)
      result.current.containerProps.onKeyDown(shiftTab)
      result.current.containerProps.onKeyDown(tab)
    })

    expect(second.focus).toHaveBeenCalledTimes(2)
    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(tab.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('Left/Right move real DOM focus between queried buttons and wrap at ends', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const { result } = await renderHookWithProviders(() =>
      useDomArrowGroup({ orientation: 'horizontal' }),
    )
    ;(result.current.containerRef as { current: unknown }).current = container

    const right = createKeyEvent({ key: 'ArrowRight', target: first })
    await act(async () => {
      result.current.containerProps.onKeyDown(right)
    })
    expect(second.focus).toHaveBeenCalledTimes(1)
    expect(right.preventDefault).toHaveBeenCalledTimes(1)

    const rightAtEnd = createKeyEvent({ key: 'ArrowRight', target: second })
    await act(async () => {
      result.current.containerProps.onKeyDown(rightAtEnd)
    })
    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(rightAtEnd.preventDefault).toHaveBeenCalledTimes(1)

    const left = createKeyEvent({ key: 'ArrowLeft', target: second })
    await act(async () => {
      result.current.containerProps.onKeyDown(left)
    })
    expect(first.focus).toHaveBeenCalledTimes(2)

    const leftAtStart = createKeyEvent({ key: 'ArrowLeft', target: first })
    await act(async () => {
      result.current.containerProps.onKeyDown(leftAtStart)
    })
    expect(second.focus).toHaveBeenCalledTimes(2)
  })

  test('stands down while another surface owns the arrows', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const { result } = await renderHookWithProviders(() =>
      useDomArrowGroup({ isSuspended: true, orientation: 'horizontal' }),
    )
    ;(result.current.containerRef as { current: unknown }).current = container
    const right = createKeyEvent({ key: 'ArrowRight', target: first })

    await act(async () => {
      result.current.containerProps.onKeyDown(right)
    })

    expect(second.focus).not.toHaveBeenCalled()
    expect(right.preventDefault).not.toHaveBeenCalled()
  })

  test('roving-member mode removes the host from the tab order and makes the first button the stop', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const rendered = await renderHookWithProviders(
      (_props: { tick?: number }) =>
        useDomArrowGroup({ containerTabStop: false, orientation: 'horizontal' }),
      { initialProps: {} },
    )
    ;(rendered.result.current.containerRef as { current: unknown }).current = container
    await act(async () => {
      rendered.rerender({ tick: 1 })
    })

    expect(container.tabIndex).toBe(-1)
    expect(first.tabIndex).toBe(0)
    expect(second.tabIndex).toBe(-1)
  })

  test('disarmed mode removes the container and every member from the tab order', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const rendered = await renderHookWithProviders(
      (props: { disarmed: boolean }) =>
        useDomArrowGroup({ disarmed: props.disarmed, orientation: 'horizontal' }),
      { initialProps: { disarmed: false } },
    )
    ;(rendered.result.current.containerRef as { current: unknown }).current = container

    await act(async () => {
      rendered.rerender({ disarmed: false })
    })
    expect(container.tabIndex).toBe(0)
    expect(first.tabIndex).toBe(-1)
    expect(second.tabIndex).toBe(-1)

    await act(async () => {
      rendered.rerender({ disarmed: true })
    })
    expect(container.tabIndex).toBe(-1)
    expect(first.tabIndex).toBe(-1)
    expect(second.tabIndex).toBe(-1)

    await act(async () => {
      rendered.rerender({ disarmed: false })
    })
    expect(container.tabIndex).toBe(0)
    expect(first.tabIndex).toBe(-1)
    expect(second.tabIndex).toBe(-1)
  })

  test('disarmed roving-member mode leaves no member with a tab stop', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const rendered = await renderHookWithProviders(
      (props: { disarmed: boolean }) =>
        useDomArrowGroup({
          containerTabStop: false,
          disarmed: props.disarmed,
          orientation: 'horizontal',
        }),
      { initialProps: { disarmed: false } },
    )
    ;(rendered.result.current.containerRef as { current: unknown }).current = container

    await act(async () => {
      rendered.rerender({ disarmed: false })
    })
    expect(container.tabIndex).toBe(-1)
    expect(first.tabIndex).toBe(0)
    expect(second.tabIndex).toBe(-1)

    await act(async () => {
      rendered.rerender({ disarmed: true })
    })
    expect(container.tabIndex).toBe(-1)
    expect(first.tabIndex).toBe(-1)
    expect(second.tabIndex).toBe(-1)

    await act(async () => {
      rendered.rerender({ disarmed: false })
    })
    expect(container.tabIndex).toBe(-1)
    expect(first.tabIndex).toBe(0)
    expect(second.tabIndex).toBe(-1)
  })

  test('disarmed group ignores arrow and Tab keys', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const rendered = await renderHookWithProviders(
      (_props: { disarmed: boolean }) =>
        useDomArrowGroup({ disarmed: true, orientation: 'horizontal' }),
      { initialProps: { disarmed: true } },
    )
    ;(rendered.result.current.containerRef as { current: unknown }).current = container
    await act(async () => {
      rendered.rerender({ disarmed: true })
    })
    const right = createKeyEvent({ key: 'ArrowRight', target: container })
    const tab = createKeyEvent({ key: 'Tab', target: container })

    await act(async () => {
      rendered.result.current.containerProps.onKeyDown(right)
      rendered.result.current.containerProps.onKeyDown(tab)
    })

    expect(first.focus).not.toHaveBeenCalled()
    expect(right.preventDefault).not.toHaveBeenCalled()
    expect(tab.preventDefault).not.toHaveBeenCalled()
  })

  test('roving-member mode moves the tab stop with the arrow rove and leaves Tab forward to the page', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const onShiftTab = jest.fn(() => true)
    const rendered = await renderHookWithProviders(
      (_props: { tick?: number }) =>
        useDomArrowGroup({
          containerTabStop: false,
          onShiftTabFromContainer: onShiftTab,
          orientation: 'horizontal',
        }),
      { initialProps: {} },
    )
    ;(rendered.result.current.containerRef as { current: unknown }).current = container
    await act(async () => {
      rendered.rerender({ tick: 1 })
    })

    const right = createKeyEvent({ key: 'ArrowRight', target: first })
    await act(async () => {
      rendered.result.current.containerProps.onKeyDown(right)
    })
    expect(second.focus).toHaveBeenCalledTimes(1)
    expect(first.tabIndex).toBe(-1)
    expect(second.tabIndex).toBe(0)

    const forwardTab = createKeyEvent({ key: 'Tab', target: second })
    await act(async () => {
      rendered.result.current.containerProps.onKeyDown(forwardTab)
    })
    expect(forwardTab.preventDefault).not.toHaveBeenCalled()

    const backwardTab = createKeyEvent({ key: 'Tab', shiftKey: true, target: second })
    await act(async () => {
      rendered.result.current.containerProps.onKeyDown(backwardTab)
    })
    expect(onShiftTab).toHaveBeenCalledTimes(1)
    expect(backwardTab.preventDefault).toHaveBeenCalledTimes(1)
  })

  const createVisualNode = (left: number, inert = false) => ({
    ...createNode(),
    closest: (selector: string) => (inert && selector.includes('inert') ? {} : null),
    getBoundingClientRect: () => ({ height: 36, left, top: 0, width: 36 }),
  })

  const attachScopedGroup = async (container: unknown, memberRootRef?: { current: unknown }) => {
    const rendered = await renderHookWithProviders(
      (_props: { tick?: number }) =>
        useDomArrowGroup({
          containerTabStop: false,
          hintGroup: 'pill',
          memberRootRef,
          orientation: 'horizontal',
        }),
      { initialProps: {} },
    )
    ;(rendered.result.current.containerRef as { current: unknown }).current = container
    await act(async () => {
      rendered.rerender({ tick: 1 })
    })

    return rendered
  }

  test('joins the member root in visual order and drops inert members', async () => {
    const expand = createVisualNode(340)
    const play = createVisualNode(300)
    const inertPrev = createVisualNode(260, true)
    const transport = createContainer([inertPrev, play])
    const { result } = await attachScopedGroup(createContainer([expand]), { current: transport })

    expect(play.tabIndex).toBe(0)
    expect(expand.tabIndex).toBe(-1)
    expect(inertPrev.tabIndex).toBe(0)

    const right = createKeyEvent({ key: 'ArrowRight', target: play })
    await act(async () => {
      result.current.containerProps.onKeyDown(right)
    })

    expect(expand.focus).toHaveBeenCalledTimes(1)
    expect(right.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('disarmed group leaves member-root members untouched', async () => {
    const expand = createVisualNode(340)
    const play = createVisualNode(300)
    const memberRootRef = { current: createContainer([play]) }
    const rendered = await renderHookWithProviders(
      (props: { disarmed: boolean }) =>
        useDomArrowGroup({
          containerTabStop: false,
          disarmed: props.disarmed,
          hintGroup: 'pill',
          memberRootRef,
          orientation: 'horizontal',
        }),
      { initialProps: { disarmed: true } },
    )
    const container = createContainer([expand])
    ;(rendered.result.current.containerRef as { current: unknown }).current = container
    await act(async () => {
      rendered.rerender({ disarmed: true })
    })

    expect(container.tabIndex).toBe(-1)
    expect(expand.tabIndex).toBe(-1)
    expect(play.tabIndex).toBe(0)

    const right = createKeyEvent({ key: 'ArrowRight', target: expand })
    await act(async () => {
      rendered.result.current.containerProps.onKeyDown(right)
    })
    expect(play.focus).not.toHaveBeenCalled()
    expect(right.preventDefault).not.toHaveBeenCalled()
  })

  test('routes arrows from a member-root member through the document keydown listener', async () => {
    const expand = createVisualNode(340)
    const play = createVisualNode(300)
    const memberRootRef = { current: createContainer([play]) }
    const dom = installFakeDom()
    try {
      await attachScopedGroup(createContainer([expand]), memberRootRef)
      const right = createKeyEvent({ key: 'ArrowRight', target: play })
      await act(async () => {
        dom.dispatchKeyDown(right)
      })

      expect(expand.focus).toHaveBeenCalledTimes(1)
      expect(right.preventDefault).toHaveBeenCalledTimes(1)
    } finally {
      dom.restore()
    }
  })

  test('ignores document keydown events already consumed by the island handler', async () => {
    const expand = createVisualNode(340)
    const play = createVisualNode(300)
    const memberRootRef = { current: createContainer([play]) }
    const dom = installFakeDom()
    try {
      await attachScopedGroup(createContainer([expand]), memberRootRef)
      const consumed = {
        ...createKeyEvent({ key: 'ArrowRight', target: expand }),
        defaultPrevented: true,
      }
      await act(async () => {
        dom.dispatchKeyDown(consumed)
      })

      expect(expand.focus).not.toHaveBeenCalled()
    } finally {
      dom.restore()
    }
  })
})

describe('useMenuArrowFocus', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    isKeyboardFocusAtom(getSharedTestCtx(), false)
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('autofocuses the first menu item when opened with keyboard modality armed', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    const { rerender, result } = await renderHookWithProviders(
      (props: { visible: boolean }) => useMenuArrowFocus(props),
      { initialProps: { visible: false } },
    )
    ;(result.current.containerRef as { current: unknown }).current = container

    await act(async () => {
      rerender({ visible: true })
    })

    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(second.focus).not.toHaveBeenCalled()
  })

  test('autofocuses the first item when the container mounts after the menu opens', async () => {
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    const first = createNode()
    const container = createContainer([first])
    const { rerender, result } = await renderHookWithProviders(
      (props: { visible: boolean }) => useMenuArrowFocus(props),
      { initialProps: { visible: false } },
    )

    await act(async () => {
      rerender({ visible: true })
    })
    expect(first.focus).not.toHaveBeenCalled()

    await act(async () => {
      result.current.menuProps.ref(container as unknown as ViewInstance)
    })

    expect(first.focus).toHaveBeenCalledTimes(1)
  })

  test('scrolls the autofocused first item into view on web', async () => {
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    const first = createScrollNode()
    const container = createContainer([first])
    const { rerender, result } = await renderHookWithProviders(
      (props: { visible: boolean }) => useMenuArrowFocus(props),
      { initialProps: { visible: false } },
    )
    ;(result.current.containerRef as { current: unknown }).current = container

    await act(async () => {
      rerender({ visible: true })
    })

    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(first.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
  })

  test('scrolls the arrow-focused item into view on web', async () => {
    const first = createScrollNode()
    const second = createScrollNode()
    const container = createContainer([first, second])
    const { result } = await renderHookWithProviders(() => useMenuArrowFocus({ visible: false }))
    ;(result.current.containerRef as { current: unknown }).current = container

    await act(async () => {
      result.current.menuProps.onKeyDown(createKeyEvent({ key: 'ArrowDown', target: first }))
    })

    expect(second.focus).toHaveBeenCalledTimes(1)
    expect(second.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
    expect(first.scrollIntoView).not.toHaveBeenCalled()
  })

  test('scrolls the Tab-focused item into view on web', async () => {
    const first = createScrollNode()
    const second = createScrollNode()
    const container = createContainer([first, second])
    const { result } = await renderHookWithProviders(() => useMenuArrowFocus({ visible: false }))
    ;(result.current.containerRef as { current: unknown }).current = container

    await act(async () => {
      result.current.menuProps.onKeyDown(createKeyEvent({ key: 'Tab', target: first }))
    })

    expect(second.focus).toHaveBeenCalledTimes(1)
    expect(second.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
  })

  test('autofocuses the first item on every open in a close-reopen loop', async () => {
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    const first = createNode()
    const container = createContainer([first])
    const { rerender, result } = await renderHookWithProviders(
      (props: { visible: boolean }) => useMenuArrowFocus(props),
      { initialProps: { visible: false } },
    )

    for (let cycle = 0; cycle < 3; cycle += 1) {
      await act(async () => {
        rerender({ visible: true })
        result.current.menuProps.ref(container as unknown as ViewInstance)
      })
      expect(first.focus).toHaveBeenCalledTimes(cycle + 1)
      await act(async () => {
        rerender({ visible: false })
        result.current.menuProps.ref(null)
      })
    }
  })

  test('autofocuses only once per open even when the container re-attaches', async () => {
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const { rerender, result } = await renderHookWithProviders(
      (props: { visible: boolean }) => useMenuArrowFocus(props),
      { initialProps: { visible: false } },
    )

    await act(async () => {
      rerender({ visible: true })
      result.current.menuProps.ref(container as unknown as ViewInstance)
      result.current.menuProps.ref(container as unknown as ViewInstance)
    })

    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(second.focus).not.toHaveBeenCalled()
  })

  test('does not autofocus the first item when the menu opens from a tap', async () => {
    const first = createNode()
    const container = createContainer([first])
    const { rerender, result } = await renderHookWithProviders(
      (props: { visible: boolean }) => useMenuArrowFocus(props),
      { initialProps: { visible: false } },
    )
    ;(result.current.containerRef as { current: unknown }).current = container

    await act(async () => {
      rerender({ visible: true })
    })

    expect(first.focus).not.toHaveBeenCalled()
  })

  test('ArrowUp/ArrowDown move between items and wrap at the ends', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    const { result } = await renderHookWithProviders(() => useMenuArrowFocus({ visible: false }))
    ;(result.current.containerRef as { current: unknown }).current = container

    const down = createKeyEvent({ key: 'ArrowDown', target: first })
    const upAtTop = createKeyEvent({ key: 'ArrowUp', target: second })
    await act(async () => {
      result.current.menuProps.onKeyDown(upAtTop)
    })
    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(upAtTop.preventDefault).toHaveBeenCalledTimes(1)

    await act(async () => {
      result.current.menuProps.onKeyDown(down)
    })
    expect(second.focus).toHaveBeenCalledTimes(1)

    const downAtEnd = createKeyEvent({ key: 'ArrowDown', target: second })
    await act(async () => {
      result.current.menuProps.onKeyDown(downAtEnd)
    })
    expect(first.focus).toHaveBeenCalledTimes(2)
    expect(downAtEnd.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('2D menu: Left/Right stay in the primary grid and Up/Down bridge grid and rows', async () => {
    const grid = [createNode(), createNode(), createNode()]
    const rows = [createNode(), createNode()]
    const container = createContainer([...grid, ...rows])
    const { result } = await renderHookWithProviders(() =>
      useMenuArrowFocus({ gridCount: 3, visible: false }),
    )
    ;(result.current.containerRef as { current: unknown }).current = container

    const press = async (key: string, target: unknown) => {
      const event = createKeyEvent({ key, target })
      await act(async () => {
        result.current.menuProps.onKeyDown(event)
      })

      return event
    }

    await press('ArrowRight', grid[0])
    expect(grid[1].focus).toHaveBeenCalledTimes(1)
    await press('ArrowLeft', grid[0])
    expect(grid[2].focus).toHaveBeenCalledTimes(1)
    await press('ArrowDown', grid[1])
    expect(rows[0].focus).toHaveBeenCalledTimes(1)
    await press('ArrowDown', rows[1])
    expect(grid[0].focus).toHaveBeenCalledTimes(1)
    await press('ArrowUp', grid[0])
    expect(rows[1].focus).toHaveBeenCalledTimes(1)
    await press('ArrowUp', rows[0])
    expect(grid[0].focus).toHaveBeenCalledTimes(2)

    const rowRight = await press('ArrowRight', rows[0])
    expect(rowRight.preventDefault).not.toHaveBeenCalled()
  })

  test('reports a blocked Up/Down at the menu edge and still consumes the key', async () => {
    const only = createNode()
    const container = createContainer([only])
    const onBlockedArrow = jest.fn()
    const { result } = await renderHookWithProviders(() =>
      useMenuArrowFocus({ onBlockedArrow, visible: false }),
    )
    ;(result.current.containerRef as { current: unknown }).current = container

    const down = createKeyEvent({ key: 'ArrowDown', target: only })
    await act(async () => {
      result.current.menuProps.onKeyDown(down)
    })

    expect(onBlockedArrow).toHaveBeenCalledWith('down')
    expect(down.preventDefault).toHaveBeenCalledTimes(1)

    const up = createKeyEvent({ key: 'ArrowUp', target: only })
    await act(async () => {
      result.current.menuProps.onKeyDown(up)
    })

    expect(onBlockedArrow).toHaveBeenLastCalledWith('up')
  })

  test('does not report a blocked direction when the arrow focus moves', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const onBlockedArrow = jest.fn()
    const { result } = await renderHookWithProviders(() =>
      useMenuArrowFocus({ onBlockedArrow, visible: false }),
    )
    ;(result.current.containerRef as { current: unknown }).current = container

    await act(async () => {
      result.current.menuProps.onKeyDown(createKeyEvent({ key: 'ArrowDown', target: first }))
    })

    expect(onBlockedArrow).not.toHaveBeenCalled()
  })

  test('Tab moves to the next menu item and consumes the key', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const { result } = await renderHookWithProviders(() => useMenuArrowFocus({ visible: false }))
    ;(result.current.containerRef as { current: unknown }).current = container
    const tab = createKeyEvent({ key: 'Tab', target: first })

    await act(async () => {
      result.current.menuProps.onKeyDown(tab)
    })

    expect(first.focus).not.toHaveBeenCalled()
    expect(second.focus).toHaveBeenCalledTimes(1)
    expect(tab.preventDefault).toHaveBeenCalledTimes(1)
    expect(tab.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('Tab on the last menu item wraps to the first and consumes the key', async () => {
    const first = createNode()
    const last = createNode()
    const container = createContainer([first, last])
    const { result } = await renderHookWithProviders(() => useMenuArrowFocus({ visible: false }))
    ;(result.current.containerRef as { current: unknown }).current = container
    const tab = createKeyEvent({ key: 'Tab', target: last })

    await act(async () => {
      result.current.menuProps.onKeyDown(tab)
    })

    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(tab.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('Shift+Tab moves to the previous menu item and consumes the key', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const { result } = await renderHookWithProviders(() => useMenuArrowFocus({ visible: false }))
    ;(result.current.containerRef as { current: unknown }).current = container
    const shiftTab = createKeyEvent({ key: 'Tab', shiftKey: true, target: second })

    await act(async () => {
      result.current.menuProps.onKeyDown(shiftTab)
    })

    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(shiftTab.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('Shift+Tab on the first menu item wraps to the last and consumes the key', async () => {
    const first = createNode()
    const last = createNode()
    const container = createContainer([first, last])
    const { result } = await renderHookWithProviders(() => useMenuArrowFocus({ visible: false }))
    ;(result.current.containerRef as { current: unknown }).current = container
    const shiftTab = createKeyEvent({ key: 'Tab', shiftKey: true, target: first })

    await act(async () => {
      result.current.menuProps.onKeyDown(shiftTab)
    })

    expect(last.focus).toHaveBeenCalledTimes(1)
    expect(shiftTab.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('Tab cycles the flattened grid+rows order and Shift+Tab mirrors it', async () => {
    const grid = [createNode(), createNode(), createNode()]
    const rows = [createNode(), createNode()]
    const container = createContainer([...grid, ...rows])
    const { result } = await renderHookWithProviders(() =>
      useMenuArrowFocus({ gridCount: 3, visible: false }),
    )
    ;(result.current.containerRef as { current: unknown }).current = container

    const press = async (shiftKey: boolean, target: unknown) => {
      const event = createKeyEvent({ key: 'Tab', shiftKey, target })
      await act(async () => {
        result.current.menuProps.onKeyDown(event)
      })

      return event
    }

    await press(false, grid[2])
    expect(rows[0].focus).toHaveBeenCalledTimes(1)
    await press(false, rows[1])
    expect(grid[0].focus).toHaveBeenCalledTimes(1)
    await press(true, grid[0])
    expect(rows[1].focus).toHaveBeenCalledTimes(1)
    await press(true, rows[0])
    expect(grid[2].focus).toHaveBeenCalledTimes(1)
  })

  test('single-item menu consumes Tab on its only item without leaving it', async () => {
    const only = createNode()
    const container = createContainer([only])
    const { result } = await renderHookWithProviders(() => useMenuArrowFocus({ visible: false }))
    ;(result.current.containerRef as { current: unknown }).current = container
    const tab = createKeyEvent({ key: 'Tab', target: only })
    const shiftTab = createKeyEvent({ key: 'Tab', shiftKey: true, target: only })

    await act(async () => {
      result.current.menuProps.onKeyDown(tab)
      result.current.menuProps.onKeyDown(shiftTab)
    })

    expect(only.focus).not.toHaveBeenCalled()
    expect(tab.preventDefault).toHaveBeenCalledTimes(1)
    expect(shiftTab.preventDefault).toHaveBeenCalledTimes(1)
  })
})

describe('useMenuArrowFocus off web', () => {
  test('focuses the item without scrolling it into view', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'ios')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    try {
      const first = createScrollNode()
      const container = createContainer([first])
      const { rerender, result } = await renderHookWithProviders(
        (props: { visible: boolean }) => useMenuArrowFocus(props),
        { initialProps: { visible: false } },
      )
      ;(result.current.containerRef as { current: unknown }).current = container

      await act(async () => {
        rerender({ visible: true })
      })

      expect(first.focus).toHaveBeenCalledTimes(1)
      expect(first.scrollIntoView).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
    }
  })
})
