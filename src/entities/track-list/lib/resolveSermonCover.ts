import { type SermonShape } from 'shared/model'

/**
 * The sermon cover fallback belongs only to a row that shows the sermon's own
 * artwork: a row showing another image (the playlist cover in the player sheet)
 * must not borrow the sermon's BlurHash or dimensions.
 * @param artwork - The artwork the row actually renders, if any.
 * @param sermon - The sermon snapshot backing the row, if any.
 * @returns The cover to fall back to, or `undefined` when the row shows a foreign image.
 */
export const resolveSermonCover = (
  artwork: null | string | undefined,
  sermon: SermonShape | undefined,
): SermonShape['cover'] =>
  Boolean(artwork) && artwork === sermon?.artwork ? sermon?.cover : undefined
