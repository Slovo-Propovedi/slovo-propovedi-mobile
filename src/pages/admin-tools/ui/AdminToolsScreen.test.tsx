import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import { filesMocks } from 'shared/api/generated'
import { renderWithProviders } from 'shared/mocks'
import { AdminToolsScreen } from './AdminToolsScreen'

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
const mockGetOrphans = jest.fn()
const mockCleanup = jest.fn()

jest.mock('shared/api', () => ({
  filesApi: {
    getFiles: () => ({
      appControllerCleanupOrphanedFiles: (...args: unknown[]) => mockCleanup(...args),
      appControllerGetOrphanedFiles: (...args: unknown[]) => mockGetOrphans(...args),
      getFiles: (...args: unknown[]) => mockGetFiles(...args),
    }),
  },
}))

jest.mock('shared/model', () => ({
  ...jest.requireActual('shared/model'),
  showToast: jest.fn(),
}))

const buildFile = (fileName: string) => {
  const [file] = filesMocks.getGetFilesResponseMock().files

  return { ...file, fileName }
}

describe('<AdminToolsScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('filters the file list by name', async () => {
    mockGetFiles.mockResolvedValue({
      count: 2,
      files: [buildFile('alpha.jpg'), buildFile('beta.mp3')],
    })

    await renderWithProviders(<AdminToolsScreen />)
    expect(await screen.findByText('alpha.jpg')).toBeTruthy()

    await fireEvent.changeText(screen.getByLabelText('Поиск по файлам'), 'beta')

    expect(screen.queryByText('alpha.jpg')).toBeNull()
    expect(screen.getByText('beta.mp3')).toBeTruthy()
  })

  test('scans orphans and cleans the deletable ones after confirmation', async () => {
    mockGetFiles.mockResolvedValue({ count: 0, files: [] })
    mockGetOrphans.mockResolvedValue({
      count: 3,
      orphaned: [buildFile('old.mp3'), buildFile('note.pdf'), buildFile('cover.jpg')],
    })
    mockCleanup.mockResolvedValue({ deleted: ['old.mp3', 'note.pdf'], failed: [] })

    await renderWithProviders(<AdminToolsScreen />)

    await fireEvent.press(screen.getByLabelText('Найти осиротевшие файлы'))
    expect(await screen.findByText('old.mp3')).toBeTruthy()

    await fireEvent.press(await screen.findByText('Удалить (2)'))
    await fireEvent.press(screen.getByText('Удалить'))

    await waitFor(() => expect(mockCleanup).toHaveBeenCalledTimes(1))
  })
})
