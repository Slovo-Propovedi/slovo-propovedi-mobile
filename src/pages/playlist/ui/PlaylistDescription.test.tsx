import { fireEvent } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { SLIDER_REST_INSET } from 'shared/ui'
import { FONT_SIZES } from 'shared/ui/theme'
import { PlaylistDescription } from './PlaylistDescription'
import { descriptionStyles } from './PlaylistDescription.styles'

const SHOW_FULL_DESCRIPTION_LABEL = 'Показать описание полностью'

jest.mock('expo-linear-gradient', () => {
  const { View } = jest.requireActual('react-native')
  return { LinearGradient: (props: Record<string, unknown>) => <View {...props} /> }
})

const PALETTE = {
  bottomColor: '#123456',
  colors: {
    isDark: true,
    separator: 'rgba(255, 255, 255, 0.2)',
    text: '#ffffff',
    textMuted: 'rgba(255, 255, 255, 0.75)',
  },
  primaryColor: '#123456',
}
const LONG_TEXT = 'Очень длинное описание плейлиста. '.repeat(12)
const SHORT_TEXT = 'Короткое описание'

const fireLayout = async (node: Parameters<typeof fireEvent>[0], height: number) => {
  await fireEvent(node, 'layout', { nativeEvent: { layout: { height } } })
}

const renderDescription = async (text: string) =>
  renderWithProviders(<PlaylistDescription text={text} palette={PALETTE} />)

describe('<PlaylistDescription> typography', () => {
  test('uses the next size token and the slider gutters', () => {
    expect(descriptionStyles.text).toMatchObject({
      fontSize: FONT_SIZES.md,
      lineHeight: FONT_SIZES.md * 1.5,
    })
    expect(descriptionStyles.container.marginTop).toBe(SLIDER_REST_INSET)
  })
})

describe('<PlaylistDescription>', () => {
  test('shows no expander while the text fits two lines', async () => {
    const { getAllByText, queryByLabelText } = await renderDescription(SHORT_TEXT)

    const [visible] = getAllByText(SHORT_TEXT, { includeHiddenElements: true })
    await fireLayout(visible, 42)
    const [, measure] = getAllByText(SHORT_TEXT, { includeHiddenElements: true })
    await fireLayout(measure, 42)

    expect(queryByLabelText(SHOW_FULL_DESCRIPTION_LABEL)).toBeNull()
  })

  test('reveals «ЕЩЁ» when the clamped text is taller than two lines and expands on tap', async () => {
    const { container, getAllByText, getByLabelText, queryByLabelText } =
      await renderDescription(LONG_TEXT)

    const textNodes = getAllByText(LONG_TEXT, { includeHiddenElements: true })
    const visible = textNodes.find(node => node.props.numberOfLines === 2)
    const measure = textNodes.find(node => node.props.numberOfLines === undefined)
    if (!visible || !measure) throw new Error('description text nodes were not rendered')

    await fireLayout(visible, 42)
    await fireLayout(measure, 210)

    expect(getByLabelText(SHOW_FULL_DESCRIPTION_LABEL)).toBeTruthy()
    // The «ЕЩЁ» fade is a horizontal gradient over the dominant background.
    expect(container.queryAll(node => Array.isArray(node.props?.colors))).toHaveLength(1)

    await fireEvent.press(getByLabelText(SHOW_FULL_DESCRIPTION_LABEL))

    expect(queryByLabelText(SHOW_FULL_DESCRIPTION_LABEL)).toBeNull()
    expect(getByLabelText('Свернуть описание')).toBeTruthy()

    await fireEvent.press(getByLabelText('Свернуть описание'))

    expect(getByLabelText(SHOW_FULL_DESCRIPTION_LABEL)).toBeTruthy()
  })

  test('expanded text is no longer line-clamped', async () => {
    const { getAllByText, getByLabelText } = await renderDescription(LONG_TEXT)
    const textNodes = getAllByText(LONG_TEXT, { includeHiddenElements: true })
    const visible = textNodes.find(node => node.props.numberOfLines === 2)
    const measure = textNodes.find(node => node.props.numberOfLines === undefined)
    if (!visible || !measure) throw new Error('description text nodes were not rendered')

    await fireLayout(visible, 42)
    await fireLayout(measure, 210)
    await fireEvent.press(getByLabelText(SHOW_FULL_DESCRIPTION_LABEL))

    const expandedNodes = getAllByText(LONG_TEXT, { includeHiddenElements: true })
    expect(expandedNodes.every(node => node.props.numberOfLines === undefined)).toBe(true)
  })
})
