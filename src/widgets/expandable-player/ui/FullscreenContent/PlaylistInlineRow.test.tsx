import { render, screen } from '@testing-library/react-native'
import { StyleSheet, type ViewStyle } from 'react-native'
import { type AnimatedStyle } from 'react-native-reanimated'
import { PlaylistInlineRow } from './PlaylistInlineRow'
import { playlistInlineRowStyle } from './PlaylistInlineView.styles'

const mockSheetRowProps: Array<{
  isAudioPlaying?: boolean
  isPlaying?: boolean
  rowGutter?: number
  style?: unknown
  title: string
}> = []

jest.mock('../PlaylistBottomSheet/PlaylistSheetRow', () => {
  const { createElement } = jest.requireActual('react')
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    PlaylistSheetRow: (props: {
      isAudioPlaying?: boolean
      isPlaying?: boolean
      rowGutter?: number
      style?: unknown
      title: string
    }) => {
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
      cacheTrigger={0}
      cover={undefined}
      onPress={jest.fn()}
      enterStyle={enterStyle}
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

    // The full-bleed shell owns the row box; the inline queue zeroes the inner
    // padding and the gutter so the cover stays on the shared gutter while the
    // row box matches the scroll viewport (the clip cut an overflowing ring).
    expect(mockSheetRowProps[0]?.style).toBe(playlistInlineRowStyle)
    expect(playlistInlineRowStyle).toEqual({ paddingHorizontal: 0 })
    expect(mockSheetRowProps[0]?.rowGutter).toBe(0)
  })

  test('carries the queue enter pose on the outer wrapper', async () => {
    await renderRow({ enterStyle: ENTER_STYLE })

    const enterWrapper = screen.getByText('Sermon').parent

    expect(StyleSheet.flatten(enterWrapper?.props.style)).toEqual(
      expect.objectContaining({ opacity: 0.5 }),
    )
  })

  test('does not mark any row as playing: the current sermon is not in the queue', async () => {
    await renderRow()

    expect(mockSheetRowProps[0]).not.toHaveProperty('isPlaying')
    expect(mockSheetRowProps[0]).not.toHaveProperty('isAudioPlaying')
  })

  test('is plain scroll content: no opacity wrapper, the native list owns the position', async () => {
    await renderRow()

    const rowWrapper = screen.getByText('Sermon')?.parent

    // The sheet row sits directly in the enter wrapper; the old per-row fade
    // wrapper (a second animated view) is gone, so the row cannot dissolve.
    expect(StyleSheet.flatten(rowWrapper?.props.style)?.opacity).toBeUndefined()
  })
})
