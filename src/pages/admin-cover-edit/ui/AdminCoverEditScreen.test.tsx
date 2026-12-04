import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import {
  cachedCoversAtom,
  coverHandoffAtom,
  rememberCoverHandoff,
  writeCachedCover,
} from 'entities/cover'
import { coversMocks } from 'shared/api/generated'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { AdminCoverEditScreen } from './AdminCoverEditScreen'

const SAMPLING_CONFIRM_LABEL = 'sampling-confirm'
const PRIMARY_PIPETTE = 'Пипетка: Основной цвет'
const BOTTOM_PIPETTE = 'Пипетка: Цвет нижней полосы'
const PRIMARY_HEX_LABEL = 'HEX: Основной цвет'
const BOTTOM_HEX_LABEL = 'HEX: Цвет нижней полосы'
const REGENERATE_PRIMARY_LABEL = 'Перегенерировать основной цвет'
const REGENERATE_BOTTOM_LABEL = 'Перегенерировать нижний цвет'
const REGENERATE_BLURHASH_LABEL = 'Перегенерировать блюрхеш'
const COMPONENTS = { linear: true, x: 3, y: 2 }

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

const mockFindOne = jest.fn()
const mockUpdate = jest.fn()
const mockRecalculate = jest.fn()
const mockUpload = jest.fn()
const mockPickDocument = jest.fn()
const mockBack = jest.fn()
const mockPush = jest.fn()
const mockPrepare = jest.fn()

jest.mock('shared/api', () => ({
  coversApi: {
    getCovers: () => ({
      coversControllerFindOne: (...args: unknown[]) => mockFindOne(...args),
      coversControllerRecalculate: (...args: unknown[]) => mockRecalculate(...args),
      coversControllerUpdate: (...args: unknown[]) => mockUpdate(...args),
    }),
  },
  uploadSermonFile: (...args: unknown[]) => mockUpload(...args),
}))

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: (...args: unknown[]) => mockPickDocument(...args),
}))

jest.mock('../lib/useEyedropper', () => ({
  useEyedropper: () => ({
    buffer: {},
    isLoading: false,
    prepare: (...args: unknown[]) => mockPrepare(...args),
    sample: async () => '#abcdef',
  }),
}))

jest.mock('./CoverPreview', () => {
  const { Pressable } = jest.requireActual('react-native')

  return {
    CoverPreview: ({
      onChangeImage,
      onImageSize,
      onOpenViewer,
    }: {
      onChangeImage: () => void
      onImageSize: (size: { height: number; width: number }) => void
      onOpenViewer: () => void
    }) => (
      <>
        <Pressable onPress={onChangeImage} accessibilityLabel='preview-change' />
        <Pressable onPress={onOpenViewer} accessibilityLabel='preview-open' />
        <Pressable
          accessibilityLabel='preview-size'
          onPress={() => onImageSize({ height: 100, width: 200 })}
        />
      </>
    ),
  }
})

jest.mock('./CoverSamplingOverlay', () => {
  const { Pressable, Text } = jest.requireActual('react-native')

  return {
    CoverSamplingOverlay: ({
      initialColor,
      onClose,
      onConfirm,
    }: {
      initialColor: string
      onClose: () => void
      onConfirm: (color: string) => void
    }) => (
      <>
        <Text>{`SAMPLING_INITIAL:${initialColor}`}</Text>
        <Pressable onPress={onClose} accessibilityLabel='sampling-close' />
        <Pressable
          onPress={() => onConfirm('#abcdef')}
          accessibilityLabel={SAMPLING_CONFIRM_LABEL}
        />
      </>
    ),
  }
})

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
    useLocalSearchParams: () => ({ id: 'cover-1' }),
    useRouter: () => ({ back: mockBack, push: mockPush }),
  }
})

const BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'
const NEW_FILE_NAME = 'new.jpg'
const NEW_FILE_URL = 'https://cdn.test/new.jpg'
const NEW_PICK = {
  assets: [{ mimeType: 'image/jpeg', name: NEW_FILE_NAME, size: 10, uri: 'file://new.jpg' }],
  canceled: false,
}

const buildCover = (overrides: Record<string, unknown> = {}) =>
  coversMocks.getCoversControllerCreateResponseMock({
    blurhash: BLURHASH,
    bottomColor: '#445566',
    fileName: 'cover.jpg',
    fileUrl: 'https://cdn.test/cover.jpg',
    id: 'cover-1',
    label: null,
    primaryColor: '#112233',
    ...overrides,
  })

const DEFAULT_FILE_NAME = 'cover.jpg'

const renderScreen = async () => {
  await renderWithProviders(<AdminCoverEditScreen />)
  await screen.findByText(DEFAULT_FILE_NAME)
}

const LABEL_INPUT = 'Название обложки'
const SAVE_LABEL = 'Сохранить'
const SKELETON_PREVIEW_TEST_ID = 'cover-edit-skeleton-preview'

const makeDeferred = () => {
  let resolve!: (value: ReturnType<typeof buildCover>) => void
  const promise = new Promise<ReturnType<typeof buildCover>>(next => {
    resolve = next
  })

  return { promise, resolve }
}

describe('<AdminCoverEditScreen>', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    mockPrepare.mockResolvedValue({})
    // Pending write-backs from the previous test must settle before the cache is
    // cleared again, or they would seed the next render behind its back.
    await AsyncStorage.clear()
    await new Promise(resolve => setTimeout(resolve, 0))
    await AsyncStorage.clear()
    const ctx = getSharedTestCtx()
    cachedCoversAtom(ctx, {})
    coverHandoffAtom(ctx, {})
  })

  test('loads the cover by id and renders server colors', async () => {
    mockFindOne.mockResolvedValue(buildCover())

    await renderScreen()

    expect(mockFindOne).toHaveBeenCalledWith('cover-1')
    expect(screen.getByLabelText(PRIMARY_HEX_LABEL).props.value).toBe('112233')
    expect(screen.getByLabelText(BOTTOM_HEX_LABEL).props.value).toBe('445566')
  })

  test('shows the original image dimensions under the file name', async () => {
    mockFindOne.mockResolvedValue(buildCover({ imageHeight: 768, imageWidth: 1024 }))

    await renderScreen()

    expect(screen.getByText('1024 × 768')).toBeTruthy()
  })

  test('regenerating each field keeps only that pending value, then saves all of them', async () => {
    const recalculated = buildCover({
      blurhash: 'LKO2?U%2Tw=w]~RBVZRi};RPxuwH',
      bottomColor: '#bbbbbb',
      primaryColor: '#aaaaaa',
    })
    mockFindOne.mockResolvedValue(buildCover())
    mockRecalculate.mockResolvedValue(recalculated)
    mockUpdate.mockResolvedValue(recalculated)

    await renderScreen()
    await fireEvent.press(screen.getByLabelText(REGENERATE_PRIMARY_LABEL))

    await waitFor(() => expect(screen.getByLabelText(PRIMARY_HEX_LABEL).props.value).toBe('aaaaaa'))
    expect(screen.getByLabelText(BOTTOM_HEX_LABEL).props.value).toBe('445566')
    expect(mockUpdate).not.toHaveBeenCalled()

    await fireEvent.press(screen.getByLabelText(REGENERATE_BOTTOM_LABEL))
    await waitFor(() => expect(screen.getByLabelText(BOTTOM_HEX_LABEL).props.value).toBe('bbbbbb'))

    await fireEvent.press(screen.getByLabelText(REGENERATE_BLURHASH_LABEL))
    expect(await screen.findByText(/Новый BlurHash не сохранён/)).toBeTruthy()
    expect(mockRecalculate).toHaveBeenCalledWith('cover-1', {
      blurhashComponents: COMPONENTS,
    })

    await fireEvent.press(screen.getByLabelText(SAVE_LABEL))

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith('cover-1', {
        blurhash: recalculated.blurhash,
        bottomColor: '#bbbbbb',
        primaryColor: '#aaaaaa',
      }),
    )
    await waitFor(() => expect(mockBack).toHaveBeenCalled())
  })

  test('a regenerated color alone leaves the blurhash out of the patch', async () => {
    const recalculated = buildCover({ primaryColor: '#aaaaaa' })
    mockFindOne.mockResolvedValue(buildCover())
    mockRecalculate.mockResolvedValue(recalculated)
    mockUpdate.mockResolvedValue(recalculated)

    await renderScreen()
    await fireEvent.press(screen.getByLabelText(REGENERATE_PRIMARY_LABEL))
    await waitFor(() => expect(screen.getByLabelText(PRIMARY_HEX_LABEL).props.value).toBe('aaaaaa'))

    await fireEvent.press(screen.getByLabelText(SAVE_LABEL))

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith('cover-1', {
        bottomColor: '#445566',
        primaryColor: '#aaaaaa',
      }),
    )
  })

  test('spins only the field whose regeneration is pending', async () => {
    mockFindOne.mockResolvedValue(buildCover())
    let resolveRecalculate: (value: unknown) => void = () => {}
    mockRecalculate.mockImplementation(
      () =>
        new Promise(resolve => {
          resolveRecalculate = resolve
        }),
    )

    await renderScreen()
    await fireEvent.press(screen.getByLabelText(REGENERATE_PRIMARY_LABEL))

    expect(screen.getByLabelText(REGENERATE_PRIMARY_LABEL)).toBeDisabled()
    expect(screen.getByLabelText(REGENERATE_BOTTOM_LABEL)).not.toBeDisabled()
    expect(screen.getByLabelText(REGENERATE_BLURHASH_LABEL)).not.toBeDisabled()

    await act(async () => {
      resolveRecalculate(buildCover({ primaryColor: '#aaaaaa' }))
    })

    expect(screen.getByLabelText(REGENERATE_PRIMARY_LABEL)).not.toBeDisabled()
    expect(screen.getByLabelText(REGENERATE_BOTTOM_LABEL)).not.toBeDisabled()
    expect(screen.getByLabelText(REGENERATE_BLURHASH_LABEL)).not.toBeDisabled()
  })

  test('saving a manually edited color omits the blurhash', async () => {
    const cover = buildCover()
    mockFindOne.mockResolvedValue(cover)
    mockUpdate.mockResolvedValue(cover)

    await renderScreen()
    const input = await screen.findByLabelText('HEX: Основной цвет')
    await fireEvent.changeText(input, '000000')
    await fireEvent(input, 'blur')
    await fireEvent.press(screen.getByLabelText(SAVE_LABEL))

    await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1))
    const body = mockUpdate.mock.calls[0][1] as Record<string, unknown>
    expect(body).toEqual({ bottomColor: '#445566', primaryColor: '#000000' })
    expect(body).not.toHaveProperty('blurhash')
  })

  test('changing the image patches the file name and re-seeds from the response', async () => {
    const updated = buildCover({ fileName: NEW_FILE_NAME, fileUrl: NEW_FILE_URL })
    mockFindOne.mockResolvedValue(buildCover())
    mockPickDocument.mockResolvedValue(NEW_PICK)
    mockUpload.mockResolvedValue({ fileName: NEW_FILE_NAME, fileUrl: NEW_FILE_URL })
    mockUpdate.mockResolvedValue(updated)

    await renderScreen()
    await fireEvent.press(screen.getByLabelText('preview-change'))

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith('cover-1', { fileName: NEW_FILE_NAME }),
    )
    expect(await screen.findByText(NEW_FILE_NAME)).toBeTruthy()
  })

  test('changing the image exits eyedropper sampling', async () => {
    const updated = buildCover({ fileName: NEW_FILE_NAME, fileUrl: NEW_FILE_URL })
    mockFindOne.mockResolvedValue(buildCover())
    mockPickDocument.mockResolvedValue(NEW_PICK)
    mockUpload.mockResolvedValue({ fileName: NEW_FILE_NAME, fileUrl: NEW_FILE_URL })
    mockUpdate.mockResolvedValue(updated)

    await renderScreen()
    await fireEvent.press(screen.getByLabelText(PRIMARY_PIPETTE))
    await screen.findByLabelText(SAMPLING_CONFIRM_LABEL)

    await fireEvent.press(screen.getByLabelText('preview-change'))
    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith('cover-1', { fileName: NEW_FILE_NAME }),
    )

    expect(screen.queryByLabelText(SAMPLING_CONFIRM_LABEL)).toBeNull()
  })

  test('a sampling confirm writes the active row color', async () => {
    const cover = buildCover()
    mockFindOne.mockResolvedValue(cover)
    mockUpdate.mockResolvedValue(cover)

    await renderScreen()
    await fireEvent.press(screen.getByLabelText(PRIMARY_PIPETTE))
    await screen.findByLabelText(SAMPLING_CONFIRM_LABEL)
    await fireEvent.press(screen.getByLabelText(SAMPLING_CONFIRM_LABEL))
    await fireEvent.press(screen.getByLabelText(SAVE_LABEL))

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith('cover-1', {
        bottomColor: '#445566',
        primaryColor: '#abcdef',
      }),
    )
  })

  test('spins only the primary pipette while the primary color prepares', async () => {
    mockFindOne.mockResolvedValue(buildCover())
    let resolvePrepare: (value: unknown) => void = () => {}
    mockPrepare.mockImplementation(
      () =>
        new Promise(resolve => {
          resolvePrepare = resolve
        }),
    )

    await renderScreen()
    await fireEvent.press(screen.getByLabelText(PRIMARY_PIPETTE))

    expect(screen.getByLabelText(PRIMARY_PIPETTE)).toBeDisabled()
    expect(screen.getByLabelText(BOTTOM_PIPETTE)).not.toBeDisabled()

    await act(async () => {
      resolvePrepare({})
    })
  })

  test('spins only the bottom pipette while the bottom color prepares', async () => {
    mockFindOne.mockResolvedValue(buildCover())
    let resolvePrepare: (value: unknown) => void = () => {}
    mockPrepare.mockImplementation(
      () =>
        new Promise(resolve => {
          resolvePrepare = resolve
        }),
    )

    await renderScreen()
    await fireEvent.press(screen.getByLabelText(BOTTOM_PIPETTE))

    expect(screen.getByLabelText(BOTTOM_PIPETTE)).toBeDisabled()
    expect(screen.getByLabelText(PRIMARY_PIPETTE)).not.toBeDisabled()

    await act(async () => {
      resolvePrepare({})
    })
  })

  test('trims an edited label and sends it in the PATCH body', async () => {
    const cover = buildCover()
    const updated = buildCover({ label: 'Пасха' })
    mockFindOne.mockResolvedValue(cover)
    mockUpdate.mockResolvedValue(updated)

    await renderScreen()
    await fireEvent.changeText(screen.getByLabelText(LABEL_INPUT), '  Пасха  ')
    await fireEvent.press(screen.getByLabelText(SAVE_LABEL))

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith('cover-1', {
        bottomColor: '#445566',
        label: 'Пасха',
        primaryColor: '#112233',
      }),
    )
  })

  test('clears an emptied label to null on save', async () => {
    const cover = buildCover({ label: 'Старое название' })
    mockFindOne.mockResolvedValue(cover)
    mockUpdate.mockResolvedValue(buildCover({ label: null }))

    await renderScreen()
    await fireEvent.changeText(screen.getByLabelText(LABEL_INPUT), '   ')
    await fireEvent.press(screen.getByLabelText(SAVE_LABEL))

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith('cover-1', {
        bottomColor: '#445566',
        label: null,
        primaryColor: '#112233',
      }),
    )
  })

  test('groups colors and blurhash into separate headed islands', async () => {
    mockFindOne.mockResolvedValue(buildCover())

    await renderScreen()

    expect(screen.getByText('Цвета')).toBeTruthy()
    expect(screen.getByText('Блюрхеш')).toBeTruthy()
  })

  test('renders the handoff instantly with fields locked until the fresh fetch lands', async () => {
    const handoff = buildCover({ fileName: 'handoff.jpg' })
    rememberCoverHandoff(getSharedTestCtx(), handoff)
    mockFindOne.mockReturnValue(new Promise(() => {}))

    await renderWithProviders(<AdminCoverEditScreen />)

    expect(await screen.findByText('handoff.jpg')).toBeTruthy()
    expect(screen.queryByTestId(SKELETON_PREVIEW_TEST_ID)).toBeNull()
    expect(screen.getByLabelText(LABEL_INPUT).props.editable).toBe(false)
    expect(screen.getByLabelText(PRIMARY_HEX_LABEL).props.editable).toBe(false)
    expect(screen.getByLabelText(SAVE_LABEL)).toBeDisabled()
  })

  test('enables the fields and save after the fresh fetch', async () => {
    const cover = buildCover({ fileName: 'fresh.jpg' })
    const deferred = makeDeferred()
    rememberCoverHandoff(getSharedTestCtx(), cover)
    mockFindOne.mockReturnValue(deferred.promise)

    await renderWithProviders(<AdminCoverEditScreen />)
    await screen.findByText('fresh.jpg')
    expect(screen.getByLabelText(LABEL_INPUT).props.editable).toBe(false)

    await act(async () => deferred.resolve(cover))

    await waitFor(() => expect(screen.getByLabelText(LABEL_INPUT).props.editable).toBe(true))
    await fireEvent.changeText(screen.getByLabelText(LABEL_INPUT), 'Новое название')

    expect(screen.getByLabelText(SAVE_LABEL)).not.toBeDisabled()
  })

  test('renders a cold cached snapshot immediately and locks it until fresh', async () => {
    const cached = buildCover({ fileName: 'cached.jpg' })
    const ctx = getSharedTestCtx()
    await writeCachedCover(ctx, cached)
    // Cold deep link: the storage snapshot exists, the warm atom does not.
    cachedCoversAtom(ctx, {})
    mockFindOne.mockReturnValue(new Promise(() => {}))

    await renderWithProviders(<AdminCoverEditScreen />)

    expect(await screen.findByText('cached.jpg')).toBeTruthy()
    expect(screen.queryByTestId(SKELETON_PREVIEW_TEST_ID)).toBeNull()
    expect(screen.getByLabelText(LABEL_INPUT).props.editable).toBe(false)
  })

  test('keeps cached content visible but locked when the fresh fetch fails', async () => {
    const cached = buildCover({ fileName: 'stale.jpg' })
    await writeCachedCover(getSharedTestCtx(), cached)
    mockFindOne.mockRejectedValue(new Error('network down'))

    await renderWithProviders(<AdminCoverEditScreen />)

    expect(await screen.findByText('stale.jpg')).toBeTruthy()
    await waitFor(() => expect(mockFindOne).toHaveBeenCalled())
    expect(screen.getByLabelText(LABEL_INPUT).props.editable).toBe(false)
    expect(screen.getByLabelText(PRIMARY_HEX_LABEL).props.editable).toBe(false)
    expect(screen.getByLabelText(SAVE_LABEL)).toBeDisabled()
    expect(screen.queryByTestId(SKELETON_PREVIEW_TEST_ID)).toBeNull()
  })

  test('shows the structured skeleton on a deep link until the fresh fetch lands', async () => {
    const deferred = makeDeferred()
    mockFindOne.mockReturnValue(deferred.promise)

    await renderWithProviders(<AdminCoverEditScreen />)

    expect(screen.getByTestId(SKELETON_PREVIEW_TEST_ID)).toBeTruthy()
    expect(screen.queryByText(DEFAULT_FILE_NAME)).toBeNull()

    await act(async () => deferred.resolve(buildCover()))

    await waitFor(() => expect(screen.queryByTestId(SKELETON_PREVIEW_TEST_ID)).toBeNull())
    expect(screen.getByLabelText(LABEL_INPUT).props.editable).toBe(true)
  })

  test('writes a successful fresh fetch to the per-id cache', async () => {
    const cover = buildCover()
    mockFindOne.mockResolvedValue(cover)

    await renderScreen()

    await waitFor(() => expect(getSharedTestCtx().get(cachedCoversAtom)[cover.id]).toEqual(cover))
  })

  test('shows the not-found empty state and forgets the handoff on a 404', async () => {
    const handoff = buildCover({ fileName: 'deleted.jpg' })
    rememberCoverHandoff(getSharedTestCtx(), handoff)
    mockFindOne.mockRejectedValue({ response: { status: 404 } })

    await renderWithProviders(<AdminCoverEditScreen />)

    expect(await screen.findByText('Обложка не найдена')).toBeTruthy()
    expect(screen.queryByText('deleted.jpg')).toBeNull()
    await waitFor(() =>
      expect(getSharedTestCtx().get(coverHandoffAtom)).not.toHaveProperty(handoff.id),
    )
  })
})
