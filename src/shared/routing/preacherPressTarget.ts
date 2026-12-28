import { type PreacherShape } from '../model/domain/common'

/** Preacher identity known by the caller at navigation time. */
export type PreacherIdentity = PreacherShape

/** Navigation target of the preacher page: server uuid or fallback artist name. */
export type PreacherPressTarget =
  | { artist: string; identity?: PreacherIdentity }
  | { identity?: PreacherIdentity; preacher: string }
