import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import { type PlaylistData } from 'entities/playlist'
import { renderWithProviders } from 'shared/mocks'
import { PlaylistShareButton } from './PlaylistShareButton'

jest.mock('react-native-qrcode-svg', () => {
  const { View } = jest.requireActual('react-native')

  return {
    __esModule: true,
    default: () => <View testID='qr-code' />,
  }
})

jest.mock('features/onboarding', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    OnboardingTarget: ({ children, id }: { children: React.ReactNode; id?: string }) => (
      <>
        {id === undefined ? null : <Text>{id}</Text>}
        {children}
      </>
    ),
    useTourActionRegistrar: jest.fn(),
  }
})

const SHARE_LABEL = 'Поделиться плейлистом'
const COPY_TEXT = 'Копировать ссылку'
const SEND_TEXT = 'Отправить ссылку'
const TARGET_ID = 'playlist.share'

const makePlaylist = (id: string): PlaylistData => ({
  artwork: null,
  description: '',
  id,
  sermons: [],
  title: 'Плейлист',
})

const renderButton = (playlist: PlaylistData) =>
  renderWithProviders(<PlaylistShareButton playlist={playlist} />)

describe('<PlaylistShareButton>', () => {
  test('spotlights the button with the playlist.share onboarding target', async () => {
    await renderButton(makePlaylist('default'))

    expect(screen.getByText(TARGET_ID)).toBeTruthy()
  })

  test('opens the share modal with the QR code and action rows on press', async () => {
    await renderButton(makePlaylist('0f0e8d6c-1a2b-4c3d-9e8f-001122334455'))

    expect(screen.queryByText(COPY_TEXT)).toBeNull()

    fireEvent.press(screen.getByRole('button', { name: SHARE_LABEL }))

    await waitFor(() => expect(screen.getByText(SHARE_LABEL)).toBeTruthy())
    expect(screen.getByTestId('qr-code')).toBeTruthy()
    expect(screen.getByText(COPY_TEXT)).toBeTruthy()
    expect(screen.getByText(SEND_TEXT)).toBeTruthy()
  })

  test('stays disabled for a playlist that cannot be shared', async () => {
    await renderButton(makePlaylist('default'))

    const button = screen.getByRole('button', { name: SHARE_LABEL })

    expect(button).toBeDisabled()

    fireEvent.press(button)

    expect(screen.queryByText(COPY_TEXT)).toBeNull()
  })
})
