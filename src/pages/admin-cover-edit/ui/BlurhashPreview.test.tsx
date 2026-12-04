import { fireEvent, screen } from '@testing-library/react-native'
import { Gesture } from 'react-native-gesture-handler'
import { BRAND_PLACEHOLDER_BLURHASH } from 'shared/brand'
import { renderWithProviders } from 'shared/mocks'
import { GLASS } from 'shared/ui'
import { BlurhashPreview } from './BlurhashPreview'
import { FULLSCREEN_CLOSE_LABEL } from './FullscreenOverlay'

const OPEN_LABEL = 'Открыть предпросмотр BlurHash'
const FULLSCREEN_LABEL = 'Полноэкранный предпросмотр BlurHash'

describe('<BlurhashPreview>', () => {
  test('opens the decoded render in the shared zoomable viewer and closes via the glass X', async () => {
    await renderWithProviders(
      <BlurhashPreview aspectRatio={16 / 9} hash={BRAND_PLACEHOLDER_BLURHASH} />,
    )

    expect(screen.queryByLabelText(FULLSCREEN_LABEL)).toBeNull()

    await fireEvent.press(screen.getByLabelText(OPEN_LABEL))

    const fullscreen = await screen.findByLabelText(FULLSCREEN_LABEL)
    // The blurhash data URI feeds the same zoomable base the cover viewer uses.
    expect(fullscreen.props.source.uri).toEqual(expect.stringMatching(/^data:image\/png/))

    const glassLayers =
      screen.root?.queryAll(instance => instance.props.intensity === GLASS.blur.intensity) ?? []
    expect(glassLayers.length).toBeGreaterThan(0)

    const close = screen.getByLabelText(FULLSCREEN_CLOSE_LABEL)
    await fireEvent.press(close)

    expect(screen.queryByLabelText(FULLSCREEN_LABEL)).toBeNull()
  })

  test('mounts the viewer with pinch zoom wired', async () => {
    const pinch = jest.spyOn(Gesture, 'Pinch')
    try {
      await renderWithProviders(
        <BlurhashPreview aspectRatio={16 / 9} hash={BRAND_PLACEHOLDER_BLURHASH} />,
      )

      expect(pinch).toHaveBeenCalled()
    } finally {
      pinch.mockRestore()
    }
  })

  test('renders nothing without a valid hash', async () => {
    await renderWithProviders(<BlurhashPreview aspectRatio={1} hash='not-a-hash' />)

    expect(screen.queryByLabelText(OPEN_LABEL)).toBeNull()
  })
})
