import { ENV } from 'shared/config'

export const buildPlaylistShareUrl = (playlistId: string) =>
  `${ENV.webUrl}/listen/playlist?playlist=${encodeURIComponent(playlistId)}`
