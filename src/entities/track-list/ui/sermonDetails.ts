import { type SermonShape } from 'shared/model'

interface SermonDetailsPayload {
  description?: string
  preacher?: string
  title: string
}

/**
 * Builds the read-only details payload of a row menu from its sermon snapshot:
 * description, preacher and title.
 * @param sermon - Row sermon snapshot.
 * @returns Payload for `SermonDetailsModal`.
 */
export const buildSermonDetails = (sermon: SermonShape): SermonDetailsPayload => ({
  description: sermon.description,
  preacher: sermon.artist,
  title: sermon.title,
})
