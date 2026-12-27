import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { currentAudioAtom, isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { type AudioPlayerData } from 'entities/sermon/@x/player'
import { renderWithProviders } from 'shared/mocks'
import { barCollapseSuspendedSv } from 'shared/ui/layout'
import { useIsBarCollapseSuspended } from './useIsBarCollapseSuspended'

const AUDIO: AudioPlayerData = {
  artist: 'Author',
  artwork: null,
  audioUrl: 'https://example.com/sermon.mp3',
  id: 'sermon-1',
  title: 'Sermon',
}

const renderProbe = async ({
  audio = null,
  isPlayerExpanded = false,
}: {
  audio?: AudioPlayerData | null
  isPlayerExpanded?: boolean
} = {}) => {
  const ctx = createCtx()
  currentAudioAtom(ctx, audio)
  isPlayerExpandedAtom(ctx, isPlayerExpanded)
  let renderCount = 0
  const Probe = () => {
    renderCount += 1
    useIsBarCollapseSuspended()

    return null
  }

  await renderWithProviders(<Probe />, { ctx })

  return { ctx, renderCount: () => renderCount }
}

describe('useIsBarCollapseSuspended', () => {
  beforeEach(() => {
    barCollapseSuspendedSv.value = false
  })

  test('stays suspended while no sermon is active', async () => {
    const { renderCount } = await renderProbe()

    expect(barCollapseSuspendedSv.value).toBe(true)
    expect(renderCount()).toBe(1)
  })

  test('allows collapse when a sermon is active and the player is not expanded', async () => {
    const { renderCount } = await renderProbe({ audio: AUDIO })

    expect(barCollapseSuspendedSv.value).toBe(false)
    expect(renderCount()).toBe(1)
  })

  test('mirrors expansion without re-rendering the screen', async () => {
    const { ctx, renderCount } = await renderProbe({ audio: AUDIO })

    await act(async () => {
      isPlayerExpandedAtom(ctx, true)
    })

    expect(barCollapseSuspendedSv.value).toBe(true)
    expect(renderCount()).toBe(1)

    await act(async () => {
      currentAudioAtom(ctx, null)
      isPlayerExpandedAtom(ctx, false)
    })

    expect(barCollapseSuspendedSv.value).toBe(true)
    expect(renderCount()).toBe(1)
  })
})
