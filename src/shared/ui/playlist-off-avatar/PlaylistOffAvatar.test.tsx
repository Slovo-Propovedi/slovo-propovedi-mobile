import { screen } from '@testing-library/react-native'
import { Text as MockText } from 'react-native'
import { renderWithProviders } from '../../mocks'
import { PlaylistOffAvatar } from './PlaylistOffAvatar'

const mockIconSpy = jest.fn()

jest.mock('@expo/vector-icons', () => ({
  Entypo: (props: { name: string }) => {
    mockIconSpy(props)
    return <MockText>{props.name}</MockText>
  },
}))

const LIST_ICON = 'list'
const STRIKE_TEST_ID = 'playlist-off-avatar-strike'

describe('<PlaylistOffAvatar>', () => {
  beforeEach(() => {
    mockIconSpy.mockClear()
  })

  test('renders the list icon', async () => {
    await renderWithProviders(<PlaylistOffAvatar size={50} />)

    expect(screen.getByText(LIST_ICON)).toBeTruthy()
    expect(mockIconSpy).toHaveBeenCalledWith(expect.objectContaining({ name: LIST_ICON }))
  })

  test('renders the diagonal strike-through line', async () => {
    await renderWithProviders(<PlaylistOffAvatar size={50} />)

    expect(screen.getByTestId(STRIKE_TEST_ID)).toBeTruthy()
  })
})
