import { act, fireEvent, screen, within } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { PlayerProgressSection } from './PlayerProgressSection'
import { useProgressBarArrowSeek } from './useProgressBarArrowSeek'

jest.mock('./useProgressBarArrowSeek', () => ({
  useProgressBarArrowSeek: jest.fn(),
}))

jest.mock('./FullscreenDownloadProgressBar', () => {
  const { Pressable, Text } = jest.requireActual('react-native')

  return {
    FullscreenDownloadProgressBar: ({
      onFocusChange,
      onPreviewChange,
    }: {
      onFocusChange?: (isFocused: boolean) => void
      onPreviewChange?: (position: null | number) => void
    }) => (
      <Pressable
        onFocus={() => onFocusChange?.(true)}
        onBlur={() => onFocusChange?.(false)}
        accessibilityLabel='Перетащить полосу'
        onPress={() => onPreviewChange?.(5000)}
      >
        <Text>progress-bar</Text>
      </Pressable>
    ),
  }
})

const mockUseProgressBarArrowSeek = jest.mocked(useProgressBarArrowSeek)
const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const DURATION = 192_000
const POSITION = 1000
const ELAPSED_TIME = '0:01'
const REMAINING_TIME = '−3:11'
const DURATION_TIME = '3:12'
const SHOW_REMAINING_LABEL = 'Показать оставшееся время'
const SHOW_ELAPSED_LABEL = 'Показать прошедшее время'
const PREVIEW_TARGET_LABEL = 'Перетащить полосу'
const BAR_SLOT_ID = 'player-progress-bar-slot'
const TIME_ROW_ID = 'player-progress-time-row'

const renderSection = (position = POSITION) =>
  renderWithProviders(
    <PlayerProgressSection
      audio={AUDIO}
      seekTo={jest.fn()}
      position={position}
      duration={DURATION}
      tapSeek={jest.fn()}
      stopSeek={jest.fn()}
      startSeek={jest.fn()}
      styles={createStyles(LightTheme)}
    />,
  )

const press = async (element: Parameters<typeof fireEvent.press>[0]) => {
  await act(async () => {
    fireEvent.press(element)
  })
}

describe('<PlayerProgressSection> layout', () => {
  test('renders the progress bar above the time row', async () => {
    await renderSection()

    const barSlot = screen.getByTestId(BAR_SLOT_ID)
    const timeRow = screen.getByTestId(TIME_ROW_ID)
    const parent = barSlot.parent

    expect(parent).toBe(timeRow.parent)

    const siblings = parent?.children ?? []
    expect(siblings.indexOf(barSlot)).toBeLessThan(siblings.indexOf(timeRow))
    expect(StyleSheet.flatten(parent?.props.style)?.flexDirection ?? 'column').toBe('column')
  })

  test('spans the bar and the time row across the same box', async () => {
    await renderSection()

    const barSlot = screen.getByTestId(BAR_SLOT_ID)
    const timeRow = screen.getByTestId(TIME_ROW_ID)

    expect(barSlot.parent).toBe(timeRow.parent)
    expect(StyleSheet.flatten(barSlot.props.style)?.width).toBe('100%')
    expect(StyleSheet.flatten(timeRow.props.style)?.marginHorizontal ?? 0).toBe(0)
  })

  test('aligns the bar and the time labels on the same lateral edges', async () => {
    await renderSection()

    const barStyle = StyleSheet.flatten(screen.getByTestId(BAR_SLOT_ID).props.style)
    const rowStyle = StyleSheet.flatten(screen.getByTestId(TIME_ROW_ID).props.style)
    const leftLabelStyle = StyleSheet.flatten(screen.getByText(ELAPSED_TIME).props.style)
    const durationStyle = StyleSheet.flatten(screen.getByText(DURATION_TIME).props.style)

    // The bar owns the full box: no horizontal inset pushes its visual edges in.
    expect(barStyle?.paddingHorizontal ?? barStyle?.marginHorizontal ?? 0).toBe(0)
    expect(rowStyle?.paddingHorizontal ?? rowStyle?.marginHorizontal ?? 0).toBe(0)
    // The labels must not sit centred inside a fixed-width box (the old 50 dp
    // time cell drifted their ink ~12 dp inside the bar's edges).
    expect(leftLabelStyle?.textAlign ?? 'auto').not.toBe('center')
    expect(durationStyle?.textAlign).toBe('right')
  })

  test('shows the elapsed time on the left and the duration on the right', async () => {
    await renderSection()

    expect(screen.getByText(ELAPSED_TIME)).toBeTruthy()
    expect(screen.getByText(DURATION_TIME)).toBeTruthy()
  })
})

describe('<PlayerProgressSection> elapsed label', () => {
  test('keeps the elapsed reading when the elapsed time is tapped', async () => {
    await renderSection()

    await press(screen.getByText(ELAPSED_TIME))

    expect(screen.getByText(ELAPSED_TIME)).toBeTruthy()
    expect(screen.queryByText(REMAINING_TIME)).toBeNull()
  })

  test('puts the remaining toggle on the duration label, not the elapsed one', async () => {
    await renderSection()

    const durationButton = screen.getByRole('button', { name: SHOW_REMAINING_LABEL })

    expect(within(durationButton).getByText(DURATION_TIME)).toBeTruthy()
  })
})

describe('<PlayerProgressSection> remaining toggle', () => {
  test('flips the duration label to the time remaining and back', async () => {
    await renderSection()

    await press(screen.getByRole('button', { name: SHOW_REMAINING_LABEL }))

    expect(screen.getByText(REMAINING_TIME)).toBeTruthy()
    expect(screen.queryByText(DURATION_TIME)).toBeNull()
    expect(screen.getByText(ELAPSED_TIME)).toBeTruthy()

    await press(screen.getByRole('button', { name: SHOW_ELAPSED_LABEL }))

    expect(screen.getByText(DURATION_TIME)).toBeTruthy()
    expect(screen.queryByText(REMAINING_TIME)).toBeNull()
  })

  test('exposes the remaining state on the duration label', async () => {
    await renderSection()

    const idleButton = screen.getByRole('button', { name: SHOW_REMAINING_LABEL })

    expect(idleButton.props.accessibilityState?.selected).toBe(false)

    await press(idleButton)

    const remainingButton = screen.getByRole('button', { name: SHOW_ELAPSED_LABEL })

    expect(remainingButton.props.accessibilityState?.selected).toBe(true)
  })
})

describe('<PlayerProgressSection> drag preview', () => {
  test('keeps the previewed position on the elapsed label', async () => {
    await renderSection()

    await press(screen.getByLabelText(PREVIEW_TARGET_LABEL))

    expect(screen.getByText('0:05')).toBeTruthy()
    expect(screen.queryByText(ELAPSED_TIME)).toBeNull()
  })

  test('keeps the previewed position on the remaining label', async () => {
    await renderSection()

    await press(screen.getByRole('button', { name: SHOW_REMAINING_LABEL }))
    await press(screen.getByLabelText(PREVIEW_TARGET_LABEL))

    expect(screen.getByText('−3:07')).toBeTruthy()
  })
})

describe('<PlayerProgressSection> D-pad seek wiring', () => {
  test('enables arrow seek only while the bar holds focus', async () => {
    await renderSection()

    expect(mockUseProgressBarArrowSeek).toHaveBeenLastCalledWith(
      expect.objectContaining({ enabled: false }),
    )

    await act(async () => {
      fireEvent(screen.getByLabelText(PREVIEW_TARGET_LABEL), 'focus')
    })

    expect(mockUseProgressBarArrowSeek).toHaveBeenLastCalledWith(
      expect.objectContaining({ enabled: true }),
    )

    await act(async () => {
      fireEvent(screen.getByLabelText(PREVIEW_TARGET_LABEL), 'blur')
    })

    expect(mockUseProgressBarArrowSeek).toHaveBeenLastCalledWith(
      expect.objectContaining({ enabled: false }),
    )
  })
})
