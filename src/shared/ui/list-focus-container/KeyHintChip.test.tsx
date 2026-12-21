import { screen } from '@testing-library/react-native'
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { renderWithProviders } from '../../mocks'
import { KeyHintChip } from './KeyHintChip'
import { ListFocusViewportProvider } from './listFocusViewport'
import { useHintChipClamp } from './useHintChipClamp'

jest.mock('./useHintChipClamp', () => ({
  useHintChipClamp: jest.fn(() => 42),
}))

const CLAMP_OFFSET = 42
const mockUseHintChipClamp = useHintChipClamp as jest.MockedFunction<typeof useHintChipClamp>

const findLayerStyle = (node: unknown): Record<string, unknown> | undefined => {
  let current = node as { parent?: unknown; props?: { style?: StyleProp<ViewStyle> } } | null
  while (current) {
    const style = StyleSheet.flatten(current.props?.style) as Record<string, unknown> | undefined
    if (style?.position === 'absolute' && style?.zIndex === 2) return style
    current = current.parent as typeof current
  }
  return undefined
}

describe('<KeyHintChip> clamp offset', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('adds the sticky clamp offset to the measured viewport top', async () => {
    const viewport = { height: 200, left: 12, top: 140, width: 300 }
    await renderWithProviders(
      <ListFocusViewportProvider value={viewport}>
        <KeyHintChip
          topInset={24}
          clampTarget='player'
          hints={[{ action: 'к плееру', key: 'Tab' }]}
        />
      </ListFocusViewportProvider>,
    )

    expect(mockUseHintChipClamp).toHaveBeenCalledWith(
      expect.objectContaining({ anchoredTop: 164, clampTarget: 'player' }),
    )
    expect(findLayerStyle(screen.getByText('Tab'))).toMatchObject({
      left: 12,
      top: 140 + 24 + CLAMP_OFFSET,
      width: 300,
    })
  })
})
