import {
  getEntrySermon,
  type ListeningHistory,
  sortAndCapEntries,
} from 'entities/listening-history'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { blurhashPreviewSize } from 'shared/lib/blurhash/blurhashPreview'
import { getCoverAspectRatio } from 'shared/ui'
import { resolveArtworkBlurhash } from './resolveArtworkBlurhash'

// The current track group is short (a few shapes); history fan-out is capped
// so a long listening history cannot storm the decode cache on the first idle
// frames. The shared LRU (128 entries) bounds memory regardless.
export const PREWARM_HISTORY_LIMIT = 10

const FALLBACK_ASPECT_RATIO = 1

interface ArtworkPrewarmTarget {
  aspectRatio: number
  hash: string
  key: string
}

type PrewarmTargetCollector = (
  targets: ArtworkPrewarmTarget[],
  seen: Set<string>,
  hash: null | string | undefined,
  aspectRatio: null | number,
) => void

const coverAspectRatio = (cover: {
  imageHeight?: null | number
  imageWidth?: null | number
}): number => getCoverAspectRatio(cover.imageWidth, cover.imageHeight) ?? FALLBACK_ASPECT_RATIO

const addTarget: PrewarmTargetCollector = (targets, seen, hash, aspectRatio) => {
  if (!hash) return

  const aspect =
    aspectRatio !== null && Number.isFinite(aspectRatio) && aspectRatio > 0
      ? aspectRatio
      : FALLBACK_ASPECT_RATIO
  const { height, width } = blurhashPreviewSize(aspect)
  const key = `${hash}|${width}x${height}`

  if (seen.has(key)) return

  seen.add(key)
  targets.push({ aspectRatio: aspect, hash, key })
}

const collectTrackTargets = (
  targets: ArtworkPrewarmTarget[],
  seen: Set<string>,
  audio: AudioPlayerData | null,
  playlist: null | PlaylistData,
) => {
  if (audio) {
    const hash = resolveArtworkBlurhash(audio, playlist)
    // Fullscreen cover square decode first: that is the expand-path shape.
    addTarget(targets, seen, hash, 1)
    if (audio.cover) addTarget(targets, seen, hash, coverAspectRatio(audio.cover))
  }

  if (!playlist) return

  const playlistHash = playlist.cover?.blurhash ?? playlist.artworkBlurhash
  addTarget(targets, seen, playlistHash, 1)
  if (playlist.cover) addTarget(targets, seen, playlistHash, coverAspectRatio(playlist.cover))
}

const collectHistoryTargets = (
  targets: ArtworkPrewarmTarget[],
  seen: Set<string>,
  history: ListeningHistory,
) => {
  const entries = sortAndCapEntries(history).slice(0, PREWARM_HISTORY_LIMIT)

  for (const entry of entries) {
    const sermon = getEntrySermon(entry)
    if (!sermon) continue

    const hash = resolveArtworkBlurhash(sermon, entry.playlist)
    const cover = sermon.artwork != null ? sermon.cover : entry.playlist.cover
    if (cover) addTarget(targets, seen, hash, coverAspectRatio(cover))
    // A history entry can later become the current track; warm the fullscreen
    // square shape too so that expand stays cache-first.
    addTarget(targets, seen, hash, 1)
  }
}

/**
 * Ordered BlurHash placeholder targets to prewarm after startup: the current
 * track cover at its fullscreen square and cover shapes, its playlist hash for
 * queue rows, then recent history covers. Deduped by hash and decoded shape,
 * capped by {@link PREWARM_HISTORY_LIMIT} so the batch stays a few frames.
 * @param input - Current player context and listening history.
 * @param input.audio - Current sermon audio, if restored.
 * @param input.playlist - Current playlist context, if any.
 * @param input.history - Listening history entries, newest first.
 */
export const buildArtworkPrewarmTargets = ({
  audio,
  history,
  playlist,
}: {
  audio: AudioPlayerData | null
  history: ListeningHistory
  playlist: null | PlaylistData
}): ArtworkPrewarmTarget[] => {
  const targets: ArtworkPrewarmTarget[] = []
  const seen = new Set<string>()

  collectTrackTargets(targets, seen, audio, playlist)
  collectHistoryTargets(targets, seen, history)

  return targets
}
