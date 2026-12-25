import { type SermonData } from 'entities/sermon'

interface PlaylistSummary {
  count: number
  totalDurationSeconds: null | number
}

export const computePlaylistSummary = (sermons: SermonData[]): PlaylistSummary => {
  const count = sermons.length
  if (count === 0) return { count, totalDurationSeconds: null }

  let totalDurationSeconds = 0

  for (const sermon of sermons) {
    const { durationSeconds } = sermon
    if (durationSeconds === null || durationSeconds === undefined)
      return { count, totalDurationSeconds: null }

    totalDurationSeconds += durationSeconds
  }

  return { count, totalDurationSeconds }
}
