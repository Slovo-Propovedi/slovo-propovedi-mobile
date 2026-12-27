import { type ExpandTitleFlight } from './expandTitlePose'

/** Screen-space anchor, scale and opacity of one transport button. */
export interface ExpandTransportButtonPose {
  centerX: number
  centerY: number
  opacity: number
  scale: number
}

/** Mini and fullscreen slots of the persistent transport plus the title flight. */
export interface ExpandTransportFlight {
  full: { next: ExpandTransportSlot; play: ExpandTransportSlot; prev: ExpandTransportSlot }
  mini: { next: ExpandTransportSlot; play: ExpandTransportSlot; prev: ExpandTransportSlot }
  title: ExpandTitleFlight
  wide: boolean
}

/** Screen-space poses of the three persistent transport buttons. */
export interface ExpandTransportPose {
  next: ExpandTransportButtonPose
  play: ExpandTransportButtonPose
  prev: ExpandTransportButtonPose
}

/** Screen-space anchor and visual scale of one transport button slot. */
export interface ExpandTransportSlot {
  centerX: number
  centerY: number
  scale: number
}
