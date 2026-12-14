import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { createListFocusModel } from '../list-navigation/createListFocusModel'
import { useListScrollEnabled } from './useListScrollEnabled'

let mockIsTvPlatform = false

jest.mock('../tv/isTVPlatform', () => ({
  isTVPlatform: () => mockIsTvPlatform,
}))

afterEach(() => {
  mockIsTvPlatform = false
})

describe('useListScrollEnabled', () => {
  test('disables list scrolling on TV until the container enters', async () => {
    mockIsTvPlatform = true
    const ctx = createCtx()
    const model = createListFocusModel(4)
    const { result } = await renderHookWithProviders(() => useListScrollEnabled(model), { ctx })

    // The native ScrollView is focusable by default on TV and would steal
    // focus, scroll with arrows and swallow OK while the list is closed.
    expect(result.current).toBe(false)

    await act(async () => {
      model.enter(ctx)
    })

    expect(result.current).toBe(true)
  })

  test('keeps a non-TV list scrollable while unentered', async () => {
    const ctx = createCtx()
    const model = createListFocusModel(4)
    const { result } = await renderHookWithProviders(() => useListScrollEnabled(model), { ctx })

    expect(result.current).toBe(true)
  })
})
