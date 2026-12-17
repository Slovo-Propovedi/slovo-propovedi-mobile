import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'
import { renderWithProviders } from '../../mocks'
import { FOCUS_RING_TEST_ID } from '../focus-ring/FocusRing'
import { COLORS } from '../theme/colors'
import { TvModalFocusScope } from '../tv-modal-focus/TvModalFocusScope'
import { FormField } from './FormField'
import { FormFieldScrollProvider } from './formFieldScrollContext'
import { FormSubmitContext } from './formSubmitContext'

jest.mock('../../lib/tv/requestNativeFocus', () => ({ requestNativeFocus: jest.fn() }))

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

const fireTVEvent = async (event: { eventKeyAction?: number; eventType: string }) => {
  const handlers = new Set(mockUseTVEventHandler.mock.calls.map(call => call[0]))
  await act(async () => {
    for (const handler of handlers) handler(event)
  })
}

const findInputHost = () =>
  screen.root?.queryAll(node => node.props.focusable === true && node.props.accessible === false)[0]

const focusHost = async () => {
  const host = findInputHost()
  if (!host) throw new Error('the input host was not rendered')
  await act(async () => {
    fireEvent(host, 'focus')
  })
  return host
}

describe('<FormField>', () => {
  test('renders a required marker after the label', async () => {
    const { getByText } = await renderWithProviders(
      <FormField required value='' label='Название' onChangeText={jest.fn()} />,
    )

    expect(getByText('Название', { exact: false })).toBeTruthy()
    expect(getByText('*')).toBeTruthy()
  })

  test('does not render a marker for an optional field', async () => {
    const { queryByText } = await renderWithProviders(
      <FormField value='' label='Описание' onChangeText={jest.fn()} />,
    )

    expect(queryByText('*')).toBeNull()
  })

  test('paints the input border red when invalid', async () => {
    const { getByLabelText } = await renderWithProviders(
      <FormField invalid required value='' label='Название' onChangeText={jest.fn()} />,
    )

    expect(getByLabelText('Название')).toHaveStyle({
      borderColor: COLORS.error,
      borderWidth: 2,
    })
  })

  test('calls onBlur when the input loses focus', async () => {
    const onBlur = jest.fn()
    const { getByLabelText } = await renderWithProviders(
      <FormField required value='' onBlur={onBlur} label='Название' onChangeText={jest.fn()} />,
    )

    fireEvent(getByLabelText('Название'), 'blur')

    expect(onBlur).toHaveBeenCalledTimes(1)
  })

  test('forwards the focus event to the form scroll handler', async () => {
    const scrollFieldIntoView = jest.fn()
    const { getByLabelText } = await renderWithProviders(
      <FormFieldScrollProvider value={scrollFieldIntoView}>
        <FormField value='' label='Название' onChangeText={jest.fn()} />
      </FormFieldScrollProvider>,
    )

    await fireEvent(getByLabelText('Название'), 'focus', { target: 12 })

    expect(scrollFieldIntoView).toHaveBeenCalledWith(expect.objectContaining({ target: 12 }))
  })

  test('submits on Enter from a single-line field inside a form', async () => {
    const onSubmit = jest.fn()
    const { getByLabelText } = await renderWithProviders(
      <FormSubmitContext.Provider value={onSubmit}>
        <FormField value='' label='Название' onChangeText={jest.fn()} />
      </FormSubmitContext.Provider>,
    )

    expect(getByLabelText('Название').props.returnKeyType).toBe('done')
    fireEvent(getByLabelText('Название'), 'submitEditing')

    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  test('stays inert outside a form provider', async () => {
    const { getByLabelText } = await renderWithProviders(
      <FormField value='' label='Название' onChangeText={jest.fn()} />,
    )

    const input = getByLabelText('Название')
    expect(input.props.returnKeyType).toBeUndefined()
    expect(input.props.onSubmitEditing).toBeUndefined()

    fireEvent(input, 'submitEditing')
  })

  test('keeps newline behavior in a multiline field without submitting', async () => {
    const onSubmit = jest.fn()
    const { getByLabelText } = await renderWithProviders(
      <FormSubmitContext.Provider value={onSubmit}>
        <FormField value='' multiline label='Описание' onChangeText={jest.fn()} />
      </FormSubmitContext.Provider>,
    )

    fireEvent(getByLabelText('Описание'), 'submitEditing')

    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe('<FormField> TV modal input host', () => {
  let restoreIsTV: ReturnType<typeof jest.spyOn>
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restoreIsTV.mockRestore()
    restorePlatform.restore()
  })

  const renderModalField = () =>
    renderWithProviders(
      <TvModalFocusScope>
        <FormField value='' label='Название' onChangeText={jest.fn()} />
      </TvModalFocusScope>,
    )

  test('wraps the input in a focusable host and draws the ring while it is focused', async () => {
    await renderModalField()

    await focusHost()

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe('Название')
    expect(screen.getByTestId(FOCUS_RING_TEST_ID)).toBeTruthy()
  })

  test('enters the input editing state on OK while the host holds focus', async () => {
    await renderModalField()
    await focusHost()
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'select' })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe('Название')
  })

  test('does not wrap the input outside a modal', async () => {
    await renderWithProviders(<FormField value='' label='Название' onChangeText={jest.fn()} />)

    expect(findInputHost()).toBeUndefined()
  })
})
