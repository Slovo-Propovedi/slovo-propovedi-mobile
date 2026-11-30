import { act, fireEvent, waitFor } from '@testing-library/react-native'
import { type TestInstance } from 'test-renderer'
import { type filesMocks } from 'shared/api/generated'
import { renderWithProviders } from 'shared/mocks'
import { AdminMediaScreen } from './AdminMediaScreen'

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

const mockGetFiles = jest.fn()
const mockRemoveFile = jest.fn()
const mockUpload = jest.fn()
const mockGetOrphans = jest.fn()
const mockCleanup = jest.fn()
const mockPickDocument = jest.fn()
const mockShowToast = jest.fn()

const UPLOAD_LABEL = 'Загрузить файл'
const SCAN_LABEL = 'Найти осиротевшие файлы'

jest.mock('shared/api', () => ({
  filesApi: {
    getFiles: () => ({
      appControllerCleanupOrphanedFiles: mockCleanup,
      appControllerGetOrphanedFiles: mockGetOrphans,
      appControllerRemoveFile: mockRemoveFile,
      getFiles: mockGetFiles,
    }),
  },
  uploadSermonFile: (...args: unknown[]) => mockUpload(...args),
}))

jest.mock('shared/model', () => ({
  ...jest.requireActual('shared/model'),
  showToast: (...args: unknown[]) => mockShowToast(...args),
}))

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: (...args: unknown[]) => mockPickDocument(...args),
}))

// The media catalog refetches silently on focus; keep the hook inert in tests
// (no navigation container is mounted). `Stack.Screen` renders `headerRight` so
// the native-header actions stay queryable.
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
    useFocusEffect: (callback: () => () => void | void) => {
      const { useEffect } = jest.requireActual('react') as {
        useEffect: (effect: () => (() => void) | void, deps: unknown[]) => void
      }
      useEffect(callback, [callback])
    },
  }
})

const catalogResponse = (
  files: ReturnType<typeof filesMocks.getGetFilesResponseMock>['files'],
) => ({
  count: files.length,
  files,
})

const SCROLL_HOST_TYPES = new Set(['RCTScrollView', 'ScrollView'])

const findRefreshControl = (element: TestInstance) => {
  let current: null | TestInstance = element

  while (current !== null) {
    if (SCROLL_HOST_TYPES.has(String(current.type))) return current.props.refreshControl
    current = current.parent
  }

  throw new Error('Expected a scroll host ancestor, none found')
}

const imageFile = (
  overrides: Partial<ReturnType<typeof filesMocks.getGetFilesResponseMock>['files'][number]>,
) => ({
  fileName: 'cover.jpg',
  fileUrl: 'https://cdn.test/cover.jpg',
  lastModified: null,
  size: 2048,
  used: false,
  ...overrides,
})

const orphanFile = (fileName: string) => ({
  fileName,
  fileUrl: `https://cdn.test/${fileName}`,
  lastModified: null,
  size: 1024,
  used: false,
})

describe('<AdminMediaScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockGetOrphans.mockResolvedValue({ count: 0, orphaned: [] })
    mockCleanup.mockResolvedValue({ deleted: [], failed: [] })
    mockRemoveFile.mockResolvedValue({ status: 'ok' })
    mockUpload.mockResolvedValue({ fileName: 'new.jpg', fileUrl: 'https://cdn.test/new.jpg' })
  })

  test('renders image files with size and the used badge', async () => {
    mockGetFiles.mockResolvedValue(catalogResponse([imageFile({ used: true })]))

    const { findByText, unmount } = await renderWithProviders(<AdminMediaScreen />)

    expect(await findByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(await findByText('cover.jpg')).toBeTruthy()
    expect(await findByText('2.0 КБ')).toBeTruthy()
    expect(await findByText('используется')).toBeTruthy()

    unmount()
  })

  test('shows the empty state when the catalog is empty', async () => {
    mockGetFiles.mockResolvedValue(catalogResponse([]))

    const { findByText, unmount } = await renderWithProviders(<AdminMediaScreen />)

    expect(await findByText('Обложек пока нет')).toBeTruthy()

    unmount()
  })

  test('uploads a picked image and refreshes the catalog', async () => {
    mockGetFiles.mockResolvedValue(catalogResponse([]))
    mockPickDocument.mockResolvedValue({
      assets: [{ mimeType: 'image/jpeg', name: 'new.jpg', uri: 'file:///new.jpg' }],
      canceled: false,
    })

    const { findByLabelText, unmount } = await renderWithProviders(<AdminMediaScreen />)
    await act(async () => {
      await fireEvent.press(await findByLabelText(UPLOAD_LABEL))
    })

    await waitFor(() => expect(mockUpload).toHaveBeenCalledTimes(1))
    expect(mockUpload.mock.calls[0][0]).toMatchObject({ name: 'new.jpg' })

    unmount()
  })

  test('renders the media header with the upload action', async () => {
    mockGetFiles.mockResolvedValue(catalogResponse([]))

    const { findByLabelText, findByText, unmount } = await renderWithProviders(<AdminMediaScreen />)

    expect(await findByText('Медиа')).toBeTruthy()
    expect(await findByLabelText(UPLOAD_LABEL)).toBeTruthy()

    unmount()
  })

  test('reloads the catalog when pulled to refresh', async () => {
    mockGetFiles.mockResolvedValue(catalogResponse([imageFile({})]))

    const { findByText, unmount } = await renderWithProviders(<AdminMediaScreen />)
    const refreshControl = findRefreshControl(await findByText('Медиа'))

    await act(async () => {
      await refreshControl.props.onRefresh()
    })

    await waitFor(() => expect(mockGetFiles).toHaveBeenCalledTimes(2))

    unmount()
  })

  test('keeps the header and skeleton visible while the catalog is loading', async () => {
    mockGetFiles.mockReturnValue(new Promise(() => undefined))

    const { findAllByTestId, findByLabelText, findByText, unmount } = await renderWithProviders(
      <AdminMediaScreen />,
    )

    expect(await findByText('Медиа')).toBeTruthy()
    expect(await findByLabelText(UPLOAD_LABEL)).toBeTruthy()
    expect((await findAllByTestId('admin-media-tile-skeleton')).length).toBeGreaterThan(0)

    unmount()
  })

  test('deletes a file after confirmation', async () => {
    mockGetFiles.mockResolvedValue(catalogResponse([imageFile({})]))

    const { findByLabelText, findByText, getAllByText, unmount } = await renderWithProviders(
      <AdminMediaScreen />,
    )
    await act(async () => {
      await fireEvent.press(await findByLabelText('Удалить cover.jpg'))
    })

    expect(await findByText('Удалить обложку?')).toBeTruthy()
    const confirmButtons = getAllByText('Удалить', { includeHiddenElements: true })
    await act(async () => {
      await fireEvent.press(confirmButtons[confirmButtons.length - 1])
    })

    await waitFor(() => expect(mockRemoveFile).toHaveBeenCalledWith('cover.jpg'))

    unmount()
  })

  test('scans for orphaned files and shows only audio/text as deletable', async () => {
    mockGetFiles.mockResolvedValue(catalogResponse([imageFile({})]))
    mockGetOrphans.mockResolvedValue({
      count: 2,
      orphaned: [
        imageFile({ fileName: 'old.jpg', used: false }),
        {
          fileName: 'lost.mp3',
          fileUrl: 'https://cdn.test/lost.mp3',
          lastModified: null,
          size: 1024,
          used: false,
        },
      ],
    })

    const { findByLabelText, findByText, unmount } = await renderWithProviders(<AdminMediaScreen />)
    await act(async () => {
      await fireEvent.press(await findByLabelText(SCAN_LABEL))
    })

    expect(await findByText('lost.mp3')).toBeTruthy()
    // Only the audio orphan is deletable, so the cleanup button counts 1.
    expect(await findByText('Удалить (1)')).toBeTruthy()

    unmount()
  })

  test('treats an m4a orphan as deletable audio, not an image', async () => {
    mockGetFiles.mockResolvedValue(catalogResponse([imageFile({})]))
    mockGetOrphans.mockResolvedValue({ count: 1, orphaned: [orphanFile('lost.m4a')] })

    const { findByLabelText, findByText, unmount } = await renderWithProviders(<AdminMediaScreen />)
    await act(async () => {
      await fireEvent.press(await findByLabelText(SCAN_LABEL))
    })

    expect(await findByText('lost.m4a')).toBeTruthy()
    expect(await findByText('Удалить (1)')).toBeTruthy()

    unmount()
  })

  test('deletes a single orphaned audio file after confirmation', async () => {
    mockGetFiles.mockResolvedValue(catalogResponse([imageFile({})]))
    mockGetOrphans.mockResolvedValue({ count: 1, orphaned: [orphanFile('lost.mp3')] })

    const { findByLabelText, findByText, unmount } = await renderWithProviders(<AdminMediaScreen />)
    await act(async () => {
      await fireEvent.press(await findByLabelText(SCAN_LABEL))
    })
    await act(async () => {
      await fireEvent.press(await findByLabelText('Удалить lost.mp3'))
    })

    expect(await findByText('Удалить файл?')).toBeTruthy()
    await act(async () => {
      await fireEvent.press(await findByText('Удалить файл'))
    })

    await waitFor(() => expect(mockRemoveFile).toHaveBeenCalledWith('lost.mp3'))

    unmount()
  })

  test('shows the in-use message when an orphan is still referenced (409)', async () => {
    mockGetFiles.mockResolvedValue(catalogResponse([imageFile({})]))
    mockGetOrphans.mockResolvedValue({ count: 1, orphaned: [orphanFile('used.mp3')] })
    mockRemoveFile.mockRejectedValue({ response: { status: 409 } })

    const { findByLabelText, findByText, unmount } = await renderWithProviders(<AdminMediaScreen />)
    await act(async () => {
      await fireEvent.press(await findByLabelText(SCAN_LABEL))
    })
    await act(async () => {
      await fireEvent.press(await findByLabelText('Удалить used.mp3'))
    })
    await act(async () => {
      await fireEvent.press(await findByText('Удалить файл'))
    })

    await waitFor(() =>
      expect(mockShowToast).toHaveBeenCalledWith(
        expect.anything(),
        'Файл используется в проповедях',
      ),
    )

    unmount()
  })
})
