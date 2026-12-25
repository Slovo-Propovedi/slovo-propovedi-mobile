import { getPreacherInitials, getPreacherShortName, type SermonData } from 'entities/sermon'

export interface PlaylistPreacher {
  artist: string
  initials: string
  shortName: string
}

export const getPlaylistPreachers = (sermons: SermonData[]): PlaylistPreacher[] => {
  const seen = new Set<string>()
  const preachers: PlaylistPreacher[] = []

  for (const { artist } of sermons) {
    if (artist.trim().length === 0 || seen.has(artist)) continue

    seen.add(artist)
    preachers.push({
      artist,
      initials: getPreacherInitials(artist),
      shortName: getPreacherShortName(artist),
    })
  }

  return preachers
}
