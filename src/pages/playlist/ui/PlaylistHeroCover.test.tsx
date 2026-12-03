import { render } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { PlaylistHeroCover } from './PlaylistHeroCover'

const mockCoverProps: { blurRadius?: number; uri?: null | string }[] = []

jest.mock('shared/ui', () => {
  const { View: MockView } = jest.requireActual('react-native')

  return {
    CoverImage: (props: { blurRadius?: number; uri?: null | string }) => {
      mockCoverProps.push(props)

      return <MockView testID='cover' />
    },
  }
})

const renderCover = (artwork: null | string | undefined = 'art') =>
  render(<PlaylistHeroCover height={300} artwork={artwork} reserveHeight={40} />)

describe('<PlaylistHeroCover>', () => {
  beforeEach(() => {
    mockCoverProps.length = 0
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
})
