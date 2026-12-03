import { act, fireEvent } from '@testing-library/react-native'
import { coversMocks } from 'shared/api/generated'
import { renderWithProviders } from 'shared/mocks'
import { useAdminFiles } from '../lib/useAdminFiles'
import { useFileUpload } from '../lib/useFileUpload'
import { CoverPicker } from './CoverPicker'

const mockCreateCover = jest.fn()
const mockFetchCoversPage = jest.fn()

jest.mock('shared/api', () => ({
  coversApi: {
    getCovers: () => ({
      coversControllerCreate: (...args: unknown[]) => mockCreateCover(...args),
    }),
  },
  fetchCoversPage: (...args: unknown[]) => mockFetchCoversPage(...args),
}))

jest.mock('shared/ui', () => ({ CoverImage: () => null }))

jest.mock('../lib/useAdminFiles', () => ({ useAdminFiles: jest.fn() }))
jest.mock('../lib/useFileUpload', () => ({ useFileUpload: jest.fn() }))

const mockedUseAdminFiles = useAdminFiles as jest.MockedFunction<typeof useAdminFiles>
const mockedUseFileUpload = useFileUpload as jest.MockedFunction<typeof useFileUpload>

const LIBRARY_LABEL = 'Выбрать из библиотеки'
const SEARCH_LABEL = 'Найти обложку'
const UPLOAD_LABEL = 'Загрузить изображение'
const REMOVE_LABEL = 'Удалить обложку'
const COVER_URL = 'https://cdn.test/cover.png'
const UPLOADED_URL = 'https://cdn.test/uploaded.png'

const libraryFile = {
  fileName: 'cover.png',
  fileUrl: COVER_URL,
  lastModified: null,
  size: null,
  used: false,
}

const idleUpload = {
  error: null,
  isUploading: false,
  pickAndUpload: jest.fn(),
  progress: 0,
}

const renderPicker = (props: {
  coverId?: null | string
  onChange?: (change: { artwork: string; coverId: null | string }) => void
  value?: string
}) =>
  renderWithProviders(
    <CoverPicker
      value={props.value ?? ''}
      coverId={props.coverId ?? null}
      onChange={props.onChange ?? jest.fn()}
    />,
  )

describe('<CoverPicker>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUseAdminFiles.mockReturnValue({ files: [libraryFile], isError: false, isLoading: false })
    mockedUseFileUpload.mockReturnValue(idleUpload)
  })

  test('creates a cover from the file picked in the library and returns its id with the URL', async () => {
    const cover = coversMocks.getCoversControllerCreateResponseMock({ id: 'cover-1' })
    mockCreateCover.mockResolvedValue(cover)
    const onChange = jest.fn()
    const { getByLabelText, getByRole } = await renderPicker({ onChange })

    await act(async () => {
      fireEvent.press(getByRole('button', { name: LIBRARY_LABEL }))
    })
    await act(async () => {
      fireEvent.press(getByLabelText(libraryFile.fileName))
    })

    expect(onChange).toHaveBeenCalledWith({ artwork: COVER_URL, coverId: 'cover-1' })
    expect(mockCreateCover).toHaveBeenCalledWith({ fileName: libraryFile.fileName })
  })

  test('creates a cover from an uploaded image', async () => {
    const cover = coversMocks.getCoversControllerCreateResponseMock({ id: 'cover-2' })
    mockCreateCover.mockResolvedValue(cover)
    mockedUseFileUpload.mockImplementation((_kind, onUploaded) => ({
      ...idleUpload,
      pickAndUpload: async () => onUploaded({ fileName: 'uploaded.png', fileUrl: UPLOADED_URL }),
    }))
    const onChange = jest.fn()
    const { getByLabelText } = await renderPicker({ onChange })

    await act(async () => {
      fireEvent.press(getByLabelText(UPLOAD_LABEL))
    })

    expect(onChange).toHaveBeenCalledWith({ artwork: UPLOADED_URL, coverId: 'cover-2' })
    expect(mockCreateCover).toHaveBeenCalledWith({ fileName: 'uploaded.png' })
  })

  test('keeps manual URL entry artwork-only without creating a cover', async () => {
    const onChange = jest.fn()
    const { getByLabelText } = await renderPicker({ onChange })

    await act(async () => {
      fireEvent.press(getByLabelText('Изменить'))
    })
    await act(async () => {
      fireEvent.changeText(getByLabelText('Обложка (URL)'), 'https://manual.test/a.jpg')
    })

    expect(onChange).toHaveBeenCalledWith({
      artwork: 'https://manual.test/a.jpg',
      coverId: null,
    })
    expect(mockCreateCover).not.toHaveBeenCalled()
  })

  test('picks an existing cover from search without creating a duplicate', async () => {
    const label = 'Пасха 2026'
    const existing = coversMocks.getCoversControllerCreateResponseMock({
      fileUrl: 'https://cdn.test/existing.png',
      id: 'existing-1',
      label,
    })
    mockFetchCoversPage.mockResolvedValue({
      items: [existing],
      limit: 30,
      offset: 0,
      total: 1,
    })
    const onChange = jest.fn()
    const { findByLabelText, getByLabelText } = await renderPicker({ onChange })

    await act(async () => {
      fireEvent.press(getByLabelText(SEARCH_LABEL))
    })
    await act(async () => {
      fireEvent.press(await findByLabelText(label))
    })

    expect(onChange).toHaveBeenCalledWith({ artwork: existing.fileUrl, coverId: existing.id })
    expect(mockCreateCover).not.toHaveBeenCalled()
  })

  test('detaches the cover while leaving the artwork untouched', async () => {
    const onChange = jest.fn()
    const { getByLabelText } = await renderPicker({
      coverId: 'cover-1',
      onChange,
      value: COVER_URL,
    })

    fireEvent.press(getByLabelText(REMOVE_LABEL))

    expect(onChange).toHaveBeenCalledWith({ artwork: COVER_URL, coverId: null })
  })
})
