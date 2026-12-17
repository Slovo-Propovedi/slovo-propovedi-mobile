import { act } from '@testing-library/react-native'
import { Platform, type ViewInstance } from 'react-native'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { useSearchFieldTVArrows } from './useSearchFieldTVArrows'

interface TVRemoteEventLike {
  eventKeyAction?: number
  eventType: string
}

type TVRemoteHandler = (event: TVRemoteEventLike) => void

const ACTION_UP = 1

const mockTargetNodes: {
  header: null | ViewInstance
  pageAction: null | ViewInstance
  pageList: null | ViewInstance
  pageTabs: null | ViewInstance
} = {
  header: null,
  pageAction: null,
  pageList: null,
  pageTabs: null,
}

jest.mock('shared/lib/list-navigation', () => {
  const actual = jest.requireActual('shared/lib/list-navigation')
  const pick = (slot: string) => {
    if (slot === 'pageTabs') return mockTargetNodes.pageTabs
    if (slot === 'pageAction') return mockTargetNodes.pageAction

    return mockTargetNodes.pageList
  }

  return {
    ...actual,
    useFocusTargetNode: (slot: string) => pick(slot),
    useHeaderFocusEscapeNode: () => mockTargetNodes.header,
  }
})

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const mockUseTVEventHandler = (
  jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
    default: jest.Mock<void, [TVRemoteHandler]>
  }
).default

const createFocusNode = () => {
  const requestTVFocus = jest.fn()

  return { node: { requestTVFocus } as unknown as ViewInstance, requestTVFocus }
}

const header = createFocusNode()
const pageAction = createFocusNode()
const pageList = createFocusNode()
const pageTabs = createFocusNode()
const actionButton = createFocusNode()

const fireTVEvent = async (event: TVRemoteEventLike) => {
  const handlers = new Set(mockUseTVEventHandler.mock.calls.map(call => call[0]))

  await act(async () => {
    for (const handler of handlers) handler(event)
  })
}

const selectionEvent = (start: number, end: number) =>
  ({ nativeEvent: { selection: { end, start } } }) as never

const renderArrows = async ({
  isFocused = true,
  selection,
  textLength,
}: {
  isFocused?: boolean
  selection?: { end: number; start: number }
  textLength: number
}) => {
  const onPlaceCaret = jest.fn()
  const onReportSelection = jest.fn()
  const result = await renderHookWithProviders(
    (props: {
      isFocused: boolean
      selection?: { end: number; start: number }
      textLength: number
    }) =>
      useSearchFieldTVArrows({
        isFocused: props.isFocused,
        onPlaceCaret,
        onReportSelection,
        selection: props.selection,
        textLength: props.textLength,
      }),
    { initialProps: { isFocused, selection, textLength } },
  )

  return { ...result, onPlaceCaret, onReportSelection }
}

describe('useSearchFieldTVArrows', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    jest.clearAllMocks()
    mockTargetNodes.header = header.node
    mockTargetNodes.pageAction = pageAction.node
    mockTargetNodes.pageList = pageList.node
    mockTargetNodes.pageTabs = null
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('Up at the start of the text leaves through the header target', async () => {
    await renderArrows({ selection: { end: 0, start: 0 }, textLength: 4 })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    expect(header.requestTVFocus).toHaveBeenCalledTimes(1)
    expect(pageAction.requestTVFocus).not.toHaveBeenCalled()
  })

  test('Up inside the text places the caret at the start without leaving', async () => {
    const { onPlaceCaret } = await renderArrows({
      selection: { end: 2, start: 2 },
      textLength: 4,
    })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    expect(onPlaceCaret).toHaveBeenCalledWith(0)
    expect(header.requestTVFocus).not.toHaveBeenCalled()
  })

  test('Down at the end of the text leaves through the page action target', async () => {
    await renderArrows({ selection: { end: 4, start: 4 }, textLength: 4 })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(pageAction.requestTVFocus).toHaveBeenCalledTimes(1)
  })

  test('Down at the end enters the category tabs before the results list', async () => {
    mockTargetNodes.pageAction = pageAction.node
    mockTargetNodes.pageList = pageList.node
    mockTargetNodes.pageTabs = pageTabs.node
    await renderArrows({ selection: { end: 4, start: 4 }, textLength: 4 })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(pageTabs.requestTVFocus).toHaveBeenCalledTimes(1)
    expect(pageAction.requestTVFocus).not.toHaveBeenCalled()
    expect(pageList.requestTVFocus).not.toHaveBeenCalled()
  })

  test('Down at the end falls back to the list container when no action row is mounted', async () => {
    mockTargetNodes.pageAction = null
    mockTargetNodes.pageList = pageList.node
    await renderArrows({ selection: { end: 4, start: 4 }, textLength: 4 })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(pageList.requestTVFocus).toHaveBeenCalledTimes(1)
  })

  test('Down at the end is not consumed when no page focus target is registered', async () => {
    mockTargetNodes.pageAction = null
    mockTargetNodes.pageList = null
    const { onPlaceCaret, rerender, result } = await renderArrows({
      selection: { end: 2, start: 2 },
      textLength: 4,
    })
    result.current.setRightActionRef(actionButton.node)
    await act(async () => {
      result.current.handleSelectionChange(selectionEvent(4, 4))
    })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
    expect(onPlaceCaret).not.toHaveBeenCalled()

    mockTargetNodes.pageAction = pageAction.node
    await rerender({ isFocused: true, selection: { end: 4, start: 4 }, textLength: 4 })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
    expect(pageAction.requestTVFocus).not.toHaveBeenCalled()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
    expect(pageAction.requestTVFocus).toHaveBeenCalledTimes(1)
  })

  test('Down inside the text places the caret at the end without leaving', async () => {
    const { onPlaceCaret } = await renderArrows({
      selection: { end: 2, start: 2 },
      textLength: 4,
    })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(onPlaceCaret).toHaveBeenCalledWith(4)
    expect(pageAction.requestTVFocus).not.toHaveBeenCalled()
  })

  test('a caret placed at the edge by Up leaves the field on the next Up', async () => {
    const { onPlaceCaret } = await renderArrows({
      selection: { end: 2, start: 2 },
      textLength: 4,
    })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    expect(onPlaceCaret).toHaveBeenCalledTimes(1)
    expect(header.requestTVFocus).toHaveBeenCalledTimes(1)
  })

  test('Up and Down both leave an empty field', async () => {
    await renderArrows({ selection: undefined, textLength: 0 })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(header.requestTVFocus).toHaveBeenCalledTimes(1)
    expect(pageAction.requestTVFocus).toHaveBeenCalledTimes(1)
  })

  test('Right at the end of the text moves focus to the trailing action button', async () => {
    const { result } = await renderArrows({
      selection: { end: 4, start: 4 },
      textLength: 4,
    })
    result.current.setRightActionRef(actionButton.node)

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'right' })

    expect(actionButton.requestTVFocus).toHaveBeenCalledTimes(1)
  })

  test('Right on an empty field goes straight to the trailing action button', async () => {
    const { result } = await renderArrows({ selection: undefined, textLength: 0 })
    result.current.setRightActionRef(actionButton.node)

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'right' })

    expect(actionButton.requestTVFocus).toHaveBeenCalledTimes(1)
  })

  test('Right inside the text leaves the cursor to native without moving focus', async () => {
    const { onPlaceCaret, result } = await renderArrows({
      selection: { end: 1, start: 1 },
      textLength: 4,
    })
    result.current.setRightActionRef(actionButton.node)

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'right' })

    expect(onPlaceCaret).not.toHaveBeenCalled()
    expect(actionButton.requestTVFocus).not.toHaveBeenCalled()
  })

  test('a native cursor move to the edge consumes that press and leaves on the next one', async () => {
    const { onPlaceCaret, result } = await renderArrows({
      selection: { end: 2, start: 2 },
      textLength: 4,
    })

    await act(async () => {
      result.current.handleSelectionChange(selectionEvent(0, 0))
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })
    expect(onPlaceCaret).not.toHaveBeenCalled()
    expect(header.requestTVFocus).not.toHaveBeenCalled()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })
    expect(header.requestTVFocus).toHaveBeenCalledTimes(1)
  })

  test('a native Right move onto the last position does not leave until the next Right', async () => {
    const { result } = await renderArrows({
      selection: { end: 1, start: 1 },
      textLength: 3,
    })
    result.current.setRightActionRef(actionButton.node)

    await act(async () => {
      result.current.handleSelectionChange(selectionEvent(2, 2))
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'right' })
    expect(actionButton.requestTVFocus).not.toHaveBeenCalled()

    await act(async () => {
      result.current.handleSelectionChange(selectionEvent(3, 3))
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'right' })
    expect(actionButton.requestTVFocus).not.toHaveBeenCalled()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'right' })
    expect(actionButton.requestTVFocus).toHaveBeenCalledTimes(1)
  })

  test('is inert off the Android D-pad platforms', async () => {
    restorePlatform.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'ios')
    await renderArrows({ selection: { end: 0, start: 0 }, textLength: 4 })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    expect(header.requestTVFocus).not.toHaveBeenCalled()
  })

  test('is inert while the field is unfocused', async () => {
    await renderArrows({ isFocused: false, selection: { end: 0, start: 0 }, textLength: 4 })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    expect(header.requestTVFocus).not.toHaveBeenCalled()
  })

  test('reports selection changes to the field and leaves Left to native', async () => {
    const { onPlaceCaret, onReportSelection, result } = await renderArrows({
      selection: { end: 0, start: 0 },
      textLength: 4,
    })

    await act(async () => {
      result.current.handleSelectionChange(selectionEvent(2, 2))
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'left' })

    expect(onReportSelection).toHaveBeenCalledWith({ end: 2, start: 2 })
    expect(onPlaceCaret).not.toHaveBeenCalled()
    expect(header.requestTVFocus).not.toHaveBeenCalled()
  })
})
