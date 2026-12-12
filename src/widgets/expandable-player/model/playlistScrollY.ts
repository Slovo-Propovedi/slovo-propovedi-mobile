import { makeMutable } from 'react-native-reanimated'

/**
 * Live offset of the inline queue list. Written by the list's single scroll
 * worklet, read by the close pan: a downward drag over a scrolled queue belongs
 * to the list, not to the collapse. Module-level because the one player owns the
 * one queue, and the list resets it to the top on every open.
 */
export const playlistScrollYSv = makeMutable(0)
