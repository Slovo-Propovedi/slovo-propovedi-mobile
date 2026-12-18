import { act } from '@testing-library/react-native'
import { useEffect, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { requestNativeFocus } from 'shared/lib/tv'
import { renderHookWithProviders } from 'shared/mocks'
import { usePlaylistSheetFocusHandoff } from './usePlaylistSheetFocusHandoff'

const mockRequestNativeFocus = jest.fn()

jest.mock('shared/lib/tv', () => ({
  ...jest.requireActual('shared/lib/tv'),
  requestNativeFocus: (node: unknown) => mockRequestNativeFocus(node),
}))

jest.useFakeTimers({ doNotFake: ['setImmediate'] })

const TOGGLE_NODE = { testId: 42 } as never
const CONTAINER_NODE = { testId: 43 } as never

const advanceHandoff = async (ms = 60) => {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms)
  })
}

// Mirrors the list container's own 16 ms restore triggered by the same close;
// the handoff must stay the final focus target regardless of effect order.
const useSheetWithContainerRestore = ({
  isActive,
  isOpen,
  toggleNode,
}: {
  isActive: boolean
  isOpen: boolean
  toggleNode: null | ViewInstance
}) => {
  usePlaylistSheetFocusHandoff({ isActive, isOpen, toggleNode })
  const wasOpenRef = useRef(isOpen)
  useEffect(() => {
    const wasOpen = wasOpenRef.current
    wasOpenRef.current = isOpen
    if (!isActive || !wasOpen || isOpen) return

    const timer = setTimeout(() => requestNativeFocus(CONTAINER_NODE), 16)
    return () => clearTimeout(timer)
  }, [isActive, isOpen])
}

describe('usePlaylistSheetFocusHandoff', () => {
  beforeEach(() => {
    mockRequestNativeFocus.mockClear()
  })

  test('restores focus to the playlist toggle when the sheet closes', async () => {
    const { rerender } = await renderHookWithProviders(
      props => usePlaylistSheetFocusHandoff(props),
      { initialProps: { isActive: true, isOpen: true, toggleNode: TOGGLE_NODE } },
    )

    await advanceHandoff()
    expect(mockRequestNativeFocus).not.toHaveBeenCalled()

    await rerender({ isActive: true, isOpen: false, toggleNode: TOGGLE_NODE })
    await advanceHandoff()

    expect(mockRequestNativeFocus).toHaveBeenCalledWith(TOGGLE_NODE)
  })

  test('does not steal focus off TV or when the sheet never opened', async () => {
    const { rerender } = await renderHookWithProviders(
      props => usePlaylistSheetFocusHandoff(props),
      { initialProps: { isActive: false, isOpen: true, toggleNode: TOGGLE_NODE } },
    )

    await rerender({ isActive: false, isOpen: false, toggleNode: TOGGLE_NODE })
    await advanceHandoff()
    expect(mockRequestNativeFocus).not.toHaveBeenCalled()

    await rerender({ isActive: true, isOpen: false, toggleNode: TOGGLE_NODE })
    await advanceHandoff()
    expect(mockRequestNativeFocus).not.toHaveBeenCalled()
  })

  test('lands on the latest toggle node when the ref updates during the close delay', async () => {
    const NEXT_TOGGLE_NODE = { testId: 44 } as never
    const { rerender } = await renderHookWithProviders(
      props => usePlaylistSheetFocusHandoff(props),
      { initialProps: { isActive: true, isOpen: true, toggleNode: TOGGLE_NODE } },
    )

    await act(async () => {
      await rerender({ isActive: true, isOpen: false, toggleNode: TOGGLE_NODE })
    })
    await act(async () => {
      await rerender({ isActive: true, isOpen: false, toggleNode: NEXT_TOGGLE_NODE })
    })
    await advanceHandoff()

    expect(mockRequestNativeFocus).toHaveBeenCalledWith(NEXT_TOGGLE_NODE)
    expect(mockRequestNativeFocus.mock.calls.at(-1)).toEqual([NEXT_TOGGLE_NODE])
  })

  test('stays the final focus target over the container restore on close', async () => {
    const { rerender } = await renderHookWithProviders(useSheetWithContainerRestore, {
      initialProps: { isActive: true, isOpen: true, toggleNode: TOGGLE_NODE },
    })

    await rerender({ isActive: true, isOpen: false, toggleNode: TOGGLE_NODE })
    await advanceHandoff()

    expect(mockRequestNativeFocus.mock.calls.at(-1)).toEqual([TOGGLE_NODE])
  })

  test('hands off one tick past the 16 ms restore window, not a copied 32 ms', async () => {
    const timeoutSpy = jest.spyOn(globalThis, 'setTimeout')
    const { rerender } = await renderHookWithProviders(useSheetWithContainerRestore, {
      initialProps: { isActive: true, isOpen: true, toggleNode: TOGGLE_NODE },
    })
    timeoutSpy.mockClear()

    await rerender({ isActive: true, isOpen: false, toggleNode: TOGGLE_NODE })
    await advanceHandoff(16)
    expect(mockRequestNativeFocus.mock.calls.at(-1)).toEqual([CONTAINER_NODE])
    const callsAfterRestore = mockRequestNativeFocus.mock.calls.length

    await advanceHandoff(1)
    expect(mockRequestNativeFocus.mock.calls.at(-1)).toEqual([TOGGLE_NODE])
    const callsAfterHandoff = mockRequestNativeFocus.mock.calls.length
    expect(callsAfterHandoff).toBe(callsAfterRestore + 1)

    await advanceHandoff(15)
    expect(mockRequestNativeFocus.mock.calls).toHaveLength(callsAfterHandoff)

    const delays = timeoutSpy.mock.calls.map(call => call[1])
    expect(delays).toContain(16)
    expect(delays).toContain(17)
    expect(delays).not.toContain(32)
    timeoutSpy.mockRestore()
  })
})
