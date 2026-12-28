import { type Ctx } from '@reatom/framework'
import {
  type CachedPreacherSermonsSnapshot,
  peekCachedPreacherSermons,
  readCachedPreacherSermons,
  writeCachedPreacherSermons,
} from 'entities/preacher'

export interface SermonsCache {
  peek: (key: string) => CachedPreacherSermonsSnapshot | undefined
  read: (key: string) => Promise<CachedPreacherSermonsSnapshot | undefined>
  write: (key: string, snapshot: CachedPreacherSermonsSnapshot) => void
}

/**
 * Binds the per-uuid preacher sermon cache to the page's Reatom context.
 * @param ctx - Reatom context (reads/writes the warm atom and storage).
 */
export const createPreacherSermonsCache = (ctx: Ctx): SermonsCache => ({
  peek: key => peekCachedPreacherSermons(ctx, key),
  read: key => readCachedPreacherSermons(ctx, key),
  write: (key, snapshot) => {
    void writeCachedPreacherSermons(ctx, key, snapshot)
  },
})
