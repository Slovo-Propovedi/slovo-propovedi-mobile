import { act } from '@testing-library/react-native'
import { useEffect } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { useFocusTargetRegistration } from './focusTargets'
import { useSheetChromeDownFocus } from './useSheetChromeDownFocus'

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

const container = createNode(77)
const decoy = createNode(88)

const fireTVEvent = async (event: TVRemoteEventLike) => {
  const handlers = new Set(mockUseTVEventHandler.mock.calls.map(call => call[0]))
  if (handlers.size === 0) throw new Error('useTVEventHandler was not called')

  await act(async () => {
    for (const handler of handlers) handler(event)
  })
}

const renderRoute = () =>
  renderHookWithProviders(() => {
    const registerSheetList = useFocusTargetRegistration('sheetList')
    const registerDecoy = useFocusTargetRegistration('pageList')

    useEffect(() => {
      registerSheetList(container.node)
      registerDecoy(decoy.node)

      return () => {
        registerSheetList(null)
        registerDecoy(null)
      }
    }, [registerDecoy, registerSheetList])

    return useSheetChromeDownFocus()
  })

describe('useSheetChromeDownFocus', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    container.requestTVFocus.mockClear()
    decoy.requestTVFocus.mockClear()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('requests native focus on the registered sheetList container, never a sibling node', async () => {
    const { result } = await renderRoute()

    await act(async () => {
      result.current.focusHandlersFor('menu').onFocus()
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(container.requestTVFocus).toHaveBeenCalledTimes(1)
    expect(decoy.requestTVFocus).not.toHaveBeenCalled()
  })

  test('also accepts the key-down and long-press encodings', async () => {
    const { result } = await renderRoute()

    await act(async () => {
      result.current.focusHandlersFor('menu').onFocus()
    })
    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'down' })
    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'longDown' })

    expect(container.requestTVFocus).toHaveBeenCalledTimes(2)
  })

  test('fires once per key gesture when both key-down and key-up arrive', async () => {
    const { result } = await renderRoute()

    await act(async () => {
      result.current.focusHandlersFor('menu').onFocus()
    })
    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'down' })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'longDown' })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'longDown' })

    expect(container.requestTVFocus).toHaveBeenCalledTimes(2)
  })

  test('does nothing while no chrome control is focused', async () => {
    await renderRoute()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(container.requestTVFocus).not.toHaveBeenCalled()
  })

  test('stops routing once the control loses focus', async () => {
    const { result } = await renderRoute()

    await act(async () => {
      result.current.focusHandlersFor('menu').onFocus()
    })
    await act(async () => {
      result.current.focusHandlersFor('menu').onBlur()
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(container.requestTVFocus).not.toHaveBeenCalled()
  })

  test('ignores keys other than Down', async () => {
    const { result } = await renderRoute()

    await act(async () => {
      result.current.focusHandlersFor('menu').onFocus()
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'select' })

    expect(container.requestTVFocus).not.toHaveBeenCalled()
  })

  test('stays inert off the D-pad platforms', async () => {
    restorePlatform.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const { result } = await renderRoute()

    await act(async () => {
      result.current.focusHandlersFor('menu').onFocus()
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(container.requestTVFocus).not.toHaveBeenCalled()
  })
})
