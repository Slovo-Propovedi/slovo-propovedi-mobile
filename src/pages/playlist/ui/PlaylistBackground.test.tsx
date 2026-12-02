import { render, type RenderResult } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { DARK_SCRIM_COLOR } from 'shared/ui/dark-scrim'
import { PlaylistBackground } from './PlaylistBackground'

const scrimsOf = (container: RenderResult['container']) =>
  container.queryAll(
    node => StyleSheet.flatten(node.props.style)?.backgroundColor === DARK_SCRIM_COLOR,
  )

describe('<PlaylistBackground>', () => {
  test('paints one full-page scrim above the resolved background color', async () => {
    const { container } = await render(<PlaylistBackground backgroundColor='#123456' />)
    const scrims = scrimsOf(container)

    expect(scrims).toHaveLength(1)
    expect(StyleSheet.flatten(scrims[0].props.style)).toMatchObject({
      backgroundColor: DARK_SCRIM_COLOR,
      bottom: 0,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    })
  })
})
