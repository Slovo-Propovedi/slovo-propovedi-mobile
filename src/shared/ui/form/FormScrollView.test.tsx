import { act, fireEvent, screen } from '@testing-library/react-native'
import {
  Dimensions,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
} from 'react-native'
import { renderWithProviders } from '../../mocks'
import { useFormFieldScroll } from './formFieldScrollContext'
import { FormScrollView } from './FormScrollView'
import { useFormSubmit } from './formSubmitContext'

jest.mock('../keyboard/KeyboardInsetPadding', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    KeyboardInsetPadding: ({ children }: { children?: React.ReactNode }) => (
      <>
        <MockText>KEYBOARD_PADDING</MockText>
        {children}
      </>
    ),
  }
})

jest.mock('../inset-sync/InsetSyncView', () => {
  const actual = jest.requireActual('../inset-sync/InsetSyncView')
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    ...actual,
    InsetSyncView: ({ children, edges }: { children: React.ReactNode; edges?: string[] }) => (
      <>
        <MockText>{`INSET_EDGES:${(edges ?? []).join('|')}`}</MockText>
        {children}
      </>
    ),
  }
})

let mockBottomInset = 0

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context')

  return {
    ...actual,
    useSafeAreaInsets: () => ({ bottom: mockBottomInset, left: 0, right: 0, top: 0 }),
  }
})

const SCROLL_TEST_ID = 'form-scroll-view'

const getContentContainerStyle = () =>
  StyleSheet.flatten(screen.getByTestId(SCROLL_TEST_ID).props.contentContainerStyle)

const SubmitConsumer = () => {
  const onSubmit = useFormSubmit()

  return (
    <Pressable onPress={() => onSubmit?.()} accessibilityLabel='invoke-submit'>
      <Text>{onSubmit ? 'wired' : 'inert'}</Text>
    </Pressable>
  )
}

const FocusConsumer = () => {
  const scrollFieldIntoView = useFormFieldScroll()

  return <Text>{scrollFieldIntoView ? 'wired' : 'inert'}</Text>
}

const FieldConsumer = () => {
  const scrollFieldIntoView = useFormFieldScroll()

  return <TextInput accessibilityLabel='field' onFocus={scrollFieldIntoView ?? undefined} />
}

type KeyboardShowListener = (event: { endCoordinates: { height: number; screenY: number } }) => void
type MeasureCallback = (x: number, y: number, width: number, height: number) => void

// Traces keyboardDidShow subscriptions (the height hook owns one, the pending
// field wait another) so tests can assert how many are still live.
const trackKeyboardSubscriptions = () => {
  const subscriptions: { active: boolean }[] = []
  jest.spyOn(Keyboard, 'addListener').mockImplementation(((event: string) => {
    if (event !== 'keyboardDidShow') return { remove: jest.fn() }

    const entry = { active: true }
    subscriptions.push(entry)

    return {
      remove: () => {
        entry.active = false
      },
    }
  }) as unknown as typeof Keyboard.addListener)

  return () => subscriptions.filter(({ active }) => active)
}

describe('<FormScrollView>', () => {
  test('publishes onSubmit to child fields', async () => {
    const onSubmit = jest.fn()
    const { getByLabelText, getByText } = await renderWithProviders(
      <FormScrollView onSubmit={onSubmit}>
        <SubmitConsumer />
      </FormScrollView>,
    )

    expect(getByText('wired')).toBeTruthy()
    fireEvent.press(getByLabelText('invoke-submit'))

    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  test('leaves the submit context empty without onSubmit', async () => {
    const { getByText } = await renderWithProviders(
      <FormScrollView>
        <SubmitConsumer />
      </FormScrollView>,
    )

    expect(getByText('inert')).toBeTruthy()
  })

  test('publishes the keyboard scroll handler to child fields', async () => {
    const { getByText } = await renderWithProviders(
      <FormScrollView>
        <FocusConsumer />
      </FormScrollView>,
    )

    expect(getByText('wired')).toBeTruthy()
  })

  test('adds the bottom safe-area inset to the consumer bottom padding', async () => {
    mockBottomInset = 20

    try {
      await renderWithProviders(
        <FormScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
          <SubmitConsumer />
        </FormScrollView>,
      )

      expect(getContentContainerStyle()).toMatchObject({ padding: 16, paddingBottom: 44 })
    } finally {
      mockBottomInset = 0
    }
  })

  test('reserves the bottom safe-area inset without consumer padding', async () => {
    mockBottomInset = 34

    try {
      await renderWithProviders(
        <FormScrollView>
          <SubmitConsumer />
        </FormScrollView>,
      )

      expect(getContentContainerStyle()).toMatchObject({ paddingBottom: 34 })
    } finally {
      mockBottomInset = 0
    }
  })

  test('wraps the body in the lateral-only inset wrapper', async () => {
    const { getByText } = await renderWithProviders(
      <FormScrollView>
        <SubmitConsumer />
      </FormScrollView>,
    )

    expect(getByText('INSET_EDGES:left|right')).toBeTruthy()
  })

  test('pads the Android content so the keyboard add scroll range', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android')

    try {
      const { getByText } = await renderWithProviders(
        <FormScrollView>
          <SubmitConsumer />
        </FormScrollView>,
      )

      expect(getByText('KEYBOARD_PADDING')).toBeTruthy()
    } finally {
      platform.restore()
    }
  })

  test('leaves the iOS content to the keyboard avoiding view', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'ios')

    try {
      const { queryByText } = await renderWithProviders(
        <FormScrollView>
          <SubmitConsumer />
        </FormScrollView>,
      )

      expect(queryByText('KEYBOARD_PADDING')).toBeNull()
    } finally {
      platform.restore()
    }
  })

  test('scrolls the focused field above the open keyboard', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android')
    const showListeners: KeyboardShowListener[] = []
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((
      event: string,
      listener: KeyboardShowListener,
    ) => {
      if (event === 'keyboardDidShow') showListeners.push(listener)

      return { remove: jest.fn() }
    }) as unknown as typeof Keyboard.addListener)
    Object.assign(UIManager, {
      measureInWindow: jest.fn((_handle: number, callback: MeasureCallback) => {
        callback(0, 600, 100, 40)
      }),
    })
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 800,
      scale: 1,
      width: 400,
    })
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {})

    try {
      const { getByLabelText } = await renderWithProviders(
        <FormScrollView>
          <FieldConsumer />
        </FormScrollView>,
      )

      await act(async () => {
        showListeners.forEach(listener =>
          listener({ endCoordinates: { height: 300, screenY: 500 } }),
        )
      })
      await fireEvent(getByLabelText('field'), 'focus', { target: 7 })

      expect(scrollTo).toHaveBeenCalledWith({ animated: true, y: 156 })
    } finally {
      delete (UIManager as { measureInWindow?: unknown }).measureInWindow
      jest.restoreAllMocks()
      platform.restore()
    }
  })

  test('scrolls the focused field from a Fabric focus event whose target is a host instance', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android')
    const showListeners: KeyboardShowListener[] = []
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((
      event: string,
      listener: KeyboardShowListener,
    ) => {
      if (event === 'keyboardDidShow') showListeners.push(listener)

      return { remove: jest.fn() }
    }) as unknown as typeof Keyboard.addListener)
    Object.assign(UIManager, {
      measureInWindow: jest.fn((_handle: number, callback: MeasureCallback) => {
        callback(0, 600, 100, 40)
      }),
    })
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 800,
      scale: 1,
      width: 400,
    })
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {})
    // The RN preset's scroll view mock is shared through the prototype.
    scrollTo.mockClear()

    try {
      const { getByLabelText } = await renderWithProviders(
        <FormScrollView>
          <FieldConsumer />
        </FormScrollView>,
      )

      await act(async () => {
        showListeners.forEach(listener =>
          listener({ endCoordinates: { height: 300, screenY: 500 } }),
        )
      })
      // New Architecture: `event.target` is the host instance, the native tag is
      // in `nativeEvent.target`.
      await fireEvent(getByLabelText('field'), 'focus', {
        nativeEvent: { target: 7 },
        target: {},
      })

      expect(scrollTo).toHaveBeenCalledWith({ animated: true, y: 156 })
    } finally {
      delete (UIManager as { measureInWindow?: unknown }).measureInWindow
      jest.restoreAllMocks()
      platform.restore()
    }
  })

  test('keeps the field above the keyboard top when the window includes the nav bar', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android')
    const showListeners: KeyboardShowListener[] = []
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((
      event: string,
      listener: KeyboardShowListener,
    ) => {
      if (event === 'keyboardDidShow') showListeners.push(listener)

      return { remove: jest.fn() }
    }) as unknown as typeof Keyboard.addListener)
    Object.assign(UIManager, {
      measureInWindow: jest.fn((_handle: number, callback: MeasureCallback) => {
        callback(193, 809.5, 48, 29.5)
      }),
    })
    // Device-shaped facts: the window includes the 47dp 3-button nav bar while
    // the keyboard height does not, so `windowHeight - keyboardHeight` (617.5)
    // overshoots the real keyboard top (570).
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 2.75,
      height: 872.5,
      scale: 2.75,
      width: 392.7,
    })
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {})
    scrollTo.mockClear()

    try {
      const { getByLabelText } = await renderWithProviders(
        <FormScrollView>
          <FieldConsumer />
        </FormScrollView>,
      )

      await act(async () => {
        showListeners.forEach(listener =>
          listener({ endCoordinates: { height: 255, screenY: 570 } }),
        )
      })
      await fireEvent(getByLabelText('field'), 'focus', {
        nativeEvent: { target: 2438 },
        target: {},
      })

      // Field bottom (839dp) pulled to the keyboard top (570dp) minus the 16dp
      // gap.
      expect(scrollTo).toHaveBeenCalledWith({ animated: true, y: 285 })
    } finally {
      delete (UIManager as { measureInWindow?: unknown }).measureInWindow
      jest.restoreAllMocks()
      platform.restore()
    }
  })

  test('keeps one pending keyboard wait across repeated focus', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android')
    const activeSubscriptions = trackKeyboardSubscriptions()

    try {
      const { getByLabelText } = await renderWithProviders(
        <FormScrollView>
          <FieldConsumer />
        </FormScrollView>,
      )
      const baseline = activeSubscriptions().length

      await fireEvent(getByLabelText('field'), 'focus', { target: 7 })
      await fireEvent(getByLabelText('field'), 'focus', { target: 7 })

      // Only one pending field wait may survive the second focus.
      expect(activeSubscriptions()).toHaveLength(baseline + 1)
    } finally {
      jest.restoreAllMocks()
      platform.restore()
    }
  })

  test('cancels the pending keyboard wait on unmount', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android')
    const activeSubscriptions = trackKeyboardSubscriptions()

    try {
      const { getByLabelText, unmount } = await renderWithProviders(
        <FormScrollView>
          <FieldConsumer />
        </FormScrollView>,
      )

      await fireEvent(getByLabelText('field'), 'focus', { target: 7 })
      await unmount()

      expect(activeSubscriptions()).toHaveLength(0)
    } finally {
      jest.restoreAllMocks()
      platform.restore()
    }
  })

  test('applies the queued field scroll once the padded content resizes', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android')
    const showListeners: KeyboardShowListener[] = []
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((
      event: string,
      listener: KeyboardShowListener,
    ) => {
      if (event === 'keyboardDidShow') showListeners.push(listener)

      return { remove: jest.fn() }
    }) as unknown as typeof Keyboard.addListener)
    Object.assign(UIManager, {
      measureInWindow: jest.fn((_handle: number, callback: MeasureCallback) => {
        callback(0, 600, 100, 40)
      }),
    })
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 800,
      scale: 1,
      width: 400,
    })
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {})
    // The RN preset's scroll view mock is shared through the prototype.
    scrollTo.mockClear()

    try {
      const { getByLabelText, getByTestId } = await renderWithProviders(
        <FormScrollView>
          <FieldConsumer />
        </FormScrollView>,
      )

      // Focus arrives before the keyboard, so the field scroll is queued for
      // the next content resize instead of running against the old range.
      await fireEvent(getByLabelText('field'), 'focus', { target: 7 })
      await act(async () => {
        showListeners.forEach(listener =>
          listener({ endCoordinates: { height: 300, screenY: 500 } }),
        )
      })

      expect(scrollTo).not.toHaveBeenCalled()

      await act(async () => {
        getByTestId(SCROLL_TEST_ID).props.onContentSizeChange?.(400, 1100)
      })

      // 600 + 40 is 156px below the keyboard top (800 - 300) minus the 16px gap.
      expect(scrollTo).toHaveBeenCalledWith({ animated: true, y: 156 })
    } finally {
      delete (UIManager as { measureInWindow?: unknown }).measureInWindow
      jest.restoreAllMocks()
      platform.restore()
    }
  })
})
