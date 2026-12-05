import { Text as MockText } from 'react-native'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { TracksListMenuTrigger } from './TracksListMenuTrigger'

const mockIconSpy = jest.fn()

jest.mock('@expo/vector-icons', () => ({
  MaterialCommunityIcons: (props: { name: string }) => {
    mockIconSpy(props)
    return <MockText>{props.name}</MockText>
  },
}))

const DOTS_ICON = 'dots-horizontal'
const PALETTE_TEXT = '#ffffff'

const mockTheme = {
  backdrop: 'rgba(0, 0, 0, 0.5)',
  background: '#fff',
  card: '#f5f5f5',
  icon: '#000',
  onPrimary: '#fff',
  placeholder: '#aaa',
  primary: '#f16031',
  skeleton: '#e0e0e0',
  surface: '#e8e8e8',
  text: '#000',
  textMuted: '#666',
}

const renderTrigger = (isMenuOpen: boolean, variant: 'default' | 'playlist') =>
  renderWithProviders(
    <TracksListMenuTrigger
      theme={mockTheme}
      variant={variant}
      onPress={jest.fn()}
      isMenuOpen={isMenuOpen}
      textColor={PALETTE_TEXT}
    />,
  )

describe('<TracksListMenuTrigger>', () => {
  beforeEach(() => {
    mockIconSpy.mockClear()
  })

  test('playlist variant tints the open dots with primary', async () => {
    await renderTrigger(true, 'playlist')

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: mockTheme.primary, name: DOTS_ICON, size: 26 }),
    )
  })

  test('playlist variant keeps the closed dots on the palette text color', async () => {
    await renderTrigger(false, 'playlist')

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: PALETTE_TEXT, name: DOTS_ICON, size: 26 }),
    )
  })

  test('default variant tints the open dots with primary', async () => {
    await renderTrigger(true, 'default')

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: mockTheme.primary, name: DOTS_ICON, size: 20 }),
    )
  })

  test('default variant keeps the closed dots muted', async () => {
    await renderTrigger(false, 'default')

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: mockTheme.textMuted, name: DOTS_ICON, size: 20 }),
    )
  })
})
