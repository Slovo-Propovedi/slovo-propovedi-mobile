import { makeMutable } from 'react-native-reanimated'

/**
 * Live offset of the inline queue list. Written by the list's single scroll
 * worklet and read by the pager pull gesture (only a downward drag at the top
 * pulls the history page in), the morph hand-off and the band copy shift.
 * Module-level because the one player owns the one queue, and the list resets
 * it to the top on every open.
 */
export const playlistScrollYSv = makeMutable(0)
