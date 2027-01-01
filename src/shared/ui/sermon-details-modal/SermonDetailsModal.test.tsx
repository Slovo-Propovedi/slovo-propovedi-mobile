import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { SermonDetailsModal } from './SermonDetailsModal'

const TITLE = 'Вера и дела'
const MODAL_TITLE = `Подробнее о проповеди „${TITLE}“`
const BACKDROP_TEST_ID = 'modal-backdrop'
const CLOSE_LABEL = 'Закрыть'

const FULL_SERMON = {
  description: 'Текст описания проповеди',
  durationSeconds: 5400,
  preacher: 'Иоанн',
  scripture: 'Бытие 1:1-5',
  title: TITLE,
}

const renderModal = async ({
  isVisible = true,
  onClose = jest.fn(),
  sermon = FULL_SERMON,
}: {
  isVisible?: boolean
  onClose?: () => void
  sermon?: React.ComponentProps<typeof SermonDetailsModal>['sermon']
} = {}) =>
  renderWithProviders(
    <SermonDetailsModal sermon={sermon} onClose={onClose} isVisible={isVisible} />,
  )

describe('<SermonDetailsModal>', () => {
  test('renders the dialog title with the sermon title', async () => {
    await renderModal()

    expect(screen.getByText(MODAL_TITLE)).toBeTruthy()
  })

  test('renders the description, preacher, scripture and duration', async () => {
    await renderModal()

    expect(screen.getByText('Описание')).toBeTruthy()
    expect(screen.getByText(FULL_SERMON.description)).toBeTruthy()
    expect(screen.getByText('Проповедник')).toBeTruthy()
    expect(screen.getByText(FULL_SERMON.preacher)).toBeTruthy()
    expect(screen.getByText('Писание')).toBeTruthy()
    expect(screen.getByText(FULL_SERMON.scripture)).toBeTruthy()
    expect(screen.getByText('Длительность')).toBeTruthy()
    expect(screen.getByText('1 час 30 минут')).toBeTruthy()
  })

  test('omits absent fields and shows the empty message', async () => {
    await renderModal({ sermon: { title: TITLE } })

    expect(screen.getByText('Нет информации')).toBeTruthy()
    expect(screen.queryByText('Описание')).toBeNull()
    expect(screen.queryByText('Проповедник')).toBeNull()
    expect(screen.queryByText('Писание')).toBeNull()
    expect(screen.queryByText('Длительность')).toBeNull()
  })

  test('closes through the header close button', async () => {
    const onClose = jest.fn()
    await renderModal({ onClose })

    fireEvent.press(screen.getByLabelText(CLOSE_LABEL))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('closes on a backdrop press', async () => {
    const onClose = jest.fn()
    await renderModal({ onClose })

    fireEvent.press(screen.getByTestId(BACKDROP_TEST_ID))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('renders nothing while hidden', async () => {
    await renderModal({ isVisible: false })

    expect(screen.queryByText(MODAL_TITLE)).toBeNull()
  })
})
