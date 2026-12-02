import { render } from '@testing-library/react-native'
import { PlaylistHeroCover } from './PlaylistHeroCover'

const mockBlurProps: { intensity?: number; tint?: string }[] = []

jest.mock('expo-blur', () => {
  const { View: MockView } = jest.requireActual('react-native')

  return {
    BlurTargetView: MockView,
    BlurView: (props: { intensity?: number; tint?: string }) => {
      mockBlurProps.push(props)

      return <MockView testID='blur-view' />
    },
  }
})

jest.mock('shared/ui', () => {
  const { View: MockView } = jest.requireActual('react-native')

  return {
    CoverImage: () => <MockView />,
    DarkScrim: () => <MockView testID='dark-scrim' />,
  }
})

const renderCover = () =>
  render(<PlaylistHeroCover height={300} artwork='art' reserveHeight={40} />)

describe('<PlaylistHeroCover>', () => {
  beforeEach(() => {
    mockBlurProps.length = 0
  })

  test('keeps the blur but moves the darkening to the shared scrim', async () => {
    const { getAllByTestId } = await renderCover()

    expect(mockBlurProps).toHaveLength(1)
    expect(mockBlurProps[0].tint).toBe('default')
    expect(mockBlurProps[0].intensity).toBe(70)
    expect(getAllByTestId('dark-scrim')).toHaveLength(1)
  })
})
