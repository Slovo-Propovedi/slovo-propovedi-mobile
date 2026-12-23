import { act } from '@testing-library/react-native'
import { createListFocusModel } from 'shared/lib/list-navigation'
import { ctx } from 'shared/lib/reatom-ctx'
import { renderHookWithProviders } from 'shared/mocks'
import { inlineListFocusAtom } from '../../model/inlineListFocusAtom'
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
  })

  test('leaves the D-pad list focus before closing the player', async () => {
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

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(ctx.get(showPlaylistAtom)).toBe(false)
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
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(ctx.get(showPlaylistAtom)).toBe(false)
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

  test('closes the details overlay without touching the queue, then closes the player', async () => {
    showDetailsAtom(ctx, true)
    showPlaylistAtom(ctx, true)
    const onClose = jest.fn()
    const { result } = await renderCascade()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })

    expect(ctx.get(showDetailsAtom)).toBe(false)
    expect(ctx.get(showPlaylistAtom)).toBe(true)
    expect(onClose).not.toHaveBeenCalled()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(ctx.get(showPlaylistAtom)).toBe(false)
  })

  test('clears the open queue when the collapse closes the player', async () => {
    showPlaylistAtom(ctx, true)
    const onClose = jest.fn()
    const { result } = await renderCascade()

    await act(async () => {
      result.current.handleCollapse(onClose)
    })

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(ctx.get(showPlaylistAtom)).toBe(false)
  })
})
