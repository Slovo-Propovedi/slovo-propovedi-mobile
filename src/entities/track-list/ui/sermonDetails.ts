import { formatSermonReference } from 'entities/sermon/@x/track-list'
import { type SermonShape } from 'shared/model'

interface SermonDetailsPayload {
  description?: string
  durationSeconds?: null | number
  preacher?: string
  scripture?: string
  title: string
}

/**
 * Builds the read-only details payload of a row menu from its sermon snapshot:
 * description, preacher, formatted scripture reference and duration.
 * @param sermon - Row sermon snapshot.
 * @returns Payload for `SermonDetailsModal`.
 */
export const buildSermonDetails = (sermon: SermonShape): SermonDetailsPayload => ({
  description: sermon.description,
  durationSeconds: sermon.durationSeconds,
  preacher: sermon.artist,
  scripture: formatSermonReference(sermon),
  title: sermon.title,
})
