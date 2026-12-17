import { act } from '@testing-library/react-native'
import { Platform, type ViewInstance } from 'react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { createListFocusModel } from './createListFocusModel'
import { useFocusTargetRegistration } from './focusTargets'
import { useSheetContainerUpFocus } from './useSheetContainerUpFocus'

interface TVRemoteEventLike {
  eventKeyAction?: number
  eventType: string
}

type TVRemoteHandler = (event: TVRemoteEventLike) => void

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => (node as { id?: number } | null)?.id ?? null,
}))

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const mockUseTVEventHandler = (
  jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
    default: jest.Mock<void, [TVRemoteHandler]>
  }
).default

const ACTION_DOWN = 0
const ACTION_UP = 1

const createNode = (id: number) => {
  const requestTVFocus = jest.fn()

  return { node: { id, requestTVFocus } as unknown as ViewInstance, requestTVFocus }
}

const menuNode = createNode(88)

const fireTVEvent = async (event: TVRemoteEventLike) => {
  const handlers = new Set(mockUseTVEventHandler.mock.calls.map(call => call[0]))
  if (handlers.size === 0) throw new Error('useTVEventHandler was not called')

  await act(async () => {
    for (const handler of handlers) handler(event)
  })
}

const renderRoute = async () => {
  const model = createListFocusModel(2)
  const rendered = await renderHookWithProviders(() => {
    const registerMenu = useFocusTargetRegistration('sheetMenu')
    useSheetContainerUpFocus(model)

    return registerMenu
  })

  return { ...rendered, model }
}

describe('useSheetContainerUpFocus', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    menuNode.requestTVFocus.mockClear()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('leaves the native Up route alone when chrome was already registered', async () => {
    const { ctx, model, result } = await renderRoute()

    await act(async () => {
      result.current(menuNode.node)
      model.setContainerFocused(ctx, true)
    })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    expect(menuNode.requestTVFocus).not.toHaveBeenCalled()
  })

  test('corrects Up when the chrome slot registers after the container took focus', async () => {
    const { ctx, model, result } = await renderRoute()

    await act(async () => {
      model.setContainerFocused(ctx, true)
    })
    await act(async () => {
      result.current(menuNode.node)
    })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })
    await act(async () => {
      model.setContainerFocused(ctx, false)
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    expect(menuNode.requestTVFocus).toHaveBeenCalledTimes(1)
  })

  test('accepts the long-press key-down encoding while the fallback is armed', async () => {
    const { ctx, model, result } = await renderRoute()

    await act(async () => {
      model.setContainerFocused(ctx, true)
    })
    await act(async () => {
      result.current(menuNode.node)
    })

    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'longUp' })

    expect(menuNode.requestTVFocus).toHaveBeenCalledTimes(1)
  })
})
