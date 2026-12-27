import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from '../../mocks/renderWithProviders'
import { currentThemeAtom } from '../theme/model'
import { INDENTS, RADIUSES } from '../theme/themed'
import { resetInitialTvSliderFocus } from './lib/initialSliderFocus'
import { SLIDER_FOCUS_RING_TEST_ID } from './slider-focus-ring'
import { SLIDER_REST_INSET } from './slider-layout.lib'
import { SliderTitle } from './slider-title'

const mockEntypoSpy = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const Actual = jest.requireActual('@expo/vector-icons')
  return {
    ...Actual,
    Entypo: (props: Record<string, unknown>) => {
      mockEntypoSpy(props)
      return <Actual.Entypo {...props} />
    },
  }
})

const TITLE = 'Секция'

const readButtonStyle = () =>
  StyleSheet.flatten(screen.getByRole('button', { name: TITLE }).props.style)

const readTitleTextStyle = () => StyleSheet.flatten(screen.getByTestId('title').props.style)

describe('<SliderTitle/>', () => {
  beforeEach(() => {
    isKeyboardFocusAtom(getSharedTestCtx(), true)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('draws no ring on a touch device before keyboard navigation arms it', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    isKeyboardFocusAtom(getSharedTestCtx(), false)
    await renderWithProviders(<SliderTitle title={TITLE} fontSize={24} />)

    await fireEvent(screen.getByRole('button', { name: TITLE }), 'focus')

    expect(screen.queryByTestId(SLIDER_FOCUS_RING_TEST_ID)).toBeNull()
  })

  test('applies an explicit textColor to the title text and its chevron', async () => {
    mockEntypoSpy.mockClear()
    await renderWithProviders(<SliderTitle title={TITLE} fontSize={24} textColor='#112233' />)

    expect(readTitleTextStyle()).toMatchObject({ color: '#112233' })
    expect(mockEntypoSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: '#112233', name: 'chevron-right' }),
    )
  })

  test('hugs its content on web and keeps the title text on the rest line', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')

    await renderWithProviders(<SliderTitle title={TITLE} fontSize={24} />)

    // The ring outlines the text+chevron rectangle, not the full-width header.
    expect(readButtonStyle()).toMatchObject({
      alignSelf: 'flex-start',
      marginVertical: -INDENTS.lowest,
      paddingHorizontal: INDENTS.low,
      paddingVertical: INDENTS.lowest,
    })
    // Button padding + text inset add up to the original text position.
    expect(readTitleTextStyle()).toMatchObject({
      paddingLeft: SLIDER_REST_INSET - INDENTS.low,
    })
  })

  test('paints the focus ring as an overlay above the title on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    const { ctx } = await renderWithProviders(<SliderTitle title={TITLE} fontSize={24} />)
    const button = screen.getByRole('button', { name: TITLE })

    expect(screen.queryByTestId(SLIDER_FOCUS_RING_TEST_ID)).toBeNull()

    await fireEvent(button, 'focus')

    const ring = screen.getByTestId(SLIDER_FOCUS_RING_TEST_ID)
    // The title glyphs (and the chevron) sit under the overlay: last child plus
    // stacking order keeps the ring on top of them.
    expect(button.children.at(-1)).toBe(ring)
    expect(StyleSheet.flatten(ring.props.style)).toMatchObject({
      borderColor: ctx.get(currentThemeAtom).primary,
      borderRadius: RADIUSES.low,
      borderWidth: 2,
      position: 'absolute',
      zIndex: 1,
    })
  })

  test('keeps the ios title layout untouched and ring-free', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios')
    await renderWithProviders(<SliderTitle title={TITLE} fontSize={24} />)

    expect(screen.getByRole('button', { name: TITLE }).props.style).toBeUndefined()
    expect(readTitleTextStyle()).toMatchObject({ paddingLeft: SLIDER_REST_INSET })

    await fireEvent(screen.getByRole('button', { name: TITLE }), 'focus')
    expect(screen.queryByTestId(SLIDER_FOCUS_RING_TEST_ID)).toBeNull()
  })

  test('paints the focus ring once on native android keyboard focus', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { ctx } = await renderWithProviders(<SliderTitle title={TITLE} fontSize={24} />)
    const button = screen.getByRole('button', { name: TITLE })
    const textBounds = screen.getByTestId('title').parent

    await fireEvent(button, 'focus')

    // The slider owns its ring; the primitive's built-in one stays off, so the
    // overlay is mounted exactly once.
    const rings = screen.getAllByTestId(SLIDER_FOCUS_RING_TEST_ID)
    expect(rings).toHaveLength(1)
    expect(textBounds?.children.at(-1)).toBe(rings[0])
    expect(StyleSheet.flatten(rings[0].props.style)).toMatchObject({
      borderColor: ctx.get(currentThemeAtom).primary,
      borderRadius: RADIUSES.low,
      borderWidth: 2,
    })
  })

  test('wraps the android title ring around the text with padding, not the full row', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderWithProviders(<SliderTitle title={TITLE} fontSize={24} />)
    const button = screen.getByRole('button', { name: TITLE })
    const textBounds = screen.getByTestId('title').parent

    await fireEvent(button, 'focus')

    // The pressable keeps the full-row touch surface; the ring fills a
    // content-hugging bounds view around the title text plus its small padding.
    expect(button.props.style).toBeUndefined()
    expect(StyleSheet.flatten(textBounds?.props.style)).toMatchObject({
      alignSelf: 'flex-start',
      marginBottom: INDENTS.middle,
      marginLeft: SLIDER_REST_INSET - INDENTS.low,
      paddingHorizontal: INDENTS.low,
    })
    expect(StyleSheet.flatten(textBounds?.props.style).width).toBeUndefined()
    expect(textBounds?.children.at(-1)).toBe(screen.getByTestId(SLIDER_FOCUS_RING_TEST_ID))
    expect(
      StyleSheet.flatten(screen.getByTestId(SLIDER_FOCUS_RING_TEST_ID).props.style),
    ).toMatchObject({
      bottom: 0,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    })
    // The rest inset moved from the Text to the bounds view: the text keeps its
    // pixel position and the spacing below it.
    expect(readTitleTextStyle()).toMatchObject({ paddingBottom: 0, paddingLeft: 0 })
  })
})

describe('<SliderTitle/> initial tv focus', () => {
  beforeEach(() => {
    resetInitialTvSliderFocus()
    jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('the first header claims native focus on a TV cold start and spends it on focus', async () => {
    jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    await renderWithProviders(
      <>
        <SliderTitle fontSize={24} title='Первая' />
        <SliderTitle fontSize={24} title='Вторая' />
      </>,
    )
    const first = screen.getByRole('button', { name: 'Первая' })
    const second = screen.getByRole('button', { name: 'Вторая' })

    expect(first.props.focusable).toBe(true)
    expect(first.props.hasTVPreferredFocus).toBe(true)
    expect(second.props.hasTVPreferredFocus).not.toBe(true)

    await act(async () => {
      fireEvent(first, 'focus')
    })

    expect(screen.getByRole('button', { name: 'Первая' }).props.hasTVPreferredFocus).toBe(false)
  })

  test('never requests native focus off a TV build', async () => {
    await renderWithProviders(<SliderTitle title={TITLE} fontSize={24} />)
    const button = screen.getByRole('button', { name: TITLE })

    expect(button.props.focusable).toBe(false)
    expect(button.props.hasTVPreferredFocus).not.toBe(true)
  })

  test('never claims autofocus on desktop web (fine pointer) or touch platforms', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    const { unmount } = await renderWithProviders(<SliderTitle title={TITLE} fontSize={24} />)

    expect(screen.getByRole('button', { name: TITLE }).props.hasTVPreferredFocus).not.toBe(true)
    await unmount()

    resetInitialTvSliderFocus()
    jest.replaceProperty(Platform, 'OS', 'ios')
    await renderWithProviders(<SliderTitle title={TITLE} fontSize={24} />)

    expect(screen.getByRole('button', { name: TITLE }).props.hasTVPreferredFocus).not.toBe(true)
  })
})
