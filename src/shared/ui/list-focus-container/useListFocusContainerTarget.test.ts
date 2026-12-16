import { act } from '@testing-library/react-native'
import { type ViewInstance } from 'react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { useListFocusContainerTarget } from './useListFocusContainerTarget'

let mockIsDpadPlatform = true
const mockFindNodeHandle = jest.fn<null | number, [unknown]>(() => null)

jest.mock('../../lib/tv/isDpadNavigationPlatform', () => ({
  isDpadNavigationPlatform: () => mockIsDpadPlatform,
}))

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

describe('useListFocusContainerTarget', () => {
  beforeEach(() => {
    mockIsDpadPlatform = true
    mockFindNodeHandle.mockReset()
  })

  test('registers the native tag on D-pad platforms', async () => {
    mockFindNodeHandle.mockReturnValue(42)
    const { result } = await renderHookWithProviders(() => useListFocusContainerTarget())

    await act(async () => {
      result.current.setNativeRef({} as unknown as ViewInstance)
    })

    expect(result.current.focusTargetId).toBe(42)
  })

  test('never calls findNodeHandle off D-pad platforms', async () => {
    mockIsDpadPlatform = false
    const { result } = await renderHookWithProviders(() => useListFocusContainerTarget())

    await act(async () => {
      result.current.setNativeRef({} as unknown as ViewInstance)
    })

    expect(mockFindNodeHandle).not.toHaveBeenCalled()
    expect(result.current.focusTargetId).toBeUndefined()
  })
})
