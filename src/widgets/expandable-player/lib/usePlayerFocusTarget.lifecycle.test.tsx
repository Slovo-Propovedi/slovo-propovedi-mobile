import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { createRef, forwardRef, useImperativeHandle, useState } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { renderHookWithProviders, renderWithProviders } from 'shared/mocks/renderWithProviders'
import { playerFocusRequestAtom } from '../model/playerFocusRequest'
import { usePlayerFocusTarget } from './usePlayerFocusTarget'

const nodeA = { focus: jest.fn() }
const nodeB = { focus: jest.fn() }
const NODE_A = nodeA as unknown as ViewInstance
const NODE_B = nodeB as unknown as ViewInstance

const MockTarget = forwardRef<ViewInstance, { node: ViewInstance }>(({ node }, ref) => {
  useImperativeHandle(ref, () => node, [node])

  return null
})

interface HarnessHandle {
  setNode: (node: ViewInstance) => void
  setVisible: (visible: boolean) => void
}

const Harness = forwardRef<HarnessHandle>((_, ref) => {
  const [visible, setVisible] = useState(true)
  const [node, setNode] = useState<ViewInstance>(NODE_A)
  useImperativeHandle(ref, () => ({ setNode, setVisible }), [])
  const targetRef = usePlayerFocusTarget('expand')

  return visible ? <MockTarget node={node} ref={targetRef} /> : null
})

describe('usePlayerFocusTarget target lifecycle', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    nodeA.focus.mockClear()
    nodeB.focus.mockClear()
  })

  afterEach(() => {
    restorePlatform.restore()
    jest.restoreAllMocks()
  })

  test('skips a node that detaches in the same commit and defers to the next mount', async () => {
    const ctx = createCtx()
    const handle = createRef<HarnessHandle>()
    await renderWithProviders(<Harness ref={handle} />, { ctx })

    await act(async () => {
      playerFocusRequestAtom(ctx, 'expand')
      handle.current?.setVisible(false)
    })
    expect(nodeA.focus).not.toHaveBeenCalled()
    expect(ctx.get(playerFocusRequestAtom)).toBe('expand')

    await act(async () => {
      handle.current?.setNode(NODE_B)
      handle.current?.setVisible(true)
    })
    expect(nodeA.focus).not.toHaveBeenCalled()
    expect(nodeB.focus).toHaveBeenCalledTimes(1)
    expect(ctx.get(playerFocusRequestAtom)).toBeNull()
  })

  test('clears a request without focusing when the target page is inactive', async () => {
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(
      () => usePlayerFocusTarget('expand', undefined, false),
      { ctx },
    )
    const focus = jest.fn()
    const node = { focus } as unknown as ViewInstance

    await act(async () => {
      result.current(node)
    })
    await act(async () => {
      playerFocusRequestAtom(ctx, 'expand')
    })

    expect(focus).not.toHaveBeenCalled()
    expect(ctx.get(playerFocusRequestAtom)).toBeNull()
  })

  test('keeps a pending request while the staged target is not settled, then focuses it', async () => {
    const ctx = createCtx()
    const { rerender, result } = await renderHookWithProviders(
      ({ isSettled }: { isSettled: boolean }) =>
        usePlayerFocusTarget('playPause', undefined, isSettled, true),
      { ctx, initialProps: { isSettled: false } },
    )
    const focus = jest.fn()
    const node = { focus } as unknown as ViewInstance

    await act(async () => {
      result.current(node)
    })
    await act(async () => {
      playerFocusRequestAtom(ctx, 'playPause')
    })

    expect(focus).not.toHaveBeenCalled()
    expect(ctx.get(playerFocusRequestAtom)).toBe('playPause')

    await act(async () => {
      rerender({ isSettled: true })
    })

    expect(focus).toHaveBeenCalledTimes(1)
    expect(ctx.get(playerFocusRequestAtom)).toBeNull()
  })

  test('consumes a kept-pending request when the staged target unmounts before settle', async () => {
    const ctx = createCtx()
    const { result, unmount } = await renderHookWithProviders(
      () => usePlayerFocusTarget('playPause', undefined, false, true),
      { ctx },
    )
    const focus = jest.fn()
    const node = { focus } as unknown as ViewInstance

    await act(async () => {
      result.current(node)
    })
    await act(async () => {
      playerFocusRequestAtom(ctx, 'playPause')
    })

    expect(focus).not.toHaveBeenCalled()
    expect(ctx.get(playerFocusRequestAtom)).toBe('playPause')

    await act(async () => {
      unmount()
    })

    expect(focus).not.toHaveBeenCalled()
    expect(ctx.get(playerFocusRequestAtom)).toBeNull()
  })
})
