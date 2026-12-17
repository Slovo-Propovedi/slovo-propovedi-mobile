import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native'
import { Dimensions } from 'react-native'
import { coverHandoffAtom } from 'entities/cover'
import { coversMocks } from 'shared/api/generated'
import { renderWithProviders } from 'shared/mocks'
import { measureCoverGrid } from '../lib/measureCoverGrid'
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
    }),
  },
  fetchCoversPage: (...args: unknown[]) => mockFindAll(...args),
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
    useFocusEffect: (callback: () => (() => void) | void) => {
      const { useEffect } = jest.requireActual('react') as {
        useEffect: (effect: () => (() => void) | void, deps: unknown[]) => void
      }

      useEffect(callback, [callback])
    },
    useIsFocused: () => true,
    useRouter: () => ({ push: mockPush }),
  }
})

const GRID_SEPARATOR_TEST_ID = 'covers-grid-row-separator'

const buildCover = (overrides: Record<string, unknown> = {}) =>
  coversMocks.getCoversControllerCreateResponseMock({
    fileName: 'cover.jpg',
    fileUrl: 'https://cdn.test/cover.jpg',
    id: 'cover-1',
    label: null,
    ...overrides,
  })

const coversPage = (items: ReturnType<typeof buildCover>[], total = items.length) => ({
  items,
  limit: 30,
  offset: 0,
  total,
})

describe('<AdminCoversScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders a tile per cover and opens its edit page by UUID', async () => {
    const cover = buildCover()
    mockFindAll.mockResolvedValue(coversPage([cover]))

    const { ctx } = await renderWithProviders(<AdminCoversScreen />)

    expect(await screen.findByText(cover.fileName)).toBeTruthy()

    await fireEvent.press(screen.getByLabelText(`Открыть обложку ${cover.fileName}`))

    expect(ctx.get(coverHandoffAtom)[cover.id]).toEqual(cover)
    expect(mockPush).toHaveBeenCalledWith({
      params: { id: cover.id },
      pathname: '/admin/covers/[id]/edit',
    })
  })

  test('puts a vertical separator between grid rows only', async () => {
    const items = Array.from({ length: 10 }, (_, index) =>
      buildCover({ fileName: `cover-${index}.jpg`, id: `cover-${index}` }),
    )
    mockFindAll.mockResolvedValue(coversPage(items))

    const { getAllByTestId } = await renderWithProviders(<AdminCoversScreen />)
    await screen.findByText(items[0].fileName)

    const { numColumns } = measureCoverGrid(Dimensions.get('window').width)
    const rows = Math.ceil(items.length / numColumns)

    expect(rows).toBeGreaterThan(1)
    expect(getAllByTestId(GRID_SEPARATOR_TEST_ID)).toHaveLength(rows - 1)
  })

  test('prefers the label caption and falls back to the file name', async () => {
    const label = 'Пасха 2026'
    const labeled = buildCover({ id: 'labeled', label })
    const unlabeled = buildCover({ fileName: 'plain.jpg', id: 'plain' })
    mockFindAll.mockResolvedValue(coversPage([labeled, unlabeled]))

    await renderWithProviders(<AdminCoversScreen />)

    expect(await screen.findByText(label)).toBeTruthy()
    expect(screen.getByText(unlabeled.fileName)).toBeTruthy()
  })

  test('appends the next page on end reach and stops at total', async () => {
    const label = 'Вторая'
    const first = buildCover({ id: 'first' })
    const second = buildCover({ fileName: 'second.jpg', id: 'second', label })
    mockFindAll
      .mockResolvedValueOnce(coversPage([first], 2))
      .mockResolvedValueOnce(coversPage([second], 2))

    const { getByTestId } = await renderWithProviders(<AdminCoversScreen />)
    await screen.findByText(first.fileName)

    await fireEvent(getByTestId('admin-covers-list'), 'onEndReached')

    expect(await screen.findByText(label)).toBeTruthy()
    expect(mockFindAll).toHaveBeenLastCalledWith('', 1, 'uploadedAt', 'desc')

    await fireEvent(getByTestId('admin-covers-list'), 'onEndReached')
    expect(mockFindAll).toHaveBeenCalledTimes(2)
  })

  test('shows the upload-date sort by default', async () => {
    const cover = buildCover()
    mockFindAll.mockResolvedValue(coversPage([cover]))

    await renderWithProviders(<AdminCoversScreen />)
    await screen.findByText(cover.fileName)

    expect(screen.getByText('По дате загрузки')).toBeTruthy()
    expect(mockFindAll).toHaveBeenLastCalledWith('', 0, 'uploadedAt', 'desc')
  })

  test('refetches page one sorted by name when picked', async () => {
    const cover = buildCover()
    mockFindAll.mockResolvedValue(coversPage([cover]))

    const { findAllByText, findByText } = await renderWithProviders(<AdminCoversScreen />)
    await screen.findByText(cover.fileName)

    // Async queries are awaited OUTSIDE act: RNTL's `findBy*` disables
    // IS_REACT_ACT_ENVIRONMENT for its whole run, and the screen's 400 ms
    // debounced search echo can land in that window as an act race.
    const currentSort = await findByText('По дате загрузки')
    await act(async () => {
      await fireEvent.press(currentSort)
    })
    const nameOption = (await findAllByText('По имени'))[0]
    await act(async () => {
      await fireEvent.press(nameOption)
    })

    await waitFor(() => expect(mockFindAll).toHaveBeenLastCalledWith('', 0, 'name', 'asc'))
    expect(within(screen.getByLabelText('Сортировка обложек')).getByText('По имени')).toBeTruthy()
  })

  test('toggles the direction and refetches page one', async () => {
    const cover = buildCover()
    mockFindAll.mockResolvedValue(coversPage([cover]))

    await renderWithProviders(<AdminCoversScreen />)
    await screen.findByText(cover.fileName)
    expect(mockFindAll).toHaveBeenLastCalledWith('', 0, 'uploadedAt', 'desc')

    await act(async () => {
      await fireEvent.press(screen.getByLabelText('По убыванию'))
    })

    await waitFor(() => expect(mockFindAll).toHaveBeenLastCalledWith('', 0, 'uploadedAt', 'asc'))
    expect(screen.getByLabelText('По возрастанию')).toBeTruthy()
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
