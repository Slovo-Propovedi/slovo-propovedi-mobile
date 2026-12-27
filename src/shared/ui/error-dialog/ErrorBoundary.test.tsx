import { act, fireEvent, screen } from '@testing-library/react-native'
import { Text as MockText, Text } from 'react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { ErrorBoundary } from './ErrorBoundary'

jest.mock('expo-clipboard', () => ({
  setStringAsync: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: (props: { name: string }) => <MockText>{props.name}</MockText>,
}))

const THROW_ERROR_MESSAGE = 'Test child error'
const ERROR_TITLE = 'Ошибка'
const CLOSE_BUTTON_LABEL = 'Закрыть'
const SAFE_CONTENT = 'Safe content'
const ThrowOnRender = () => {
  throw new Error(THROW_ERROR_MESSAGE)
}

const LONG_MESSAGE = 'Playlist crashed'
const APP_FRAME_LOAD = '    at loadPlaylist (src/pages/playlist/ui/PlaylistScreen.tsx:42:7)'
const APP_FRAME_RENDER = '    at PlaylistScreen (src/pages/playlist/ui/PlaylistScreen.tsx:10:3)'
const APP_FRAME_THIRD = '    at appStep3 (src/entities/playlist/model.ts:30:5)'
const APP_FRAME_FOURTH = '    at appStep4 (src/entities/playlist/model.ts:40:5)'
const APP_FRAME_FIFTH = '    at appStep5 (src/entities/playlist/model.ts:50:5)'
const APP_FRAME_SIXTH = '    at sixthAppFrame (src/entities/playlist/model.ts:60:5)'
const NATIVE_FRAME =
  '    at setNativeProps (node_modules/react-native/Libraries/Renderer/ReactFabric-dev.js:999:1)'
const REANIMATED_FRAME =
  '    at _updatePropsJS (node_modules/react-native-reanimated/src/UpdateProps.ts:10:2)'
const LONG_STACK = [
  `TypeError: ${LONG_MESSAGE}`,
  APP_FRAME_LOAD,
  NATIVE_FRAME,
  APP_FRAME_RENDER,
  REANIMATED_FRAME,
  APP_FRAME_THIRD,
  APP_FRAME_FOURTH,
  APP_FRAME_FIFTH,
  APP_FRAME_SIXTH,
  NATIVE_FRAME,
].join('\n')
const ThrowWithLongStack = () => {
  const error = new Error(LONG_MESSAGE)
  error.stack = LONG_STACK
  throw error
}

const SafeChild = () => <Text>{SAFE_CONTENT}</Text>

describe('<ErrorBoundary>', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('renders children when no error occurs', async () => {
    await renderWithProviders(
      <ErrorBoundary>
        <SafeChild />
      </ErrorBoundary>,
    )

    expect(screen.getByText(SAFE_CONTENT)).toBeTruthy()
    expect(screen.queryByText(ERROR_TITLE)).toBeNull()
  })

  test('renders ErrorDialog when a child throws', async () => {
    await renderWithProviders(
      <ErrorBoundary>
        <ThrowOnRender />
      </ErrorBoundary>,
    )

    expect(screen.getByText(ERROR_TITLE)).toBeTruthy()
  })

  test('ErrorDialog shows the error message', async () => {
    await renderWithProviders(
      <ErrorBoundary>
        <ThrowOnRender />
      </ErrorBoundary>,
    )

    expect(screen.getByText(THROW_ERROR_MESSAGE)).toBeTruthy()
  })

  test('after dismissing ErrorDialog, safe children render again', async () => {
    const { rerender } = await renderWithProviders(
      <ErrorBoundary>
        <ThrowOnRender />
      </ErrorBoundary>,
    )

    expect(screen.getByText(ERROR_TITLE)).toBeTruthy()

    await rerender(
      <ErrorBoundary>
        <SafeChild />
      </ErrorBoundary>,
    )

    await act(async () => {
      fireEvent.press(screen.getByText(CLOSE_BUTTON_LABEL))
    })

    expect(screen.getByText(SAFE_CONTENT)).toBeTruthy()
    expect(screen.queryByText(ERROR_TITLE)).toBeNull()
  })

  test('shows the message and only the top five app frames, dropping internals', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error')

    await renderWithProviders(
      <ErrorBoundary>
        <ThrowWithLongStack />
      </ErrorBoundary>,
    )

    expect(screen.getByText(LONG_MESSAGE)).toBeTruthy()
    expect(screen.getByText(/loadPlaylist \(src\/pages\/playlist/)).toBeTruthy()
    expect(screen.getByText(/appStep5 \(src\/entities\/playlist/)).toBeTruthy()
    expect(screen.queryByText(/sixthAppFrame/)).toBeNull()
    expect(screen.queryByText(/node_modules/)).toBeNull()
    expect(consoleErrorSpy.mock.calls.some(call => call.includes(LONG_STACK))).toBe(true)
  })

  test('renders ErrorDialog when error has empty message', async () => {
    const EmptyMessageThrower = () => {
      throw new Error()
    }

    await renderWithProviders(
      <ErrorBoundary>
        <EmptyMessageThrower />
      </ErrorBoundary>,
    )

    expect(screen.getByText(ERROR_TITLE)).toBeTruthy()
  })
})
