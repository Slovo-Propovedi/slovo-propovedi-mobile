import { fireEvent, screen } from '@testing-library/react-native'
import { BRAND_PLACEHOLDER_BLURHASH } from 'shared/brand'
import { renderWithProviders } from 'shared/mocks'
import { BlurhashPreview } from './BlurhashPreview'
import { FULLSCREEN_CLOSE_LABEL } from './FullscreenOverlay'

const OPEN_LABEL = 'Открыть предпросмотр BlurHash'
const FULLSCREEN_LABEL = 'Полноэкранный предпросмотр BlurHash'

describe('<BlurhashPreview>', () => {
  test('opens the same rendering fullscreen and closes again', async () => {
    await renderWithProviders(
      <BlurhashPreview aspectRatio={16 / 9} hash={BRAND_PLACEHOLDER_BLURHASH} />,
    )

    expect(screen.queryByLabelText(FULLSCREEN_LABEL)).toBeNull()

    await fireEvent.press(screen.getByLabelText(OPEN_LABEL))

    expect(await screen.findByLabelText(FULLSCREEN_LABEL)).toBeTruthy()

    const backdrop = screen.getAllByLabelText(FULLSCREEN_CLOSE_LABEL)[0]
    await fireEvent.press(backdrop)

    expect(screen.queryByLabelText(FULLSCREEN_LABEL)).toBeNull()
  })

  test('renders nothing without a valid hash', async () => {
    await renderWithProviders(<BlurhashPreview aspectRatio={1} hash='not-a-hash' />)

    expect(screen.queryByLabelText(OPEN_LABEL)).toBeNull()
  })
})
