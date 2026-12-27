import { atom, type Ctx } from '@reatom/framework'
import { Platform } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { isNonTouchPlatform, isTVPlatform } from 'shared/lib/tv'

/**
 * Control a keyboard-driven player transition should focus: the fullscreen
 * play/pause control when a keyboard activation expands the player, the mini
 * pill's expand chevron when a keyboard dismissal collapses it back, or the
 * pager band control on the newly visible page after a band-button switch
 * (`backToQueue` for «Очередь» on the history page, `openHistory` for
 * «История» on the queue page).
 */
export type PlayerFocusTarget = 'backToQueue' | 'expand' | 'openHistory' | 'playPause'

/**
 * One-shot autofocus request of the expandable player. Only keyboard/D-pad
 * transitions set it (pointer taps, clicks and drags never do); the target
 * control's mount hook consumes and clears it, so a later pointer transition
 * never inherits the autofocus.
 */
export const playerFocusRequestAtom = atom<null | PlayerFocusTarget>(
  null,
  'expandablePlayer.playerFocusRequestAtom',
)

/**
 * Requests play/pause autofocus when the fullscreen player is opened from a
 * keyboard activation on desktop web. TV arms its own preferred-focus claim on
 * the transport's play/pause, and pointer/tap opens never autofocus.
 * @param ctx - Reatom context holding the keyboard modality atom.
 */
export const requestPlayPauseFocusOnKeyboardOpen = (ctx: Ctx): void => {
  if (Platform.OS !== 'web' || !isNonTouchPlatform()) return
  if (!ctx.get(isKeyboardFocusAtom)) return
  playerFocusRequestAtom(ctx, 'playPause')
}

/**
 * Requests expand-chevron autofocus when a keyboard/D-pad dismissal collapses
 * the fullscreen player back to the mini pill. Touch platforms have no expand
 * chevron and pointer collapses keep the natural focus outcome.
 * @param ctx - Reatom context holding the keyboard modality atom.
 */
export const requestExpandFocusOnKeyboardClose = (ctx: Ctx): void => {
  if (!isNonTouchPlatform()) return
  if (!isTVPlatform() && !ctx.get(isKeyboardFocusAtom)) return
  playerFocusRequestAtom(ctx, 'expand')
}

/**
 * Requests focus on the counterpart band control of a queue-pager page switch
 * on non-touch platforms: the history page's «Очередь» button when arriving at
 * history, or the queue page's «История» button when returning to the queue.
 * Touch pulls have no band buttons and keep their natural focus outcome.
 * @param ctx - Reatom context holding the request atom.
 * @param target - Band control on the newly visible page to focus.
 */
export const requestQueuePagerBandFocus = (
  ctx: Ctx,
  target: Extract<PlayerFocusTarget, 'backToQueue' | 'openHistory'>,
): void => {
  if (!isNonTouchPlatform()) return
  playerFocusRequestAtom(ctx, target)
}

/**
 * Clears the one-shot request once its target has handled it.
 * @param ctx - Reatom context holding the request atom.
 * @param target - Request target that was just focused.
 */
export const consumePlayerFocusRequest = (ctx: Ctx, target: PlayerFocusTarget): void => {
  if (ctx.get(playerFocusRequestAtom) !== target) return
  playerFocusRequestAtom(ctx, null)
}
