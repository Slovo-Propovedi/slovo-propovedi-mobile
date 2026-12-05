import { act, fireEvent } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { Platform } from 'react-native'
import { type APITypes } from 'shared/api'
import { coversMocks } from 'shared/api/generated'
import { createKeyDownEvent } from 'shared/lib/testing/createKeyEvent'
import { installFakeDom } from 'shared/lib/testing/installFakeDom'
import { renderWithProviders } from 'shared/mocks'
import { useFileUpload } from '../lib/useFileUpload'
import { CoverPicker } from './CoverPicker'

const mockCreateCover = jest.fn()
const mockFetchCoversPage = jest.fn()
const mockCoverImageProps: {
  blurhash?: null | string
  imageHeight?: null | number
  imageWidth?: null | number
}[] = []

jest.mock('shared/api', () => ({
  coversApi: {
    getCovers: () => ({
      coversControllerCreate: (...args: unknown[]) => mockCreateCover(...args),
    }),
  },
  fetchCoversPage: (...args: unknown[]) => mockFetchCoversPage(...args),
}))

jest.mock('shared/ui', () => ({
  CoverImage: (props: {
    blurhash?: null | string
    children?: ReactNode
    imageHeight?: null | number
    imageWidth?: null | number
  }) => {
    mockCoverImageProps.push(props)

    return props.children
  },
}))

jest.mock('../lib/useFileUpload', () => ({ useFileUpload: jest.fn() }))

const mockedUseFileUpload = useFileUpload as jest.MockedFunction<typeof useFileUpload>

const PICK_LABEL = 'Выбрать обложку'
const SEARCH_LABEL = 'Поиск обложек по названию'
const UPLOAD_LABEL = 'Загрузить изображение'
const REMOVE_LABEL = 'Убрать обложку'
const REMOVED_SEARCH_LABEL = 'Найти обложку'
const COVER_LABEL = 'Пасха 2026'
const COVER_URL = 'https://cdn.test/cover.png'
const UPLOADED_URL = 'https://cdn.test/uploaded.png'

const idleUpload = {
  error: null,
  isUploading: false,
  pickAndUpload: jest.fn(),
  progress: 0,
}

const renderPicker = (
  props: {
    cover?: APITypes.CoverDto | null
    coverId?: null | string
    onChange?: (change: {
      artwork: string
      cover: APITypes.CoverDto | null
      coverId: null | string
    }) => void
    value?: string
  } = {},
) =>
  renderWithProviders(
    <CoverPicker
      value={props.value ?? ''}
      cover={props.cover ?? null}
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

describe('<CoverPicker>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCoverImageProps.length = 0
    mockedUseFileUpload.mockReturnValue(idleUpload)
    mockFetchCoversPage.mockResolvedValue({ items: [], limit: 30, offset: 0, total: 0 })
  })

  test('opens a pure cover-search modal with the search field focused', async () => {
    const screen = await renderPicker()

    const searchInput = await openSearch(screen)

    expect(searchInput.props.autoFocus).toBe(true)
    expect(screen.queryByRole('tab')).toBeNull()
    expect(screen.queryByLabelText(REMOVED_SEARCH_LABEL)).toBeNull()
  })

  test('keeps the upload button in the field and creates a cover from an uploaded image', async () => {
    const cover = coversMocks.getCoversControllerCreateResponseMock({ id: 'cover-2' })
    mockCreateCover.mockResolvedValue(cover)
    mockedUseFileUpload.mockImplementation((_kind, onUploaded) => ({
      ...idleUpload,
      pickAndUpload: async () => onUploaded({ fileName: 'uploaded.png', fileUrl: UPLOADED_URL }),
    }))
    const onChange = jest.fn()
    const screen = await renderPicker({ onChange })

    await act(async () => {
      fireEvent.press(screen.getByLabelText(UPLOAD_LABEL))
    })

    expect(onChange).toHaveBeenCalledWith({ artwork: UPLOADED_URL, cover, coverId: 'cover-2' })
    expect(mockCreateCover).toHaveBeenCalledWith({ fileName: 'uploaded.png' })
    expect(screen.queryByLabelText(SEARCH_LABEL)).toBeNull()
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
      cover: null,
      coverId: null,
    })
    expect(mockCreateCover).not.toHaveBeenCalled()
  })

  test('picks an existing cover from search without creating a duplicate', async () => {
    const existing = coversMocks.getCoversControllerCreateResponseMock({
      fileUrl: 'https://cdn.test/existing.png',
      id: 'existing-1',
      label: COVER_LABEL,
    })
    mockFetchCoversPage.mockResolvedValue({ items: [existing], limit: 30, offset: 0, total: 1 })
    const onChange = jest.fn()
    const screen = await renderPicker({ onChange })

    await openSearch(screen)
    // Async queries are awaited OUTSIDE act: RNTL's `findBy*` disables
    // IS_REACT_ACT_ENVIRONMENT for its whole run, so awaiting it inside an act
    // scope leaves React's act queue open while the flag is off.
    const coverOption = await screen.findByLabelText(COVER_LABEL)
    await act(async () => {
      fireEvent.press(coverOption)
    })

    expect(onChange).toHaveBeenCalledWith({
      artwork: existing.fileUrl,
      cover: existing,
      coverId: existing.id,
    })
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

  test('paints the attached cover BlurHash in the preview', async () => {
    const cover = coversMocks.getCoversControllerCreateResponseMock({
      blurhash: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj',
      imageHeight: 800,
      imageWidth: 600,
    })

    await renderPicker({ cover, coverId: cover.id, value: cover.fileUrl })

    expect(mockCoverImageProps[0]).toEqual(
      expect.objectContaining({
        blurhash: cover.blurhash,
        imageHeight: 800,
        imageWidth: 600,
      }),
    )
  })

  test('keeps the skeleton for a manual artwork URL without a cover', async () => {
    await renderPicker({ value: COVER_URL })

    expect(mockCoverImageProps[0].blurhash).toBeUndefined()
    expect(mockCoverImageProps[0].imageWidth).toBeUndefined()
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

    expect(onChange).toHaveBeenCalledWith({ artwork: COVER_URL, cover: null, coverId: null })
  })

  test('hides the remove overlay when no cover is attached', async () => {
    const screen = await renderPicker({ value: COVER_URL })

    expect(screen.queryByLabelText(REMOVE_LABEL)).toBeNull()
  })

  test('does not close the search modal from a backdrop tap, the header X closes it', async () => {
    const screen = await renderPicker()

    await openSearch(screen)

    await act(async () => {
      fireEvent.press(screen.getByTestId('modal-backdrop'))
    })
    expect(screen.getByLabelText(SEARCH_LABEL)).toBeTruthy()

    await act(async () => {
      fireEvent.press(screen.getByLabelText('Закрыть'))
    })
    expect(screen.queryByLabelText(SEARCH_LABEL)).toBeNull()
  })

  test('Escape on web closes the search modal', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const screen = await renderPicker()

      await openSearch(screen)

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(screen.queryByLabelText(SEARCH_LABEL)).toBeNull()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })
})
