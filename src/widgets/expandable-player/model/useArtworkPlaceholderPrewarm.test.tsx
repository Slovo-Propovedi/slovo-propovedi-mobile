jest.mock('shared/lib/blurhash/blurhashPreview', () => ({
  blurhashPreviewSize: jest.fn((aspectRatio: null | number) => {
    const ratio =
      aspectRatio !== null && Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1

    return ratio >= 1
      ? { height: Math.max(1, Math.round(48 / ratio)), width: 48 }
      : { height: 48, width: Math.max(1, Math.round(48 * ratio)) }
  }),
  blurhashToDataUri: jest.fn(() => 'data:image/png;base64,stub'),
}))

import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import {
  historyAtom,
  isHistoryLoadedAtom,
  type ListeningHistoryEntry,
} from 'entities/listening-history'
import { type AudioPlayerData } from 'entities/sermon'
import { blurhashToDataUri } from 'shared/lib/blurhash/blurhashPreview'
import { installManualFrames } from 'shared/mocks'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { markSplashReleased, resetSplashStateForTests } from 'shared/ui/splash-screen'
import {
  PREWARM_BATCH_SIZE,
  PREWARM_DEFER_FRAMES,
  useArtworkPlaceholderPrewarm,
} from './useArtworkPlaceholderPrewarm'

const mockedDecode = blurhashToDataUri as jest.MockedFunction<typeof blurhashToDataUri>

const makeCover = (blurhash: string, imageWidth: number, imageHeight: number) => ({
  blurhash,
  bottomColor: null,
  imageHeight,
  imageWidth,
  primaryColor: null,
})

const makeAudio = (blurhash: string): AudioPlayerData => ({
  artist: 'Автор',
  artwork: 'https://example.com/sermon.jpg',
  audioUrl: 'https://example.com/sermon.mp3',
  cover: makeCover(blurhash, 100, 50),
  id: `sermon-${blurhash}`,
  title: 'Проповедь',
})

const makeHistoryEntry = (blurhash: string): ListeningHistoryEntry => ({
  durationMs: 1000,
  lastPlayedAt: 1_700_000_000_000,
  playlist: {
    artwork: 'https://example.com/playlist.jpg',
    cover: makeCover(`P-${blurhash}`, 100, 100),
    id: 'playlist-1',
    sermons: [],
    title: 'Плейлист',
  },
  positionMs: 0,
  sermon: {
    artist: 'Автор',
    artwork: null,
    audioUrl: 'https://example.com/sermon.mp3',
    cover: makeCover(blurhash, 100, 100),
    id: `sermon-${blurhash}`,
    title: 'Проповедь',
  },
})

const renderPrewarm = async ({
  audio,
  ctx,
  history = [],
  isLoaded = true,
  isSplashReleased = true,
}: {
  audio: AudioPlayerData | null
  ctx: ReturnType<typeof createCtx>
  history?: ListeningHistoryEntry[]
  isLoaded?: boolean
  isSplashReleased?: boolean
}) => {
  historyAtom(ctx, history)
  isHistoryLoadedAtom(ctx, isLoaded)
  resetSplashStateForTests()
  if (isSplashReleased) markSplashReleased()

  return renderHookWithProviders(
    ({ currentAudio }: { currentAudio: AudioPlayerData | null }) => {
      useArtworkPlaceholderPrewarm(currentAudio, null)

      return null
    },
    { ctx, initialProps: { currentAudio: audio } },
  )
}

describe('useArtworkPlaceholderPrewarm', () => {
  let frames: ReturnType<typeof installManualFrames>

  beforeEach(() => {
    mockedDecode.mockClear()
    frames = installManualFrames()
  })

  afterEach(() => {
    frames.restore()
  })

  test('keeps the first frames free, then decodes in bounded per-frame batches in priority order', async () => {
    const ctx = createCtx()
    await renderPrewarm({
      audio: makeAudio('AUDIO'),
      ctx,
      history: [makeHistoryEntry('HIST'), makeHistoryEntry('HIST2')],
    })

    // Deferral frames pass without a single decode.
    for (let frame = 0; frame < PREWARM_DEFER_FRAMES; frame += 1) frames.flush()
    expect(mockedDecode).not.toHaveBeenCalled()

    frames.flush()
    expect(mockedDecode).toHaveBeenCalledTimes(PREWARM_BATCH_SIZE)
    expect(mockedDecode.mock.calls[0][0]).toBe('AUDIO')

    const afterFirstBatch = mockedDecode.mock.calls.length
    frames.flush()
    expect(mockedDecode.mock.calls.length).toBeGreaterThan(afterFirstBatch)
  })

  test('cancels pending frame work on unmount', async () => {
    const ctx = createCtx()
    const { unmount } = await renderPrewarm({
      audio: makeAudio('CANCEL'),
      ctx,
      history: [makeHistoryEntry('CANCEL-HIST')],
    })

    frames.flush()
    await unmount()

    expect(frames.pending()).toBe(0)
    frames.flush()
    expect(mockedDecode).not.toHaveBeenCalled()
  })

  test('starts only after history hydration settles', async () => {
    const ctx = createCtx()
    await renderPrewarm({
      audio: makeAudio('HYDRATE'),
      ctx,
      history: [makeHistoryEntry('HYDRATE-HIST')],
      isLoaded: false,
    })

    for (let frame = 0; frame < PREWARM_DEFER_FRAMES + 1; frame += 1) frames.flush()
    expect(mockedDecode).not.toHaveBeenCalled()

    await act(async () => {
      isHistoryLoadedAtom(ctx, true)
    })
    for (let frame = 0; frame < PREWARM_DEFER_FRAMES + 1; frame += 1) frames.flush()

    expect(mockedDecode).toHaveBeenCalled()
  })

  test('waits for the splash release before starting prewarm ticks', async () => {
    const ctx = createCtx()
    await renderPrewarm({
      audio: makeAudio('SPLASH'),
      ctx,
      history: [makeHistoryEntry('SPLASH-HIST')],
      isSplashReleased: false,
    })

    for (let frame = 0; frame < PREWARM_DEFER_FRAMES + 2; frame += 1) frames.flush()
    expect(mockedDecode).not.toHaveBeenCalled()

    await act(async () => {
      markSplashReleased()
    })
    for (let frame = 0; frame < PREWARM_DEFER_FRAMES + 1; frame += 1) frames.flush()

    expect(mockedDecode).toHaveBeenCalled()
  })

  test('does nothing when there is no artwork to prewarm', async () => {
    const ctx = createCtx()
    await renderPrewarm({ audio: null, ctx })

    frames.flush()
    frames.flush()
    frames.flush()

    expect(frames.pending()).toBe(0)
    expect(mockedDecode).not.toHaveBeenCalled()
  })
})
