import { ENV } from 'shared/config'

export const buildPreacherPlaylistShareUrl = (artist: string) =>
  `${ENV.webUrl}/listen/preacher-playlist?artist=${encodeURIComponent(artist)}`
