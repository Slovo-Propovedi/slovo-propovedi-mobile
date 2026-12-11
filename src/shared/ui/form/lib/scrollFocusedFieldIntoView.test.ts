import { type MutableRefObject } from 'react'
import {
  Dimensions,
  type FocusEvent,
  Keyboard,
  Platform,
  type ScrollViewInstance,
  UIManager,
} from 'react-native'
import { scrollFocusedFieldIntoView } from './scrollFocusedFieldIntoView'

type MeasureCallback = (x?: number, y?: number, width?: number, height?: number) => void
type ShowListener = (event: { endCoordinates: { height: number } }) => void

const FIELD_HANDLE = 7
const WINDOW_HEIGHT = 800

const focusEvent = (target: unknown = FIELD_HANDLE) => ({ target }) as unknown as FocusEvent

interface PendingSubscription {
  active: boolean
  listener: ShowListener
}

interface TestScroll {
  scrollResponderScrollNativeHandleToKeyboard: jest.Mock
  scrollTo: jest.Mock
}

const makeDeps = ({
  keyboardHeight = 0,
  offset = 0,
}: {
  keyboardHeight?: number
  offset?: number
}) => {
  const scroll: TestScroll = {
    scrollResponderScrollNativeHandleToKeyboard: jest.fn(),
    scrollTo: jest.fn(),
  }

  return {
    deps: {
      keyboardHeightRef: { current: keyboardHeight } as MutableRefObject<number>,
      offsetRef: { current: offset } as MutableRefObject<number>,
      pendingCancelRef: { current: null } as MutableRefObject<(() => void) | null>,
      scrollRef: {
        current: scroll as unknown as ScrollViewInstance,
      } as MutableRefObject<null | ScrollViewInstance>,
    },
    scroll,
  }
}

describe('scrollFocusedFieldIntoView', () => {
  let measureInWindow: jest.Mock
  let pendingSubscriptions: PendingSubscription[]

  const activeSubscriptions = () => pendingSubscriptions.filter(({ active }) => active)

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
      if (event !== 'keyboardDidShow') return { remove: jest.fn() }

      const entry = { active: true, listener }
      pendingSubscriptions.push(entry)

      return {
        remove: () => {
          entry.active = false
        },
      }
    }) as unknown as typeof Keyboard.addListener)
  })

  afterEach(() => {
    delete (UIManager as { measureInWindow?: unknown }).measureInWindow
    jest.restoreAllMocks()
  })

  test('scrolls the field above the keyboard when it is already open', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps, scroll } = makeDeps({ keyboardHeight: 300, offset: 100 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    await Promise.resolve()

    // 600 + 40 is 156px below the keyboard top (800 - 300) minus the 16px gap.
    expect(scroll.scrollTo).toHaveBeenCalledWith({ animated: true, y: 256 })
  })

  test('does not scroll when the field already sits above the keyboard', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    measureInWindow.mockImplementation((_handle: number, callback: MeasureCallback) => {
      callback(0, 100, 100, 40)
    })
    const { deps, scroll } = makeDeps({ keyboardHeight: 300 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    await Promise.resolve()

    expect(scroll.scrollTo).not.toHaveBeenCalled()
  })

  test('waits for the keyboard to open when focus comes first', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps, scroll } = makeDeps({ keyboardHeight: 0 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    expect(scroll.scrollTo).not.toHaveBeenCalled()

    activeSubscriptions().forEach(({ listener }) => listener({ endCoordinates: { height: 300 } }))
    await Promise.resolve()

    expect(scroll.scrollTo).toHaveBeenCalledWith({ animated: true, y: 156 })
  })

  test('keeps one pending wait across repeated focus and drops it on cancel', () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps } = makeDeps({ keyboardHeight: 0 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    scrollFocusedFieldIntoView(focusEvent(), deps)

    expect(activeSubscriptions()).toHaveLength(1)

    deps.pendingCancelRef.current?.()

    expect(activeSubscriptions()).toHaveLength(0)
  })

  test('does not scroll when the keyboard opens with zero height', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps, scroll } = makeDeps({ keyboardHeight: 0 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    activeSubscriptions().forEach(({ listener }) => listener({ endCoordinates: { height: 0 } }))
    await Promise.resolve()

    expect(scroll.scrollTo).not.toHaveBeenCalled()
  })

  test('does not scroll to NaN when a dead native handle fails to measure', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    measureInWindow.mockImplementation((_handle: number, callback: MeasureCallback) => {
      callback()
    })
    const { deps, scroll } = makeDeps({ keyboardHeight: 300 })

    scrollFocusedFieldIntoView(focusEvent(), deps)
    await Promise.resolve()

    expect(scroll.scrollTo).not.toHaveBeenCalled()
  })

  test('keeps the native responder path on iOS', () => {
    jest.replaceProperty(Platform, 'OS', 'ios')
    const { deps, scroll } = makeDeps({ keyboardHeight: 300 })

    scrollFocusedFieldIntoView(focusEvent(), deps)

    expect(scroll.scrollResponderScrollNativeHandleToKeyboard).toHaveBeenCalledWith(
      FIELD_HANDLE,
      16,
      true,
    )
    expect(scroll.scrollTo).not.toHaveBeenCalled()
  })

  test('stays inert without a numeric field handle', () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { deps, scroll } = makeDeps({ keyboardHeight: 300 })

    scrollFocusedFieldIntoView(focusEvent(undefined), deps)

    expect(scroll.scrollTo).not.toHaveBeenCalled()
  })
})
