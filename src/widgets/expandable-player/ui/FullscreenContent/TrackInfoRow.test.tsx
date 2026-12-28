import { render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { LightTheme, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { FAVORITE_CLUSTER_WIDTH } from './favoriteButtonStyles'
import { TrackInfoRow } from './TrackInfoRow'

const AUDIO_TITLE = 'Тестовая проповедь'
const STYLES = createStyles(LightTheme)

const renderRow = () => render(<TrackInfoRow styles={STYLES} />)

describe('<TrackInfoRow>', () => {
  test('leaves title/subtitle ownership to the persistent title block', async () => {
    await renderRow()

    expect(screen.queryByText(AUDIO_TITLE)).toBeNull()
    expect(screen.getByTestId('track-info-title-slot')).toBeTruthy()
  })

  test('reserves the fullscreen favorites slot beside the title slot', async () => {
    await renderRow()
    const slot = StyleSheet.flatten(screen.getByTestId('track-info-favorites-slot').props.style)

    expect(slot).toEqual({ height: MIN_TOUCH_TARGET, width: FAVORITE_CLUSTER_WIDTH })
  })

  test('keeps the track row layout container', async () => {
    await renderRow()
    const row = screen.getByTestId('track-info-title-slot').parent
    const root = StyleSheet.flatten(row?.props.style)

    expect(root).toEqual(expect.objectContaining(STYLES.trackInfoRow))
  })
})
