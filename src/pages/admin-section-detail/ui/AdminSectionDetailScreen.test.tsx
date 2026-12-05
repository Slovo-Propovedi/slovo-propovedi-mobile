import { renderWithProviders } from 'shared/mocks'
import { useAdminSectionDetail } from '../lib/useAdminSectionDetail'
import { AdminSectionDetailScreen } from './AdminSectionDetailScreen'

jest.mock('shared/ui/inset-sync', () => {
  const actual = jest.requireActual('shared/ui/inset-sync')
  const { Text } = jest.requireActual('react-native')

  return {
    ...actual,
    InsetSyncView: ({ children, edges }: { children: React.ReactNode; edges?: string[] }) => (
      <>
        <Text>{`INSET_EDGES:${(edges ?? []).join('|')}`}</Text>
        {children}
      </>
    ),
  }
})

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ id: 'missing' }),
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
}))

jest.mock('../lib/useAdminSectionDetail', () => ({ useAdminSectionDetail: jest.fn() }))

// DraggableFlatList is a pure-JS reanimated list; a FlatList passthrough keeps
// the module loadable without dragging internals.
jest.mock('react-native-draggable-flatlist', () => {
  const { FlatList } = jest.requireActual('react-native')

  return { __esModule: true, default: FlatList }
})

const mockUseAdminSectionDetail = useAdminSectionDetail as jest.MockedFunction<
  typeof useAdminSectionDetail
>

const NOT_FOUND_MESSAGE = 'Раздел не найден'

describe('<AdminSectionDetailScreen>', () => {
  test('renders the not-found state inside the lateral-only wrapper', async () => {
    mockUseAdminSectionDetail.mockReturnValue({
      isDeleting: false,
      isNotFound: true,
      isReordering: false,
      playlists: [],
      remove: jest.fn(),
      reorder: jest.fn(),
      section: null,
    })

    const { findByText, getByText } = await renderWithProviders(<AdminSectionDetailScreen />)

    expect(await findByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(getByText(NOT_FOUND_MESSAGE)).toBeTruthy()
  })
})
