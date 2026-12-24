import { act } from '@testing-library/react-native'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { usePlaylistInlineScrollGuards } from './usePlaylistInlineScrollGuards'

describe('usePlaylistInlineScrollGuards', () => {
  const renderGuards = () => renderHookWithProviders(() => usePlaylistInlineScrollGuards())

  test('reports the offset as user-owned while a drag or fling is in progress', async () => {
    const { result } = await renderGuards()

    expect(result.current.isUserScrolling()).toBe(false)

    await act(async () => {
      result.current.handleDragStart()
    })
    expect(result.current.isUserScrolling()).toBe(true)

    await act(async () => {
      result.current.handleDragEnd()
    })
    expect(result.current.isUserScrolling()).toBe(false)

    await act(async () => {
      result.current.handleMomentumStart()
    })
    expect(result.current.isUserScrolling()).toBe(true)

    await act(async () => {
      result.current.handleMomentumEnd()
    })
    expect(result.current.isUserScrolling()).toBe(false)
  })

  test('keeps the drag and momentum flags independent', async () => {
    const { result } = await renderGuards()

    await act(async () => {
      result.current.handleDragStart()
      result.current.handleMomentumStart()
    })
    await act(async () => {
      result.current.handleDragEnd()
    })
    expect(result.current.isUserScrolling()).toBe(true)

    await act(async () => {
      result.current.handleMomentumEnd()
    })
    expect(result.current.isUserScrolling()).toBe(false)
  })
})
