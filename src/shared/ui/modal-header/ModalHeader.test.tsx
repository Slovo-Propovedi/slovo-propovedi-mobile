import { fireEvent, screen } from '@testing-library/react-native'
import { Platform, Text } from 'react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import {
  useTvModalFocusDismissFocusable,
  useTvModalFocusNode,
} from '../tv-modal-focus/tvModalFocusContext'
import { TvModalFocusScope } from '../tv-modal-focus/TvModalFocusScope'
import { ModalCloseButton } from './ModalCloseButton'
import { ModalHeader } from './ModalHeader'

const TITLE = 'Modal title'
const CLOSE_LABEL = 'Закрыть'
const onCloseMock = jest.fn()

const findFocusGuide = () =>
  screen.root?.queryAll(
    node =>
      node.props.trapFocusUp === true &&
      node.props.trapFocusDown === true &&
      node.props.trapFocusLeft === true &&
      node.props.trapFocusRight === true,
  )[0]

const DismissProbe = () => {
  const node = useTvModalFocusNode('dismiss')
  const dismissFocusable = useTvModalFocusDismissFocusable()

  return <Text>{`${node === null ? 'none' : 'dismiss'}:${String(dismissFocusable)}`}</Text>
}

describe('<ModalHeader>', () => {
  beforeEach(() => {
    onCloseMock.mockClear()
  })

  test('renders the title and a close button that calls onClose', async () => {
    await renderWithProviders(<ModalHeader title={TITLE} onClose={onCloseMock} />)

    expect(screen.getByText(TITLE)).toBeTruthy()

    await fireEvent.press(screen.getByRole('button', { name: CLOSE_LABEL }))

    expect(onCloseMock).toHaveBeenCalledTimes(1)
  })

  test('keeps the close button inert while disabled', async () => {
    await renderWithProviders(<ModalHeader title={TITLE} isCloseDisabled onClose={onCloseMock} />)

    await fireEvent.press(screen.getByRole('button', { name: CLOSE_LABEL }))

    expect(onCloseMock).not.toHaveBeenCalled()
  })

  test('registers the close button as the modal dismiss node', async () => {
    await renderWithProviders(
      <TvModalFocusScope>
        <ModalHeader title={TITLE} onClose={onCloseMock} />
        <DismissProbe />
      </TvModalFocusScope>,
    )

    expect(screen.getByText(/^dismiss:/)).toBeTruthy()
  })

  test('renders an optional trailing action before the close button', async () => {
    await renderWithProviders(
      <ModalHeader title={TITLE} onClose={onCloseMock} action={<Text>{'Action'}</Text>} />,
    )

    expect(screen.getByText('Action')).toBeTruthy()
    expect(screen.getByRole('button', { name: CLOSE_LABEL })).toBeTruthy()
  })
})

describe('<ModalHeader> TV initial focus', () => {
  let isTvSpy: jest.SpyInstance
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    onCloseMock.mockClear()
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    isTvSpy.mockRestore()
    restorePlatform.restore()
  })

  test('withholds the close X until the initial focus claim settles', async () => {
    await renderWithProviders(
      <TvModalFocusScope>
        <ModalHeader title={TITLE} onClose={onCloseMock} />
        <Text>{'content'}</Text>
      </TvModalFocusScope>,
    )

    const closeButton = screen.getByRole('button', { name: CLOSE_LABEL })
    expect(closeButton).toHaveProp('focusable', false)

    const guide = findFocusGuide()
    if (!guide) throw new Error('focus guide was not rendered')

    await fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 120, width: 300 } } })

    expect(findFocusGuide()?.props.hasTVPreferredFocus).toBe(true)
    expect(screen.getByRole('button', { name: CLOSE_LABEL })).toHaveProp('focusable', true)
  })
})

describe('<ModalCloseButton>', () => {
  test('is focusable off TV', async () => {
    await renderWithProviders(<ModalCloseButton onPress={onCloseMock} />)

    expect(screen.getByRole('button', { name: CLOSE_LABEL })).toHaveProp('focusable', true)
  })
})
