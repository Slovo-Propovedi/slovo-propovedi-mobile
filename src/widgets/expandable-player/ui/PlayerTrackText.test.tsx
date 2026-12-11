import { type StyleProp, StyleSheet, type TextStyle } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { FONT_SIZES, LightTheme } from 'shared/ui/theme'
import { PlayerTrackText } from './PlayerTrackText'

const TITLE = 'Тестовая проповедь'
const SUBTITLE = 'Плейлист'

const mockMovingTextProps: Array<{
  autoStart?: boolean
  centerWhenStatic?: boolean
  fadeEdge?: boolean
  followCycle?: unknown
  publishCycle?: unknown
  style?: StyleProp<TextStyle>
  text: string
}> = []

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { Text } = jest.requireActual('react-native')

  return {
    ...actual,
    MovingText: (props: (typeof mockMovingTextProps)[number]) => {
      mockMovingTextProps.push(props)

      return <Text style={props.style}>{props.text}</Text>
    },
  }
})

const titleProps = () => mockMovingTextProps.find(props => props.text === TITLE)
const subtitleProps = () => mockMovingTextProps.find(props => props.text === SUBTITLE)

const renderBlock = (fontSize?: number, centerWhenStatic?: boolean) =>
  renderWithProviders(
    <PlayerTrackText
      title={TITLE}
      subtitle={SUBTITLE}
      fontSize={fontSize}
      titleColor={LightTheme.text}
      centerWhenStatic={centerWhenStatic}
      subtitleColor={LightTheme.textMuted}
    />,
  )

beforeEach(() => {
  mockMovingTextProps.length = 0
})

describe('<PlayerTrackText> sizing', () => {
  test('renders both lines at the block size', async () => {
    await renderBlock(FONT_SIZES.xl)

    const titleStyle = StyleSheet.flatten(titleProps()?.style)
    const subtitleStyle = StyleSheet.flatten(subtitleProps()?.style)

    expect(titleStyle?.fontSize).toBe(FONT_SIZES.xl)
    expect(subtitleStyle?.fontSize).toBe(FONT_SIZES.xl)
  })

  test('defaults to the shared player text size', async () => {
    await renderBlock()

    expect(StyleSheet.flatten(titleProps()?.style)?.fontSize).toBe(FONT_SIZES.lg)
  })

  test('lets the block grow to the natural two-line height instead of capping it', async () => {
    const { getByText } = await renderBlock(FONT_SIZES.xxl)

    // The host centres the block; the block itself must not shrink to a
    // flex-basis of 0 or clip its bottom line with a shared overflow cap.
    const container = getByText(TITLE).parent
    const style = StyleSheet.flatten(container?.props.style)

    expect(style?.flex).toBeUndefined()
    expect(style?.height).toBeUndefined()
    expect(style?.overflow).not.toBe('hidden')
  })
})

describe('<PlayerTrackText> marquee', () => {
  test('publishes the title cycle and slaves the subtitle to it', async () => {
    await renderBlock()

    const title = titleProps()
    const subtitle = subtitleProps()

    expect(title).toMatchObject({ autoStart: true, fadeEdge: true })
    expect(title?.publishCycle).toBeDefined()
    expect(subtitle).toMatchObject({ fadeEdge: true })
    expect(subtitle?.autoStart).toBeUndefined()
    expect(subtitle?.followCycle).toBe(title?.publishCycle)
  })

  test('left-aligns both lines', async () => {
    await renderBlock()

    expect(titleProps()?.centerWhenStatic).toBeUndefined()
    expect(subtitleProps()?.centerWhenStatic).toBeUndefined()
  })

  test('forwards the optional static centering to both lines', async () => {
    await renderBlock(undefined, true)

    expect(titleProps()?.centerWhenStatic).toBe(true)
    expect(subtitleProps()?.centerWhenStatic).toBe(true)
  })
})
