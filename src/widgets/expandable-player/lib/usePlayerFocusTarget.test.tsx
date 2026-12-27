import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { playerFocusRequestAtom } from '../model/playerFocusRequest'
import { usePlayerFocusTarget } from './usePlayerFocusTarget'

describe('usePlayerFocusTarget', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
    jest.restoreAllMocks()
  })

  test('focuses the mounted node once when the matching request arrives and consumes it', async () => {
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(
      () => usePlayerFocusTarget('playPause', undefined),
      { ctx },
    )
    const node = { focus: jest.fn() }
    const secondNode = { focus: jest.fn() }

    await act(async () => {
      result.current(node as never)
    })
    expect(node.focus).not.toHaveBeenCalled()

    await act(async () => {
      playerFocusRequestAtom(ctx, 'playPause')
    })
    expect(node.focus).toHaveBeenCalledTimes(1)
    expect(ctx.get(playerFocusRequestAtom)).toBeNull()

    await act(async () => {
      result.current(secondNode as never)
    })
    expect(secondNode.focus).not.toHaveBeenCalled()
  })

  test('focuses without scrolling so an off-screen band cannot scroll its clip area', async () => {
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(
      () => usePlayerFocusTarget('openHistory', undefined),
      { ctx },
    )
    const node = { focus: jest.fn() }

    await act(async () => {
      result.current(node as never)
    })
    await act(async () => {
      playerFocusRequestAtom(ctx, 'openHistory')
    })

    expect(node.focus).toHaveBeenCalledWith({ preventScroll: true })
  })

  test('does not focus a node for a different request target', async () => {
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(
      () => usePlayerFocusTarget('expand', undefined),
      { ctx },
    )
    const node = { focus: jest.fn() }

    await act(async () => {
      result.current(node as never)
    })
    await act(async () => {
      playerFocusRequestAtom(ctx, 'playPause')
    })

    expect(node.focus).not.toHaveBeenCalled()
    expect(ctx.get(playerFocusRequestAtom)).toBe('playPause')
  })

  test('forwards the node to the external ref', async () => {
    const externalRef = { current: null }
    const { result } = await renderHookWithProviders(
      () => usePlayerFocusTarget('expand', externalRef as never),
      { ctx: createCtx() },
    )
    const node = { focus: jest.fn() }

    await act(async () => {
      result.current(node as never)
    })

    expect(externalRef.current).toBe(node)
  })

  test('requests native TV focus for the expand target', async () => {
    restorePlatform.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const ctx = createCtx()
    const { result } = await renderHookWithProviders(
      () => usePlayerFocusTarget('expand', undefined),
      { ctx },
    )
    const node = { requestTVFocus: jest.fn() }

    await act(async () => {
      result.current(node as never)
    })
    await act(async () => {
      playerFocusRequestAtom(ctx, 'expand')
    })

    expect(node.requestTVFocus).toHaveBeenCalledTimes(1)
    expect(ctx.get(playerFocusRequestAtom)).toBeNull()
  })
})
