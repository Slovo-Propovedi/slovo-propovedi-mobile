import { act, fireEvent } from '@testing-library/react-native'
import { type ReactNode } from 'react'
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

jest.mock('shared/ui', () => ({
  CoverImage: ({ children }: { children?: ReactNode }) => children,
}))

jest.mock('../lib/useAdminFiles', () => ({ useAdminFiles: jest.fn() }))
jest.mock('../lib/useFileUpload', () => ({ useFileUpload: jest.fn() }))

const mockedUseAdminFiles = useAdminFiles as jest.MockedFunction<typeof useAdminFiles>
const mockedUseFileUpload = useFileUpload as jest.MockedFunction<typeof useFileUpload>

const PICK_LABEL = 'Выбрать обложку'
const LIBRARY_TAB = 'Библиотека'
const SEARCH_LABEL = 'Поиск обложек по названию'
const UPLOAD_LABEL = 'Загрузить изображение'
const REMOVE_LABEL = 'Убрать обложку'
const REMOVED_SEARCH_LABEL = 'Найти обложку'
const COVER_LABEL = 'Пасха 2026'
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

const renderPicker = (
  props: {
    coverId?: null | string
    onChange?: (change: { artwork: string; coverId: null | string }) => void
    value?: string
  } = {},
) =>
  renderWithProviders(
    <CoverPicker
      value={props.value ?? ''}
      coverId={props.coverId ?? null}
      onChange={props.onChange ?? jest.fn()}
    />,
  )

const openSearch = async (screen: Awaited<ReturnType<typeof renderPicker>>) => {
  await act(async () => {
    fireEvent.press(screen.getByLabelText(PICK_LABEL))
  })

  return screen.findByLabelText(SEARCH_LABEL)
}

const openLibrary = async (screen: Awaited<ReturnType<typeof renderPicker>>) => {
  await openSearch(screen)
  await act(async () => {
    fireEvent.press(screen.getByRole('tab', { name: LIBRARY_TAB }))
  })
}

describe('<CoverPicker>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUseAdminFiles.mockReturnValue({ files: [libraryFile], isError: false, isLoading: false })
    mockedUseFileUpload.mockReturnValue(idleUpload)
    mockFetchCoversPage.mockResolvedValue({ items: [], limit: 30, offset: 0, total: 0 })
  })

  test('opens the modal in cover-search mode with the search field focused', async () => {
    const screen = await renderPicker()

    const searchInput = await openSearch(screen)

    expect(searchInput.props.autoFocus).toBe(true)
    expect(screen.queryByLabelText(libraryFile.fileName)).toBeNull()
    expect(screen.queryByLabelText(REMOVED_SEARCH_LABEL)).toBeNull()
  })

  test('switches to the file library inside the modal and creates a cover from the picked file', async () => {
    const cover = coversMocks.getCoversControllerCreateResponseMock({ id: 'cover-1' })
    mockCreateCover.mockResolvedValue(cover)
    const onChange = jest.fn()
    const screen = await renderPicker({ onChange })

    await openLibrary(screen)
    await act(async () => {
      fireEvent.press(screen.getByLabelText(libraryFile.fileName))
    })

    expect(onChange).toHaveBeenCalledWith({ artwork: COVER_URL, coverId: 'cover-1' })
    expect(mockCreateCover).toHaveBeenCalledWith({ fileName: libraryFile.fileName })
  })

  test('uploads a new image from the library mode', async () => {
    const cover = coversMocks.getCoversControllerCreateResponseMock({ id: 'cover-2' })
    mockCreateCover.mockResolvedValue(cover)
    mockedUseFileUpload.mockImplementation((_kind, onUploaded) => ({
      ...idleUpload,
      pickAndUpload: async () => onUploaded({ fileName: 'uploaded.png', fileUrl: UPLOADED_URL }),
    }))
    const onChange = jest.fn()
    const screen = await renderPicker({ onChange })

    await openLibrary(screen)
    await act(async () => {
      fireEvent.press(screen.getByLabelText(UPLOAD_LABEL))
    })

    expect(onChange).toHaveBeenCalledWith({ artwork: UPLOADED_URL, coverId: 'cover-2' })
    expect(mockCreateCover).toHaveBeenCalledWith({ fileName: 'uploaded.png' })
  })

  test('keeps manual URL entry artwork-only without creating a cover', async () => {
    const onChange = jest.fn()
    const screen = await renderPicker({ onChange })

    await act(async () => {
      fireEvent.press(screen.getByLabelText('Изменить'))
    })
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Обложка (URL)'), 'https://manual.test/a.jpg')
    })

    expect(onChange).toHaveBeenCalledWith({
      artwork: 'https://manual.test/a.jpg',
      coverId: null,
    })
    expect(mockCreateCover).not.toHaveBeenCalled()
  })

  test('picks an existing cover from search without creating a duplicate', async () => {
    const label = COVER_LABEL
    const existing = coversMocks.getCoversControllerCreateResponseMock({
      fileUrl: 'https://cdn.test/existing.png',
      id: 'existing-1',
      label,
    })
    mockFetchCoversPage.mockResolvedValue({ items: [existing], limit: 30, offset: 0, total: 1 })
    const onChange = jest.fn()
    const screen = await renderPicker({ onChange })

    await openSearch(screen)
    await act(async () => {
      fireEvent.press(await screen.findByLabelText(label))
    })

    expect(onChange).toHaveBeenCalledWith({ artwork: existing.fileUrl, coverId: existing.id })
    expect(mockCreateCover).not.toHaveBeenCalled()
  })

  test('captions a cover by its label and falls back to the file name', async () => {
    const labelled = coversMocks.getCoversControllerCreateResponseMock({
      fileName: 'labelled.png',
      label: COVER_LABEL,
    })
    const unlabelled = coversMocks.getCoversControllerCreateResponseMock({
      fileName: 'unlabelled.png',
      label: null,
    })
    mockFetchCoversPage.mockResolvedValue({
      items: [labelled, unlabelled],
      limit: 30,
      offset: 0,
      total: 2,
    })
    const screen = await renderPicker()

    await openSearch(screen)

    expect(screen.getByText(COVER_LABEL)).toBeTruthy()
    expect(screen.getByText('unlabelled.png')).toBeTruthy()
  })

  test('separates cover rows vertically in the search grid', async () => {
    const covers = Array.from({ length: 4 }, () =>
      coversMocks.getCoversControllerCreateResponseMock(),
    )
    mockFetchCoversPage.mockResolvedValue({ items: covers, limit: 30, offset: 0, total: 4 })
    const screen = await renderPicker()

    await openSearch(screen)

    expect(await screen.findAllByTestId('cover-picker-row-separator')).toHaveLength(1)
  })

  test('detaches the cover from the preview overlay while leaving the artwork untouched', async () => {
    const onChange = jest.fn()
    const screen = await renderPicker({
      coverId: 'cover-1',
      onChange,
      value: COVER_URL,
    })

    const removeButton = screen.getByLabelText(REMOVE_LABEL)

    expect(removeButton).toHaveStyle({ position: 'absolute' })

    fireEvent.press(removeButton)

    expect(onChange).toHaveBeenCalledWith({ artwork: COVER_URL, coverId: null })
  })

  test('hides the remove overlay when no cover is attached', async () => {
    const screen = await renderPicker({ value: COVER_URL })

    expect(screen.queryByLabelText(REMOVE_LABEL)).toBeNull()
  })
})
