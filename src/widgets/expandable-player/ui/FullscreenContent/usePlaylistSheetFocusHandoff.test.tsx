import { act } from '@testing-library/react-native'
import { renderHookWithProviders } from 'shared/mocks'
import { usePlaylistSheetFocusHandoff } from './usePlaylistSheetFocusHandoff'

const mockRequestNativeFocus = jest.fn()

jest.mock('shared/lib/tv', () => ({
  ...jest.requireActual('shared/lib/tv'),
  requestNativeFocus: (node: unknown) => mockRequestNativeFocus(node),
}))

const TOGGLE_NODE = { testId: 42 } as never

const waitHandoff = async () => {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 30))
  })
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

    await waitHandoff()
    expect(mockRequestNativeFocus).not.toHaveBeenCalled()

    await rerender({ isActive: true, isOpen: false, toggleNode: TOGGLE_NODE })
    await waitHandoff()

    expect(mockRequestNativeFocus).toHaveBeenCalledWith(TOGGLE_NODE)
  })

  test('does not steal focus off TV or when the sheet never opened', async () => {
    const { rerender } = await renderHookWithProviders(
      props => usePlaylistSheetFocusHandoff(props),
      { initialProps: { isActive: false, isOpen: true, toggleNode: TOGGLE_NODE } },
    )

    await rerender({ isActive: false, isOpen: false, toggleNode: TOGGLE_NODE })
    await waitHandoff()
    expect(mockRequestNativeFocus).not.toHaveBeenCalled()

    await rerender({ isActive: true, isOpen: false, toggleNode: TOGGLE_NODE })
    await waitHandoff()
    expect(mockRequestNativeFocus).not.toHaveBeenCalled()
  })
})
