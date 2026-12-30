import { type MutableRefObject } from 'react'
import {
  Dimensions,
  type FocusEvent,
  Keyboard,
  Platform,
  type ScrollViewInstance,
  UIManager,
} from 'react-native'
import { type FocusScrollContainer } from './focusScrollContainer'
import { scrollFocusedFieldIntoView } from './scrollFocusedFieldIntoView'

type MeasureCallback = (x?: number, y?: number, width?: number, height?: number) => void
type ShowListener = (event: { endCoordinates: { height: number; screenY: number } }) => void

const FIELD_HANDLE = 7
const WINDOW_HEIGHT = 800

const focusEvent = (target: unknown = FIELD_HANDLE) => ({ target }) as unknown as FocusEvent

// New Architecture: the host instance is `target`, the tag is in `nativeEvent`.
const fabricFocusEvent = (nativeTarget: number) =>
  ({ nativeEvent: { target: nativeTarget }, target: {} }) as unknown as FocusEvent

interface PendingSubscription {
  active: boolean
  event: string
  listener: ShowListener
}

interface TestScroll {
  scrollResponderScrollNativeHandleToKeyboard: jest.Mock
  scrollTo: jest.Mock
}

const makeDeps = ({ keyboardTop = 0, offset = 0 }: { keyboardTop?: number; offset?: number }) => {
  const scroll: TestScroll = {
    scrollResponderScrollNativeHandleToKeyboard: jest.fn(),
    scrollTo: jest.fn(),
  }

  return {
    deps: {
      keyboardTopRef: { current: keyboardTop } as MutableRefObject<number>,
      offsetRef: { current: offset } as MutableRefObject<number>,
      pendingCancelRef: { current: null } as MutableRefObject<(() => void) | null>,
      pendingScrollRef: { current: null } as MutableRefObject<null | number>,
      scrollRef: {
        current: scroll as unknown as ScrollViewInstance,
      } as MutableRefObject<null | ScrollViewInstance>,
    },
    scroll,
  }
}

interface TestListScroll {
  getScrollResponder: () => {
    scrollResponderScrollNativeHandleToKeyboard: jest.Mock
  } | null
  scrollToOffset: jest.Mock
}

const makeListDeps = (
  scroll: TestListScroll,
  { keyboardTop = 0, offset = 0 }: { keyboardTop?: number; offset?: number } = {},
) => ({
  deps: {
    keyboardTopRef: { current: keyboardTop } as MutableRefObject<number>,
    offsetRef: { current: offset } as MutableRefObject<number>,
    pendingCancelRef: { current: null } as MutableRefObject<(() => void) | null>,
    pendingScrollRef: { current: null } as MutableRefObject<null | number>,
    scrollRef: {
      current: scroll as unknown as FocusScrollContainer,
    } as MutableRefObject<FocusScrollContainer | null>,
  },
  scroll,
})

describe('scrollFocusedFieldIntoView', () => {
  let measureInWindow: jest.Mock
  let pendingSubscriptions: PendingSubscription[]

  const activeSubscriptions = (event: string) =>
    pendingSubscriptions.filter(entry => entry.active && entry.event === event)

  beforeEach(() => {
    pendingSubscriptions = []
    measureInWindow = jest.fn((_handle: number, callback: MeasureCallback) => {
      callback(0, 600, 100, 40)
    })
    Object.assign(UIManager, { measureInWindow })
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: WINDOW_HEIGHT,
      scale: 1,
      width: 400,
    })
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((
      event: string,
      listener: ShowListener,
    ) => {
      const entry = { active: true, event, listener }
      pendingSubscriptions.push(entry)

      return {
        remove: () => {
          entry.active = false
        },
      }
    }) as unknown as typeof Keyboard.addListener)
  })

  // The measurement and the queued scroll each resolve on their own microtask.
  const flushPendingScroll = async () => {
    await Promise.resolve()
    await Promise.resolve()
  }

  afterEach(() => {
    delete (UIManager as { measureInWindow?: unknown }).measureInWindow
    jest.restoreAllMocks()
  })

  test('scrolls the field above the keyboard when it is already open', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps, scroll } = makeDeps({ keyboardTop: 500, offset: 100 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    await flushPendingScroll()

    // 600 + 40 is 156px below the keyboard top (800 - 300) minus the 16px gap.
    expect(scroll.scrollTo).toHaveBeenCalledWith({ animated: true, y: 256 })
  })

  test('scrolls a FlatList-shaped container through scrollToOffset', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const scroll: TestListScroll = { getScrollResponder: () => null, scrollToOffset: jest.fn() }
    const { deps } = makeListDeps(scroll, { keyboardTop: 500, offset: 100 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    await flushPendingScroll()

    expect(scroll.scrollToOffset).toHaveBeenCalledWith({ animated: true, offset: 256 })
  })

  test('forwards the iOS native handle scroll to the list scroll responder', () => {
    jest.replaceProperty(Platform, 'OS', 'ios')
    const responder = { scrollResponderScrollNativeHandleToKeyboard: jest.fn() }
    const scroll: TestListScroll = {
      getScrollResponder: () => responder,
      scrollToOffset: jest.fn(),
    }
    const { deps } = makeListDeps(scroll, { keyboardTop: 500 })

    scrollFocusedFieldIntoView(focusEvent(), deps)

    expect(responder.scrollResponderScrollNativeHandleToKeyboard).toHaveBeenCalledWith(
      FIELD_HANDLE,
      16,
      true,
    )
    expect(scroll.scrollToOffset).not.toHaveBeenCalled()
  })

  test('does not scroll when the field already sits above the keyboard', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    measureInWindow.mockImplementation((_handle: number, callback: MeasureCallback) => {
      callback(0, 100, 100, 40)
    })
    const { deps, scroll } = makeDeps({ keyboardTop: 500 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    await flushPendingScroll()

    expect(scroll.scrollTo).not.toHaveBeenCalled()
  })

  test('waits for the keyboard padding before scrolling the focused field', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps, scroll } = makeDeps({ keyboardTop: 0 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    expect(scroll.scrollTo).not.toHaveBeenCalled()

    activeSubscriptions('keyboardDidShow').forEach(({ listener }) =>
      listener({ endCoordinates: { height: 300, screenY: 500 } }),
    )
    await flushPendingScroll()

    // The padding is laid out only after keyboardDidShow, so scrolling now
    // would clamp to the old content range and move nothing.
    expect(scroll.scrollTo).not.toHaveBeenCalled()
    expect(deps.pendingScrollRef.current).toBe(156)
  })

  test('drops the queued scroll when the wait is cancelled', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps, scroll } = makeDeps({ keyboardTop: 0 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    activeSubscriptions('keyboardDidShow').forEach(({ listener }) =>
      listener({ endCoordinates: { height: 300, screenY: 500 } }),
    )
    await flushPendingScroll()
    expect(deps.pendingScrollRef.current).toBe(156)

    deps.pendingCancelRef.current?.()

    expect(deps.pendingScrollRef.current).toBeNull()
    expect(scroll.scrollTo).not.toHaveBeenCalled()
  })

  test('drops the queued scroll when a new focus supersedes the wait', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps } = makeDeps({ keyboardTop: 0 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    activeSubscriptions('keyboardDidShow').forEach(({ listener }) =>
      listener({ endCoordinates: { height: 300, screenY: 500 } }),
    )
    await flushPendingScroll()
    expect(deps.pendingScrollRef.current).toBe(156)

    scrollFocusedFieldIntoView(focusEvent(), deps)

    expect(deps.pendingScrollRef.current).toBeNull()
  })

  test('drops the queued scroll when the keyboard hides before the content grows', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps, scroll } = makeDeps({ keyboardTop: 0 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    activeSubscriptions('keyboardDidShow').forEach(({ listener }) =>
      listener({ endCoordinates: { height: 300, screenY: 500 } }),
    )
    await flushPendingScroll()
    expect(deps.pendingScrollRef.current).toBe(156)

    activeSubscriptions('keyboardDidHide').forEach(({ listener }) =>
      listener({ endCoordinates: { height: 0, screenY: 0 } }),
    )

    expect(deps.pendingScrollRef.current).toBeNull()
    expect(scroll.scrollTo).not.toHaveBeenCalled()
  })

  test('keeps one pending wait across repeated focus and drops it on cancel', () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps } = makeDeps({ keyboardTop: 0 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    scrollFocusedFieldIntoView(focusEvent(), deps)

    expect(activeSubscriptions('keyboardDidShow')).toHaveLength(1)

    deps.pendingCancelRef.current?.()

    expect(activeSubscriptions('keyboardDidShow')).toHaveLength(0)
  })

  test('does not scroll when the keyboard opens with zero height', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps, scroll } = makeDeps({ keyboardTop: 0 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    activeSubscriptions('keyboardDidShow').forEach(({ listener }) =>
      listener({ endCoordinates: { height: 0, screenY: 0 } }),
    )
    await flushPendingScroll()

    expect(scroll.scrollTo).not.toHaveBeenCalled()
    expect(deps.pendingScrollRef.current).toBeNull()
  })

  test('does not scroll to NaN when a dead native handle fails to measure', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    measureInWindow.mockImplementation((_handle: number, callback: MeasureCallback) => {
      callback()
    })
    const { deps, scroll } = makeDeps({ keyboardTop: 500 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    await flushPendingScroll()

    expect(scroll.scrollTo).not.toHaveBeenCalled()
  })

  test('keeps the native responder path on iOS', () => {
    jest.replaceProperty(Platform, 'OS', 'ios')
    const { deps, scroll } = makeDeps({ keyboardTop: 500 })

    scrollFocusedFieldIntoView(focusEvent(), deps)

    expect(scroll.scrollResponderScrollNativeHandleToKeyboard).toHaveBeenCalledWith(
      FIELD_HANDLE,
      16,
      true,
    )
    expect(scroll.scrollTo).not.toHaveBeenCalled()
  })

  test('resolves the native tag of a New Architecture focus event', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps, scroll } = makeDeps({ keyboardTop: 500, offset: 100 })

    scrollFocusedFieldIntoView(fabricFocusEvent(FIELD_HANDLE), deps)
    await flushPendingScroll()

    expect(measureInWindow).toHaveBeenCalledWith(FIELD_HANDLE, expect.any(Function))
    expect(scroll.scrollTo).toHaveBeenCalledWith({ animated: true, y: 256 })
  })

  test('stays inert without a numeric field handle', () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps, scroll } = makeDeps({ keyboardTop: 500 })

    scrollFocusedFieldIntoView(focusEvent(undefined), deps)

    expect(scroll.scrollTo).not.toHaveBeenCalled()
  })
})
