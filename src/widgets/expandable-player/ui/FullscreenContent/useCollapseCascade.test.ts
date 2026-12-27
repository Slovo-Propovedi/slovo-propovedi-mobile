import { act } from '@testing-library/react-native'
import { createListFocusModel } from 'shared/lib/list-navigation'
import { ctx } from 'shared/lib/reatom-ctx'
import { renderHookWithProviders } from 'shared/mocks'
import { inlineListFocusAtom } from '../../model/inlineListFocusAtom'
import { queuePagerPageAtom, queuePagerProgressSv } from '../../model/queuePagerState'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { showMenuAtom } from '../../model/showMenuAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { showSoundSettingsAtom } from '../../model/showSoundSettingsAtom'
import { useCollapseCascade } from './useCollapseCascade'

let mockIsDpadPlatform = true

jest.mock('shared/lib/tv/isDpadNavigationPlatform', () => ({
  isDpadNavigationPlatform: () => mockIsDpadPlatform,
}))

// Enters a mounted inline queue exactly like the native D-pad gate does.
const enterInlineList = () => {
  const model = createListFocusModel(2)
  inlineListFocusAtom(ctx, model)
  model.enter(ctx)

  return model
}

const renderCascade = () => renderHookWithProviders(() => useCollapseCascade(), { ctx })

describe('useCollapseCascade', () => {
  beforeEach(() => {
    mockIsDpadPlatform = true
    inlineListFocusAtom(ctx, null)
    showDetailsAtom(ctx, false)
    showMenuAtom(ctx, false)
    showPlaylistAtom(ctx, false)
    showSoundSettingsAtom(ctx, false)
    queuePagerPageAtom(ctx, 'queue')
    queuePagerProgressSv.value = 0
  })

  test('leaves the D-pad list focus before closing the queue and the player', async () => {
    const model = enterInlineList()
    showPlaylistAtom(ctx, true)
    const onClose = jest.fn()
    const { result } = await renderCascade()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })

    expect(ctx.get(model.enteredAtom)).toBe(false)
    expect(ctx.get(showPlaylistAtom)).toBe(true)
    expect(onClose).not.toHaveBeenCalled()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })

    expect(ctx.get(showPlaylistAtom)).toBe(false)
    expect(onClose).not.toHaveBeenCalled()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('returns from the history page to the queue before closing the queue and the player', async () => {
    showPlaylistAtom(ctx, true)
    queuePagerPageAtom(ctx, 'history')
    queuePagerProgressSv.value = 1
    const onClose = jest.fn()
    const { result } = await renderCascade()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })

    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
    expect(queuePagerProgressSv.value).toBe(0)
    expect(ctx.get(showPlaylistAtom)).toBe(true)
    expect(onClose).not.toHaveBeenCalled()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })
    expect(ctx.get(showPlaylistAtom)).toBe(false)
    expect(onClose).not.toHaveBeenCalled()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('keeps the list-focus layer inert off the D-pad platforms', async () => {
    mockIsDpadPlatform = false
    const model = enterInlineList()
    showPlaylistAtom(ctx, true)
    const onClose = jest.fn()
    const { result } = await renderCascade()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })

    expect(ctx.get(model.enteredAtom)).toBe(true)
    expect(ctx.get(showPlaylistAtom)).toBe(false)
    expect(onClose).not.toHaveBeenCalled()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('closes an open menu before leaving list focus', async () => {
    const model = enterInlineList()
    showMenuAtom(ctx, true)
    const onClose = jest.fn()
    const { result } = await renderCascade()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })

    expect(ctx.get(showMenuAtom)).toBe(false)
    expect(ctx.get(model.enteredAtom)).toBe(true)
  })

  test('closes the open queue first, keeping the player open until the next collapse', async () => {
    showPlaylistAtom(ctx, true)
    const onClose = jest.fn()
    const { result } = await renderCascade()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })

    expect(ctx.get(showPlaylistAtom)).toBe(false)
    expect(onClose).not.toHaveBeenCalled()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('pins the pager to the queue when closing the open queue', async () => {
    showPlaylistAtom(ctx, true)
    queuePagerPageAtom(ctx, 'queue')
    queuePagerProgressSv.value = 0.4
    const onClose = jest.fn()
    const { result } = await renderCascade()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })

    expect(queuePagerProgressSv.value).toBe(0)
    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
    queuePagerProgressSv.value = 0
  })

  test('closes the menu, then about, then the queue, then the player (reverse visual order)', async () => {
    showMenuAtom(ctx, true)
    showDetailsAtom(ctx, true)
    showPlaylistAtom(ctx, true)
    const onClose = jest.fn()
    const { result } = await renderCascade()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })
    expect(ctx.get(showMenuAtom)).toBe(false)
    expect(ctx.get(showDetailsAtom)).toBe(true)
    expect(ctx.get(showPlaylistAtom)).toBe(true)
    expect(onClose).not.toHaveBeenCalled()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })
    expect(ctx.get(showDetailsAtom)).toBe(false)
    expect(ctx.get(showPlaylistAtom)).toBe(true)
    expect(onClose).not.toHaveBeenCalled()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })
    expect(ctx.get(showPlaylistAtom)).toBe(false)
    expect(onClose).not.toHaveBeenCalled()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('closes the sound settings sheet before the about overlay (sheet sits above content)', async () => {
    showSoundSettingsAtom(ctx, true)
    showDetailsAtom(ctx, true)
    const onClose = jest.fn()
    const { result } = await renderCascade()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })
    expect(ctx.get(showSoundSettingsAtom)).toBe(false)
    expect(ctx.get(showDetailsAtom)).toBe(true)
    expect(onClose).not.toHaveBeenCalled()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })
    expect(ctx.get(showDetailsAtom)).toBe(false)
    expect(onClose).not.toHaveBeenCalled()
  })
})
