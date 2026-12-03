import z from 'zod'
import { playlistDataSchema } from '../playlistDataSchema'

/**
 * Shape of the persisted per-id playlist snapshots: a bounded map keyed by
 * playlist id. Reading is treated as untrusted input, so every entry must pass
 * the canonical playlist schema; corrupt entries invalidate the whole map and
 * fall back to the network.
 */
export const cachedPlaylistsSchema = z.record(z.string(), playlistDataSchema)

export type CachedPlaylists = z.infer<typeof cachedPlaylistsSchema>
