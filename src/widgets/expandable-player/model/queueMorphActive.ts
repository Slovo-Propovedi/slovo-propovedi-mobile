import { makeMutable } from 'react-native-reanimated'

/**
 * Whether the inline-queue morph currently owns the shared artwork: during the
 * cover ↔ queue flight the in-content MorphArtworkLayer paints the cover, so
 * the persistent mini → fullscreen cover hides instead of double-painting.
 */
export const queueMorphActiveSv = makeMutable(false)
