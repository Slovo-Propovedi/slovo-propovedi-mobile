import { act, renderHook } from '@testing-library/react-native'
import { type RefObject } from 'react'
import {
  Dimensions,
  type FocusEvent,
  Keyboard,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  UIManager,
} from 'react-native'
import { type FocusScrollContainer } from './focusScrollContainer'
import { useKeyboardFieldScroll } from './useKeyboardFieldScroll'

type KeyboardListener = (event: { endCoordinates: { height: number; screenY: number } }) => void
type MeasureCallback = (x?: number, y?: number, width?: number, height?: number) => void

const FIELD_HANDLE = 11
const WINDOW_HEIGHT = 800

interface PendingSubscription {
  active: boolean
  event: string
  listener: KeyboardListener
}

interface TestListContainer extends FocusScrollContainer {
  getScrollResponder: () => null
  scrollToOffset: jest.Mock
}

const focusEvent = (target: unknown = FIELD_HANDLE) => ({ target }) as unknown as FocusEvent

const scrollEventAt = (y: number) =>
  ({ nativeEvent: { contentOffset: { y } } }) as unknown as NativeSyntheticEvent<NativeScrollEvent>

describe('useKeyboardFieldScroll', () => {
  let pendingSubscriptions: PendingSubscription[]
  let measureInWindow: jest.Mock

  const activeSubscriptions = (event: string) =>
    pendingSubscriptions.filter(entry => entry.active && entry.event === event)

  const flushPendingScroll = async () => {
    await Promise.resolve()
    await Promise.resolve()
  }

  const renderAFieldScroll = async () => {
    const list: TestListContainer = {
      getScrollResponder: () => null,
      scrollToOffset: jest.fn(),
    }
    const scrollRef: RefObject<null | TestListContainer> = { current: list }
    const { result } = await renderHook(() => useKeyboardFieldScroll(scrollRef))

    return { list, result }
  }

  const openKeyboard = async (screenY = 500) => {
    await act(async () => {
      activeSubscriptions('keyboardDidShow').forEach(({ listener }) =>
        listener({ endCoordinates: { height: WINDOW_HEIGHT - screenY, screenY } }),
      )
    })
    await flushPendingScroll()
  }

  beforeEach(() => {
    pendingSubscriptions = []
    measureInWindow = jest.fn((_handle: number, callback: MeasureCallback) => {
      callback(0, 600, 100, 40)
    })
    jest.replaceProperty(Platform, 'OS', 'android')
    Object.assign(UIManager, { measureInWindow })
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: WINDOW_HEIGHT,
      scale: 1,
      width: 400,
    })
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((
      event: string,
      listener: KeyboardListener,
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

  afterEach(() => {
    delete (UIManager as { measureInWindow?: unknown }).measureInWindow
    jest.restoreAllMocks()
  })

  test('scrolls the focused field above the keyboard once the content grows', async () => {
    const { list, result } = await renderAFieldScroll()

    await act(async () => {
      result.current.scrollFieldIntoView(focusEvent())
    })
    await openKeyboard()

    // The padded content has not been laid out yet: scrolled range is still short.
    expect(list.scrollToOffset).not.toHaveBeenCalled()

    await act(async () => {
      result.current.listProps.onContentSizeChange(0, 1200)
    })

    // Field bottom (640) sits 156px below the keyboard top (500) minus 16px gap.
    expect(list.scrollToOffset).toHaveBeenCalledWith({ animated: true, offset: 156 })
  })

  test('adds the tracked scroll offset to the scroll target', async () => {
    const { list, result } = await renderAFieldScroll()

    await act(async () => {
      result.current.listProps.onScroll(scrollEventAt(100))
      result.current.scrollFieldIntoView(focusEvent())
    })
    await openKeyboard()
    await act(async () => {
      result.current.listProps.onContentSizeChange(0, 1200)
    })

    expect(list.scrollToOffset).toHaveBeenCalledWith({ animated: true, offset: 256 })
  })
})
