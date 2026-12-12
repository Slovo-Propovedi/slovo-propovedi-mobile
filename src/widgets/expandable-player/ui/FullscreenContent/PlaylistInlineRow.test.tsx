import { render, screen } from '@testing-library/react-native'
import { StyleSheet, type ViewStyle } from 'react-native'
import { type AnimatedStyle } from 'react-native-reanimated'
import { PlaylistInlineRow } from './PlaylistInlineRow'
import { PLAYLIST_INLINE_ROW_GUTTER } from './PlaylistInlineView.styles'

const mockSheetRowProps: Array<{ rowGutter?: number }> = []

jest.mock('../PlaylistBottomSheet/PlaylistSheetRow', () => {
  const { createElement } = jest.requireActual('react')
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    PlaylistSheetRow: (props: { rowGutter?: number; title: string }) => {
      mockSheetRowProps.push(props)

      return createElement(MockText, null, props.title)
    },
  }
})

const ENTER_STYLE = { opacity: 0.5, transform: [{ translateY: 24 }] } as AnimatedStyle<ViewStyle>

const renderRow = (enterStyle?: AnimatedStyle<ViewStyle>) => {
  mockSheetRowProps.length = 0

  return render(
    <PlaylistInlineRow
      index={2}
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
  test('cancels the default row margin so the cover lands on the shared gutter', async () => {
    await renderRow()

    expect(mockSheetRowProps[0]?.rowGutter).toBe(PLAYLIST_INLINE_ROW_GUTTER)
  })

  test('carries the queue enter pose without any scroll-driven fade of its own', async () => {
    await renderRow(ENTER_STYLE)

    const row = screen.getByText('Sermon').parent
    const style = row?.props.style

    expect(StyleSheet.flatten(style)).toEqual(expect.objectContaining({ opacity: 0.5 }))
  })
})
