export interface SliderTabExit {
  /** Moves focus backward out of the sliders region; false only when clamped. */
  exitBackward: () => boolean
  /**
   * Moves focus forward out of the region when the pill is absent; false lets
   * the natural Tab order proceed (the next tabbable is already outside).
   */
  exitForward: (target: unknown) => boolean
  /** Registered web focus action of the mini pill; null when nothing is playing. */
  focusPill: (() => boolean) | null
}
