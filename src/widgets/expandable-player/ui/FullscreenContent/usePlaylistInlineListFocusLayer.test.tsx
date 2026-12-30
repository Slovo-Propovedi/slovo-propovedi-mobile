import { act } from '@testing-library/react-native'
import { createListFocusModel } from 'shared/lib/list-navigation'
import { ctx } from 'shared/lib/reatom-ctx'
import { renderHookWithProviders } from 'shared/mocks'
import { inlineListFocusAtom } from '../../model/inlineListFocusAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { usePlaylistInlineListFocusLayer } from './usePlaylistInlineListFocusLayer'

const renderLayer = (model: ReturnType<typeof createListFocusModel>) =>
  renderHookWithProviders(() => usePlaylistInlineListFocusLayer(model), { ctx })

describe('usePlaylistInlineListFocusLayer', () => {
  beforeEach(() => {
    inlineListFocusAtom(ctx, null)
    showPlaylistAtom(ctx, true)
  })

  test('publishes the mounted model and clears it on unmount', async () => {
    const model = createListFocusModel(2)
    const { unmount } = await renderLayer(model)

    expect(ctx.get(inlineListFocusAtom)).toBe(model)

    await unmount()

    expect(ctx.get(inlineListFocusAtom)).toBeNull()
  })

  test('leaves list focus when the playlist view closes', async () => {
    const model = createListFocusModel(2)
    await renderLayer(model)
    model.enter(ctx)
    expect(ctx.get(model.enteredAtom)).toBe(true)

    await act(async () => {
      showPlaylistAtom(ctx, false)
    })

    expect(ctx.get(model.enteredAtom)).toBe(false)
    // Closing the queue must not ask the unmounting container to take focus
    // back: its owner hands focus to the playlist toggle instead.
    expect(ctx.get(model.containerFocusRequestAtom)).toBe(false)
  })

  test('keeps the list focus while the playlist view stays open', async () => {
    const model = createListFocusModel(2)
    await renderLayer(model)
    model.enter(ctx)

    await act(async () => {
      showPlaylistAtom(ctx, true)
    })

    expect(ctx.get(model.enteredAtom)).toBe(true)
  })

  test('reopening the still-mounted wide panel starts from a clean focus memory', async () => {
    const model = createListFocusModel(2)
    await renderLayer(model)
    model.enter(ctx, 1)
    expect(ctx.get(model.lastFocusedAtom)).toBe(1)

    await act(async () => {
      showPlaylistAtom(ctx, false)
    })
    expect(ctx.get(model.lastFocusedAtom)).toBeNull()

    await act(async () => {
      showPlaylistAtom(ctx, true)
      model.enter(ctx)
    })

    expect(ctx.get(model.focusedIndexAtom)).toBe(0)
  })
})
