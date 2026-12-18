import { act } from '@testing-library/react-native'
import { BackHandler, Platform } from 'react-native'
import { ctx as appCtx } from 'shared/lib/reatom-ctx'
import { isDpadNavigationPlatform } from 'shared/lib/tv'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { useListenSectionsDpadGate } from './useListenSectionsDpadGate'

const mockMiniPillNode = { requestTVFocus: jest.fn() }

interface TVRemoteEventLike {
  eventKeyAction?: number
  eventType: string
}

type TVRemoteHandler = (event: TVRemoteEventLike) => void

const mockFindNodeHandle = jest.fn<null | number, [unknown]>(node => {
  if (typeof node !== 'object' || node === null) return null
  const id = Reflect.get(node, 'id')

  return typeof id === 'number' ? id : null
})

jest.mock('expo-router', () => ({ useIsFocused: () => true }))

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

jest.mock('shared/lib/list-navigation', () => ({
  ...jest.requireActual('shared/lib/list-navigation'),
  useFocusTarget: (slot: string) => (slot === 'miniPill' ? 777 : undefined),
  useFocusTargetNode: (slot: string) => (slot === 'miniPill' ? mockMiniPillNode : null),
}))

const mockUseTVEventHandler = (
  jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
    default: jest.Mock<void, [TVRemoteHandler]>
  }
).default

const ACTION_UP = 1

const fireTVEvent = async (event: TVRemoteEventLike) => {
  const handlers = new Set(mockUseTVEventHandler.mock.calls.map(call => call[0]))
  if (handlers.size === 0) throw new Error('useTVEventHandler was not called')
  await act(async () => {
    for (const handler of handlers) handler(event)
  })
}

const renderGate = () =>
  renderHookWithProviders(
    () => {
      const gate = useListenSectionsDpadGate()

      return { gate }
    },
    { ctx: appCtx },
  )

const makeSliderNode = (id: number) => ({ id, requestTVFocus: jest.fn() })

describe('useListenSectionsDpadGate', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty> | undefined
  let addEventListener: jest.SpyInstance
  let removeListener: jest.Mock

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    removeListener = jest.fn()
    addEventListener = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockReturnValue({ remove: removeListener })
    mockMiniPillNode.requestTVFocus.mockClear()
    mockUseTVEventHandler.mockClear()
    mockFindNodeHandle.mockClear()
  })

  afterEach(() => {
    jest.restoreAllMocks()
    restorePlatform?.restore()
  })

  test('gates inner focus behind the closed container and joins the vertical chain', async () => {
    const { result } = await renderGate()
    const { gate } = result.current
    const keyTarget = gate.bindings.keyTarget

    expect(isDpadNavigationPlatform()).toBe(true)
    expect(keyTarget?.focusable).toBe(true)
    expect(keyTarget?.hasTVPreferredFocus).toBe(true)
    expect(keyTarget?.showFocusRing).toBe(false)
    expect(keyTarget?.nextFocusDown).toBe(777)
    expect(keyTarget?.onPressIn).toBeDefined()
  })

  test('OK enters and lands one deterministic header: the first slider header', async () => {
    const { ctx, result } = await renderGate()
    const { gate } = result.current
    const keyTarget = gate.bindings.keyTarget
    const secondHeader = makeSliderNode(22)
    const firstHeader = makeSliderNode(11)
    const thirdHeader = makeSliderNode(33)

    // Registration order must not matter: the chain sorts by explicit slider index.
    await act(async () => {
      gate.chain.getHeaderRef(2)(secondHeader as never)
      gate.chain.getHeaderRef(0)(firstHeader as never)
      gate.chain.getHeaderRef(1)(thirdHeader as never)
    })
    await act(async () => {
      keyTarget?.onPressIn()
      keyTarget?.onPressOut()
    })
    expect(ctx.get(gate.model.enteredAtom)).toBe(true)
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 20))
    })

    expect(firstHeader.requestTVFocus).toHaveBeenCalledTimes(1)
    expect(secondHeader.requestTVFocus).not.toHaveBeenCalled()
    expect(thirdHeader.requestTVFocus).not.toHaveBeenCalled()

    const onBack = addEventListener.mock.calls[0][1] as () => boolean
    await act(async () => {
      expect(onBack()).toBe(true)
    })
    expect(ctx.get(gate.model.enteredAtom)).toBe(false)
  })

  test('Down on the closed container focuses the mini pill instead of scrolling', async () => {
    const { result } = await renderGate()
    const { gate } = result.current
    const keyTarget = gate.bindings.keyTarget

    await act(async () => {
      keyTarget?.onFocus()
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(mockMiniPillNode.requestTVFocus).toHaveBeenCalledTimes(1)
  })

  test('does not gate on web', async () => {
    restorePlatform?.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const { result } = await renderGate()

    expect(result.current.gate.bindings.keyTarget).toBeUndefined()
  })
})
