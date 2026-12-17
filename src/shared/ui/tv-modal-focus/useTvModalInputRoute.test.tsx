import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform, View, type ViewInstance } from 'react-native'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { PressableButton } from '../pressable-button/PressableButton'
import {
  type TvModalInputRouteDirection,
  useTvModalFocusInputState,
  useTvModalFocusRole,
} from './tvModalFocusContext'
import { TvModalFocusScope } from './TvModalFocusScope'
import { useTvModalInputRoute } from './useTvModalInputRoute'

jest.mock('../../lib/tv/requestNativeFocus', () => ({
  requestNativeFocus: jest.fn(),
}))

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const mockUseTVEventHandler = (
  jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
    default: jest.Mock<void, [(event: { eventKeyAction?: number; eventType: string }) => void]>
  }
).default

const mockedRequestNativeFocus = requestNativeFocus as jest.Mock
const INPUT_LABEL = 'modal-input'

const fireTVEvent = async (event: { eventKeyAction?: number; eventType: string }) => {
  const handlers = new Set(mockUseTVEventHandler.mock.calls.map(call => call[0]))
  await act(async () => {
    for (const handler of handlers) handler(event)
  })
}

const InputHarness = () => {
  const setInputRef = useTvModalFocusRole<ViewInstance>('input')
  const inputFocusState = useTvModalFocusInputState()

  return (
    <View
      focusable
      ref={setInputRef}
      accessibilityLabel={INPUT_LABEL}
      onBlur={() => inputFocusState?.setInputFocused(false)}
      onFocus={() => {
        if (inputFocusState === null) return
        if (inputFocusState.hasActiveInputRoute()) inputFocusState.setKeyUpIgnored(true)
        inputFocusState.setInputFocused(true)
      }}
    />
  )
}

const Origin = ({ direction, label }: { direction: TvModalInputRouteDirection; label: string }) => {
  const route = useTvModalInputRoute(direction)

  return <PressableButton onFocus={route.onFocus} accessibilityLabel={label} />
}

const renderScope = async () => {
  await renderWithProviders(
    <TvModalFocusScope>
      <Origin label='dismiss' direction='down' />
      <Origin direction='up' label='footer' />
      <InputHarness />
    </TvModalFocusScope>,
  )
}

const focusOrigin = async (label: string) => {
  const origin = screen.getByRole('button', { name: label })
  await act(async () => {
    fireEvent(origin, 'focus')
  })
  await act(async () => {
    fireEvent(origin, 'blur')
  })
}

const focusInput = async () => {
  await act(async () => {
    fireEvent(screen.getByLabelText(INPUT_LABEL), 'focus')
  })
}

describe('useTvModalInputRoute', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    mockUseTVEventHandler.mockClear()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('requests the input synchronously when Down from the dismiss control skips it', async () => {
    await renderScope()
    await focusOrigin('dismiss')
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'down' })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(INPUT_LABEL)
  })

  test('requests the input synchronously when Up from a footer control skips it', async () => {
    await renderScope()
    await focusOrigin('footer')
    // Native touch-mode focus search skips the TextInput and lands on the X.
    await focusOrigin('dismiss')
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'up' })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(INPUT_LABEL)
  })

  test('does not duplicate the request when native routing already landed on the input', async () => {
    await renderScope()
    await focusOrigin('footer')
    await focusInput()
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'up' })

    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()
  })

  test('accepts the long-press key-down encoding for Up', async () => {
    await renderScope()
    await focusOrigin('footer')
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 0, eventType: 'longUp' })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(INPUT_LABEL)
  })
})
