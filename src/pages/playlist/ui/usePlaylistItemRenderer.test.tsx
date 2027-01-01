import { type ReactElement } from 'react'
import { View } from 'react-native'
import { renderHookWithProviders } from 'shared/mocks'
import { usePlaylistItemRenderer } from './usePlaylistItemRenderer'
import { type TracksListData } from './usePlaylistNavigationOptions'

const ITEM: TracksListData[number] = {
  artwork: null,
  audioUrl: 'https://example.com/1.mp3',
  blurhash: null,
  id: 'sermon-1',
  imageHeight: null,
  imageWidth: null,
  sermon: { artist: 'Автор', artwork: null, id: 'sermon-1', title: 'Проповедь' },
  subtitle: '',
  title: 'Проповедь',
}

const stableProps = {
  bindRowMenu: jest.fn(),
  cacheTrigger: undefined,
  currentAudioId: undefined,
  handlePressItem: jest.fn(),
  isPlaying: false,
  progressMap: new Map<string, number>(),
  textColor: undefined,
}

describe('usePlaylistItemRenderer', () => {
  test('defers menu building to the memoized row instead of allocating per render', async () => {
    const buildMenuActions = jest.fn(() => [])
    const { result } = await renderHookWithProviders(() =>
      usePlaylistItemRenderer({ ...stableProps, buildMenuActions }),
    )

    const row = result.current({ index: 1, item: ITEM })

    expect(buildMenuActions).not.toHaveBeenCalled()
    expect(row.props.buildMenuActions).toBe(buildMenuActions)
  })

  test('wraps the add-to-playlist tile of the first row in its onboarding target', async () => {
    const { result } = await renderHookWithProviders(() =>
      usePlaylistItemRenderer({ ...stableProps, buildMenuActions: () => [] }),
    )

    const firstRow = result.current({ index: 0, item: ITEM })
    const row = firstRow.props.children as ReactElement<{
      renderPrimaryAction?: (
        tile: ReactElement,
        action: { label: string; onboardingTargetId?: string; onPress: () => void },
      ) => ReactElement<{ id?: string }>
    }>

    const wrapped = row.props.renderPrimaryAction?.(<View />, {
      label: 'Добавить',
      onboardingTargetId: 'playlist.row-menu-add',
      onPress: jest.fn(),
    })

    expect(wrapped?.props.id).toBe('playlist.row-menu-add')
  })
})
