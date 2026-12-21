export interface SliderTabExit {
  /** Moves focus backward out of the sliders region; false only when clamped. */
  exitBackward: () => boolean
  /**
   * Moves focus forward out of the region when the pill is absent; false lets
   * the natural Tab order proceed (the next tabbable is already outside).
   */
  exitForward: (target: unknown) => boolean
  /** Registered forward exit target (merged line next stop, else mini pill); null when none. */
  focusPill: (() => boolean) | null
}
