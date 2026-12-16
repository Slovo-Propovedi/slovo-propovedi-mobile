import { render, screen } from '@testing-library/react-native'
import { StyleSheet, type ViewStyle } from 'react-native'
import { type AnimatedStyle } from 'react-native-reanimated'
import { PlaylistInlineRow } from './PlaylistInlineRow'
import { playlistInlineRowStyle } from './PlaylistInlineView.styles'

const mockSheetRowProps: Array<{ rowGutter?: number; style?: unknown; title: string }> = []

jest.mock('../PlaylistBottomSheet/PlaylistSheetRow', () => {
  const { createElement } = jest.requireActual('react')
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    PlaylistSheetRow: (props: { rowGutter?: number; style?: unknown; title: string }) => {
      mockSheetRowProps.push(props)

      return createElement(MockText, null, props.title)
    },
  }
})

const ENTER_STYLE = { opacity: 0.5, transform: [{ translateY: 24 }] } as AnimatedStyle<ViewStyle>

const renderRow = ({
  enterStyle,
  index = 0,
}: {
  enterStyle?: AnimatedStyle<ViewStyle>
  index?: number
} = {}) => {
  mockSheetRowProps.length = 0

  return render(
    <PlaylistInlineRow
      index={index}
      isAudioPlaying
      cacheTrigger={0}
      cover={undefined}
      onPress={jest.fn()}
      enterStyle={enterStyle}
      currentAudioId='sermon-1'
      item={{
        id: 'sermon-1',
        sermon: {
          artist: 'Author',
          artwork: null,
          audioUrl: 'https://example.com/sermon.mp3',
          id: 'sermon-1',
          title: 'Sermon',
        },
        title: 'Sermon',
      }}
    />,
  )
}

describe('<PlaylistInlineRow>', () => {
  test('spans the scroll viewport exactly so the row never overflows its bounds', async () => {
    await renderRow()

    // Zero margin and zero inner padding: the cover stays on the shared gutter
    // while the row box matches the scroll viewport (a negative gutter stretched
    // the row past the scroll edges and the clip cut its focus ring and tint).
    expect(mockSheetRowProps[0]?.style).toBe(playlistInlineRowStyle)
    expect(playlistInlineRowStyle).toEqual({ marginHorizontal: 0, paddingHorizontal: 0 })
    expect(mockSheetRowProps[0]?.rowGutter).toBeUndefined()
  })

  test('carries the queue enter pose on the outer wrapper', async () => {
    await renderRow({ enterStyle: ENTER_STYLE })

    const enterWrapper = screen.getByText('Sermon').parent

    expect(StyleSheet.flatten(enterWrapper?.props.style)).toEqual(
      expect.objectContaining({ opacity: 0.5 }),
    )
  })

  test('is plain scroll content: no opacity wrapper, the native list owns the position', async () => {
    await renderRow()

    const rowWrapper = screen.getByText('Sermon')?.parent

    // The sheet row sits directly in the enter wrapper; the old per-row fade
    // wrapper (a second animated view) is gone, so the row cannot dissolve.
    expect(StyleSheet.flatten(rowWrapper?.props.style)?.opacity).toBeUndefined()
  })
})
