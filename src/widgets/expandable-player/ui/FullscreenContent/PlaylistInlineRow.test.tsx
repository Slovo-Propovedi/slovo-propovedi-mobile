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
  test('cancels the default row margin so the cover lands on the shared gutter', async () => {
    await renderRow()

    expect(mockSheetRowProps[0]?.rowGutter).toBe(PLAYLIST_INLINE_ROW_GUTTER)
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
