import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import { coversMocks } from 'shared/api/generated'
import { renderWithProviders } from 'shared/mocks'
import { AdminCoversScreen } from './AdminCoversScreen'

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

const mockFindAll = jest.fn()
const mockCreate = jest.fn()
const mockUpload = jest.fn()
const mockPickDocument = jest.fn()
const mockPush = jest.fn()

jest.mock('shared/api', () => ({
  coversApi: {
    getCovers: () => ({
      coversControllerCreate: (...args: unknown[]) => mockCreate(...args),
      coversControllerFindAll: (...args: unknown[]) => mockFindAll(...args),
    }),
  },
  uploadSermonFile: (...args: unknown[]) => mockUpload(...args),
}))

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: (...args: unknown[]) => mockPickDocument(...args),
}))

jest.mock('expo-router', () => {
  const React = jest.requireActual('react') as {
    createElement: (type: unknown, props: unknown, ...children: unknown[]) => unknown
    Fragment: unknown
  }

  return {
    Stack: {
      Screen: ({ options }: { options?: { headerRight?: () => unknown } }) =>
        options?.headerRight
          ? React.createElement(React.Fragment, null, options.headerRight())
          : null,
    },
    useRouter: () => ({ push: mockPush }),
  }
})

const buildCover = () =>
  coversMocks.getCoversControllerCreateResponseMock({
    fileName: 'cover.jpg',
    fileUrl: 'https://cdn.test/cover.jpg',
    id: 'cover-1',
  })

const coversPage = (covers: ReturnType<typeof buildCover>[]) => ({
  items: covers,
  limit: 30,
  offset: 0,
  total: covers.length,
})

describe('<AdminCoversScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders a tile per cover and opens its edit page by UUID', async () => {
    const cover = buildCover()
    mockFindAll.mockResolvedValue(coversPage([cover]))

    await renderWithProviders(<AdminCoversScreen />)

    expect(await screen.findByText(cover.fileName)).toBeTruthy()

    await fireEvent.press(screen.getByLabelText(`Открыть обложку ${cover.fileName}`))

    expect(mockPush).toHaveBeenCalledWith({
      params: { id: cover.id },
      pathname: '/admin/covers/[id]/edit',
    })
  })

  test('uploads an image, creates the cover and navigates to it', async () => {
    const cover = buildCover()
    const created = coversMocks.getCoversControllerCreateResponseMock({
      fileName: 'new.jpg',
      id: 'cover-new',
    })
    mockFindAll.mockResolvedValue(coversPage([cover]))
    mockPickDocument.mockResolvedValue({
      assets: [{ mimeType: 'image/jpeg', name: 'new.jpg', size: 10, uri: 'file://new.jpg' }],
      canceled: false,
    })
    mockUpload.mockResolvedValue({ fileName: 'new.jpg', fileUrl: 'https://cdn.test/new.jpg' })
    mockCreate.mockResolvedValue(created)

    await renderWithProviders(<AdminCoversScreen />)
    await screen.findByText(cover.fileName)

    await fireEvent.press(await screen.findByLabelText('Загрузить обложку'))

    await waitFor(() => expect(mockCreate).toHaveBeenCalledWith({ fileName: 'new.jpg' }))
    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith({
        params: { id: created.id },
        pathname: '/admin/covers/[id]/edit',
      }),
    )
  })
})
