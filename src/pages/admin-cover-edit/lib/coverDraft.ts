import { type APITypes } from 'shared/api'

export interface CoverDrafts {
  bottomColor: null | string
  primaryColor: null | string
}

/** A server-computed value that can be regenerated on its own. */
export type CoverField = 'blurhash' | keyof CoverDrafts

export const draftsFromCover = (cover: APITypes.CoverDto): CoverDrafts => ({
  bottomColor: cover.bottomColor,
  primaryColor: cover.primaryColor,
})

/**
 * Whether the editor has unsaved changes: a session-only blurhash, a changed
 * color, or an edited label (compared trimmed against the server value).
 * @param state - Server cover and the current drafts.
 * @param state.cover - Server cover, or null before it loads.
 * @param state.drafts - Editable color drafts.
 * @param state.label - Draft label text.
 * @param state.pendingBlurhash - Unsaved recalculated blurhash, if any.
 */
export const isCoverDirty = ({
  cover,
  drafts,
  label,
  pendingBlurhash,
}: {
  cover: APITypes.CoverDto | null
  drafts: CoverDrafts
  label: string
  pendingBlurhash: null | string
}): boolean =>
  pendingBlurhash !== null ||
  (cover !== null &&
    (drafts.primaryColor !== cover.primaryColor ||
      drafts.bottomColor !== cover.bottomColor ||
      label.trim() !== (cover.label ?? '')))

/**
 * PATCH body for the editor: colors are always sent, the blurhash only when
 * pending, and the label only when it differs (trimmed; empty clears to null).
 * @param state - Server cover and the current drafts.
 * @param state.cover - Server cover used as the dirty baseline.
 * @param state.drafts - Editable color drafts.
 * @param state.label - Draft label text.
 * @param state.pendingBlurhash - Unsaved recalculated blurhash, if any.
 */
export const buildCoverUpdateBody = ({
  cover,
  drafts,
  label,
  pendingBlurhash,
}: {
  cover: APITypes.CoverDto
  drafts: CoverDrafts
  label: string
  pendingBlurhash: null | string
}): APITypes.UpdateCoverDto => {
  const body: APITypes.UpdateCoverDto = {
    bottomColor: drafts.bottomColor,
    primaryColor: drafts.primaryColor,
  }
  if (pendingBlurhash !== null) body.blurhash = pendingBlurhash

  const trimmedLabel = label.trim()
  if (trimmedLabel !== (cover.label ?? '')) body.label = trimmedLabel || null

  return body
}
