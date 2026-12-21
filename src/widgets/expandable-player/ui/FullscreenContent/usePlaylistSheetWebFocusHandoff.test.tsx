import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { renderHookWithProviders } from 'shared/mocks'
import { usePlaylistSheetWebFocusHandoff } from './usePlaylistSheetWebFocusHandoff'

const mockFocusDomNode = jest.fn()
const mockFocusFirstListStopIn = jest.fn()

jest.mock('shared/lib/tab-cycle', () => ({
  focusDomNode: (node: unknown) => mockFocusDomNode(node),
  focusFirstListStopIn: (node: unknown) => mockFocusFirstListStopIn(node),
}))

jest.useFakeTimers({ doNotFake: ['setImmediate'] })

const TOGGLE_NODE = { testId: 42 }
const CONTAINER_NODE = { testId: 43 }

const advanceHandoff = async (ms = 60) => {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms)
  })
}

const renderHandoff = (initial?: {
  isOpen?: boolean
  isSettled?: boolean
  sheetContainerRef?: { current: unknown }
  toggleRef?: { current: unknown }
}) =>
  renderHookWithProviders(props => usePlaylistSheetWebFocusHandoff(props), {
    initialProps: {
      isOpen: false,
      isSettled: false,
      sheetContainerRef: { current: CONTAINER_NODE },
      toggleRef: { current: TOGGLE_NODE },
      ...initial,
    },
  })

describe('usePlaylistSheetWebFocusHandoff', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('focuses the queue list roving row once the sheet settles after opening', async () => {
    const props = {
      sheetContainerRef: { current: CONTAINER_NODE },
      toggleRef: { current: TOGGLE_NODE },
    }
    const { rerender } = await renderHandoff(props)

    await rerender({ ...props, isOpen: true, isSettled: false })
    await advanceHandoff()
    expect(mockFocusFirstListStopIn).not.toHaveBeenCalled()

    await rerender({ ...props, isOpen: true, isSettled: true })
    await advanceHandoff()

    expect(mockFocusFirstListStopIn).toHaveBeenCalledWith(CONTAINER_NODE)
    expect(mockFocusDomNode).not.toHaveBeenCalled()
  })

  test('does not steal focus when the sheet container never mounted', async () => {
    const props = {
      sheetContainerRef: { current: null },
      toggleRef: { current: TOGGLE_NODE },
    }
    const { rerender } = await renderHandoff(props)

    await rerender({ ...props, isOpen: true, isSettled: false })
    await rerender({ ...props, isOpen: true, isSettled: true })
    await advanceHandoff()

    expect(mockFocusFirstListStopIn).not.toHaveBeenCalled()
    expect(mockFocusDomNode).not.toHaveBeenCalled()
  })

  test('restores focus to the playlist toggle when the sheet closes', async () => {
    const props = {
      sheetContainerRef: { current: CONTAINER_NODE },
      toggleRef: { current: TOGGLE_NODE },
    }
    const { rerender } = await renderHandoff({ ...props, isOpen: true, isSettled: true })

    await advanceHandoff()
    expect(mockFocusDomNode).not.toHaveBeenCalled()

    await rerender({ ...props, isOpen: false, isSettled: false })
    await advanceHandoff()

    expect(mockFocusDomNode).toHaveBeenCalledWith(TOGGLE_NODE)
  })

  test('lands on the latest toggle node when the ref updates during the close delay', async () => {
    const nextToggleNode = { testId: 44 }
    const toggleRef = { current: TOGGLE_NODE as unknown }
    const props = {
      sheetContainerRef: { current: CONTAINER_NODE },
      toggleRef,
    }
    const { rerender } = await renderHandoff({ ...props, isOpen: true, isSettled: true })

    await rerender({ ...props, isOpen: false, isSettled: false })
    await act(async () => {
      toggleRef.current = nextToggleNode
    })
    await advanceHandoff()

    expect(mockFocusDomNode).toHaveBeenCalledWith(nextToggleNode)
  })

  test('stays inert off web so native and TV keep their own handoff', async () => {
    restorePlatform.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const props = {
      sheetContainerRef: { current: CONTAINER_NODE },
      toggleRef: { current: TOGGLE_NODE },
    }

    try {
      const { rerender } = await renderHandoff(props)

      await rerender({ ...props, isOpen: true, isSettled: false })
      await rerender({ ...props, isOpen: true, isSettled: true })
      await advanceHandoff()
      await rerender({ ...props, isOpen: false, isSettled: false })
      await advanceHandoff()

      expect(mockFocusFirstListStopIn).not.toHaveBeenCalled()
      expect(mockFocusDomNode).not.toHaveBeenCalled()
    } finally {
      restoreIsTV.mockRestore()
    }
  })
})
