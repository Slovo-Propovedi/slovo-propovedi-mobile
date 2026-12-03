import { render, type RenderResult } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { PlaylistBackground } from './PlaylistBackground'

const DARK_SCRIM_COLOR = 'rgba(0, 0, 0, 0.3)'
const RESOLVED_COLOR = '#123456'

const layersOf = (container: RenderResult['container'], color: string) =>
  container.queryAll(node => StyleSheet.flatten(node.props.style)?.backgroundColor === color)

describe('<PlaylistBackground>', () => {
  test('paints the raw resolved color with no darkening scrim', async () => {
    const { container } = await render(<PlaylistBackground backgroundColor={RESOLVED_COLOR} />)

    expect(layersOf(container, RESOLVED_COLOR).length).toBeGreaterThan(0)
    expect(layersOf(container, DARK_SCRIM_COLOR)).toHaveLength(0)
  })
})
