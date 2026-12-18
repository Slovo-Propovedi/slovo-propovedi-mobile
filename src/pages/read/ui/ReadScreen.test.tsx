import { createCtx } from '@reatom/framework'
import { fireEvent } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { Platform, StyleSheet } from 'react-native'
import { useFeatureFlag } from 'entities/feature-flags'
import { type BookData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks'
import { useBarCollapseOnScroll } from 'shared/ui/layout'
import {
  getNotesForPreachersBooksSlider,
  notesForPreachersBooksSliderAtom,
} from '../model-notesForPreachers'
import {
  getTopicalAndThematicBooksSlider,
  topicalAndThematicBooksSliderAtom,
} from '../model-topicalAndThematic'
import { getVerseByVerseBooksSlider, verseByVerseBooksSliderAtom } from '../model-verseByVerse'
import { ReadScreen } from './ReadScreen'

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: jest.fn() }),
}))

const WIDE_DIMENSIONS = { fontScale: 1, height: 800, width: 1024 }
const COMPACT_DIMENSIONS = { fontScale: 1, height: 390, width: 844 }
const TITLE_ROW_TEST_ID = 'screen-title-row'

const mockUseWindowDimensions = jest.fn(() => WIDE_DIMENSIONS)

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockUseWindowDimensions(),
}))

const mockNavigateToBookReader = jest.fn()
const mockNavigateToBooksList = jest.fn()

jest.mock('entities/feature-flags', () => ({ useFeatureFlag: jest.fn() }))

jest.mock('shared/ui/layout/lib/useBarCollapseOnScroll', () => ({
  useBarCollapseOnScroll: jest.fn(),
}))

jest.mock('features/sermon-search/@x/suspension', () => ({
  useIsBarCollapseSuspended: jest.fn(() => false),
}))

const mockedUseFeatureFlag = useFeatureFlag as jest.MockedFunction<typeof useFeatureFlag>
const mockUseBarCollapseOnScroll = useBarCollapseOnScroll as jest.MockedFunction<
  typeof useBarCollapseOnScroll
>

jest.mock('../lib/useReadNavigation', () => ({
  useReadNavigation: () => ({
    navigateToBookReader: mockNavigateToBookReader,
    navigateToBooksList: mockNavigateToBooksList,
  }),
}))

jest.mock('../model-notesForPreachers', () => {
  const { atom } = jest.requireActual('@reatom/framework')

  return {
    getNotesForPreachersBooksSlider: jest.fn(),
    notesForPreachersBooksSliderAtom: atom([], 'testNotesForPreachersBooksSliderAtom'),
  }
})

jest.mock('../model-verseByVerse', () => {
  const { atom } = jest.requireActual('@reatom/framework')

  return {
    getVerseByVerseBooksSlider: jest.fn(),
    verseByVerseBooksSliderAtom: atom([], 'testVerseByVerseBooksSliderAtom'),
  }
})

jest.mock('../model-topicalAndThematic', () => {
  const { atom } = jest.requireActual('@reatom/framework')

  return {
    getTopicalAndThematicBooksSlider: jest.fn(),
    topicalAndThematicBooksSliderAtom: atom([], 'testTopicalAndThematicBooksSliderAtom'),
  }
})

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { Pressable, Text, View } = jest.requireActual('react-native')

  return {
    ...actual,
    BlurBackdrop: ({ children, routeKey }: { children: ReactNode; routeKey: string }) => (
      <>
        <Text>{`BLUR_TARGET:${routeKey}`}</Text>
        {children}
      </>
    ),
    Slider: ({
      items,
      onPressItem,
      onPressTitle,
      title,
    }: {
      items: Array<{ data: BookData; title?: string }>
      onPressItem?: (data: BookData) => void
      onPressTitle?: () => void
      title?: string
    }) => (
      <View>
        {title ? (
          <Pressable onPress={onPressTitle}>
            <Text>{title}</Text>
          </Pressable>
        ) : null}
        {items.map((item, index) => (
          <Pressable key={index} onPress={() => onPressItem?.(item.data)}>
            <Text>{item.title}</Text>
          </Pressable>
        ))}
      </View>
    ),
    SliderItemSize: { Large: 'large', Middle: 'middle', Small: 'small', XLarge: 'xLarge' },
    SliderItemTextBackgroundStyle: {
      Dark: 'dark',
      DarkBlur: 'darkBlur',
      Transparent: 'transparent',
    },
    SliderItemTransform: { High: 'high', Middle: 'middle', Short: 'short' },
    WhereIsSlideTitleLocated: { On: 'on', Under: 'under' },
  }
})

const NOTES_TITLE = 'Конспекты для проповедников'
const VERSE_TITLE = 'По библии. Стих за стихом'
const TOPICAL_TITLE = 'Актуальные и тематические'

const makeBook = (id: string, title: string): BookData => ({
  artist: 'Test Artist',
  artwork: null,
  id,
  title,
})

describe('<ReadScreen>', () => {
  let mockOnScroll: jest.Mock
  let mockOnContentSizeChange: jest.Mock

  beforeEach(() => {
    jest.clearAllMocks()
    mockedUseFeatureFlag.mockReturnValue(true)
    mockUseWindowDimensions.mockReturnValue(WIDE_DIMENSIONS)
    mockOnScroll = jest.fn()
    mockOnContentSizeChange = jest.fn()
    mockUseBarCollapseOnScroll.mockReturnValue({
      onContentSizeChange: mockOnContentSizeChange,
      onScroll: mockOnScroll,
    })
  })

  test('drives the bar collapse from the tab scroll', async () => {
    const { root } = await renderWithProviders(<ReadScreen />)

    const scrollView = root?.queryAll(i => i.type === 'RCTScrollView', { includeSelf: true })[0]

    await fireEvent.scroll(scrollView as never, {
      nativeEvent: { contentOffset: { x: 0, y: 120 }, contentSize: { height: 900, width: 300 } },
    })
    await fireEvent(scrollView as never, 'contentSizeChange', {
      nativeEvent: { contentSize: { height: 900, width: 300 } },
    })

    expect(mockUseBarCollapseOnScroll).toHaveBeenCalledWith({ isSuspended: false })
    expect(mockOnScroll).toHaveBeenCalledTimes(1)
    expect(mockOnContentSizeChange).toHaveBeenCalledTimes(1)
    expect(scrollView?.props.tabIndex).toBeUndefined()
    expect(StyleSheet.flatten(scrollView?.props.style)?.outlineStyle).toBeUndefined()
  })

  test('renders nothing when the read feature flag is disabled', async () => {
    mockedUseFeatureFlag.mockReturnValue(false)

    const { queryByText } = await renderWithProviders(<ReadScreen />)

    expect(queryByText(NOTES_TITLE)).toBeNull()
    expect(queryByText(VERSE_TITLE)).toBeNull()
    expect(queryByText(TOPICAL_TITLE)).toBeNull()
  })

  test('keeps the page scroll host out of the web tab order and free of a UA outline', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { root } = await renderWithProviders(<ReadScreen />)
      const scrollView = root?.queryAll(i => i.type === 'RCTScrollView', { includeSelf: true })[0]

      expect(scrollView?.props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(scrollView?.props.style)).toMatchObject({
        outlineStyle: 'none',
        paddingBottom: 100,
      })
    } finally {
      restorePlatform.restore()
    }
  })

  test('renders all three slider titles', async () => {
    const ctx = createCtx()
    notesForPreachersBooksSliderAtom(ctx, [makeBook('book-1', 'Книга 1')])
    verseByVerseBooksSliderAtom(ctx, [makeBook('book-2', 'Книга 2')])
    topicalAndThematicBooksSliderAtom(ctx, [makeBook('book-3', 'Книга 3')])

    const { getByText } = await renderWithProviders(<ReadScreen />, { ctx })

    expect(getByText(NOTES_TITLE)).toBeTruthy()
    expect(getByText(VERSE_TITLE)).toBeTruthy()
    expect(getByText(TOPICAL_TITLE)).toBeTruthy()
  })

  test('drops the title row in the wide layout', async () => {
    const { queryByRole, queryByTestId } = await renderWithProviders(<ReadScreen />)

    expect(queryByRole('header', { name: 'Читать' })).toBeNull()
    // The row is not rendered at all: no empty band above the first slider.
    expect(queryByTestId(TITLE_ROW_TEST_ID)).toBeNull()
  })

  test('renders the title row in the compact layout', async () => {
    mockUseWindowDimensions.mockReturnValue(COMPACT_DIMENSIONS)

    const { getByRole, getByTestId } = await renderWithProviders(<ReadScreen />)

    expect(getByRole('header', { name: 'Читать' })).toBeTruthy()
    expect(getByTestId(TITLE_ROW_TEST_ID)).toBeTruthy()
  })

  test('exposes the page content as the /read blur backdrop', async () => {
    const { getByText } = await renderWithProviders(<ReadScreen />)

    expect(getByText('BLUR_TARGET:/read')).toBeTruthy()
  })

  test('fetches books for every slider on mount', async () => {
    await renderWithProviders(<ReadScreen />)

    expect(jest.mocked(getNotesForPreachersBooksSlider)).toHaveBeenCalledTimes(1)
    expect(jest.mocked(getVerseByVerseBooksSlider)).toHaveBeenCalledTimes(1)
    expect(jest.mocked(getTopicalAndThematicBooksSlider)).toHaveBeenCalledTimes(1)
  })

  test('navigates to the book reader when a book is pressed', async () => {
    const book = makeBook('book-1', 'Книга 1')
    const ctx = createCtx()
    notesForPreachersBooksSliderAtom(ctx, [book])

    const { getByText } = await renderWithProviders(<ReadScreen />, { ctx })

    await fireEvent.press(getByText('Книга 1'))

    expect(mockNavigateToBookReader).toHaveBeenCalledWith(book)
  })

  test('navigates to the books list when a slider title is pressed', async () => {
    const book = makeBook('book-1', 'Книга 1')
    const ctx = createCtx()
    notesForPreachersBooksSliderAtom(ctx, [book])

    const { getByText } = await renderWithProviders(<ReadScreen />, { ctx })

    await fireEvent.press(getByText(NOTES_TITLE))

    expect(mockNavigateToBooksList).toHaveBeenCalledWith([book], NOTES_TITLE)
  })
})
