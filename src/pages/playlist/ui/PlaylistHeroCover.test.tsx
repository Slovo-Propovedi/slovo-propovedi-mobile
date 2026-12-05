import { render } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { withAlpha } from 'shared/ui/theme'
import { HERO_GRADIENT_FADE_HEIGHT } from '../lib/heroGradient'
import { PlaylistHeroCover } from './PlaylistHeroCover'

const mockCoverProps: { blurRadius?: number; uri?: null | string }[] = []
const mockFadeProps: { colors?: string[]; style?: object }[] = []

jest.mock('shared/ui', () => {
  const { View: MockView } = jest.requireActual('react-native')

  return {
    CoverImage: (props: { blurRadius?: number; uri?: null | string }) => {
      mockCoverProps.push(props)

      return <MockView testID='cover' />
    },
  }
})

jest.mock('expo-linear-gradient', () => {
  const { View: MockView } = jest.requireActual('react-native')

  return {
    LinearGradient: (props: { colors?: string[]; style?: object }) => {
      mockFadeProps.push(props)

      return <MockView testID='hero-fade' />
    },
  }
})

const BOTTOM_COLOR = '#abcdef'

const renderCover = (artwork: null | string | undefined = 'art') =>
  render(
    <PlaylistHeroCover
      height={300}
      artwork={artwork}
      reserveHeight={40}
      bottomColor={BOTTOM_COLOR}
    />,
  )

describe('<PlaylistHeroCover>', () => {
  beforeEach(() => {
    mockCoverProps.length = 0
    mockFadeProps.length = 0
  })

  test('renders the artwork through one natively blurred cover image', async () => {
    const { getAllByTestId } = await renderCover()

    expect(mockCoverProps).toHaveLength(1)
    expect(mockCoverProps[0]).toMatchObject({ blurRadius: 24, uri: 'art' })
    expect(getAllByTestId('cover')).toHaveLength(1)
  })

  test('blurs the fallback artwork through the same pipeline', async () => {
    await renderCover(null)

    expect(mockCoverProps).toHaveLength(1)
    expect(mockCoverProps[0]).toMatchObject({ blurRadius: 24, uri: null })
  })

  test('keeps the pull reserve crop geometry', async () => {
    const { toJSON } = await renderCover()
    const root = toJSON()

    if (!root || Array.isArray(root)) throw new Error('expected a single cover root')

    expect(StyleSheet.flatten(root.props.style)).toMatchObject({
      height: 340,
      marginTop: -40,
      overflow: 'hidden',
    })
  })

  test('paints the fade band inside the frame, above the artwork, ending at the seam', async () => {
    const { getAllByTestId, toJSON } = await renderCover()
    const root = toJSON()

    if (!root || Array.isArray(root)) throw new Error('expected a single cover root')

    expect(mockFadeProps).toHaveLength(1)
    expect(mockFadeProps[0].colors).toEqual([withAlpha(BOTTOM_COLOR, 0), BOTTOM_COLOR])
    expect(StyleSheet.flatten(mockFadeProps[0].style)).toMatchObject({
      bottom: 0,
      height: HERO_GRADIENT_FADE_HEIGHT,
      position: 'absolute',
    })
    // The band is the last child of the clipping frame, so it paints above the
    // image and its bottom edge coincides with the cover seam.
    expect(root.children).toHaveLength(2)
    expect(getAllByTestId('cover')).toHaveLength(1)
    expect(getAllByTestId('hero-fade')).toHaveLength(1)
  })
})
