/**
 * Converts a desired SCREEN-space X into the container-local X of a child of
 * the static fullscreen container under the transform model. With the
 * top-left transform origin the container maps a local X to the screen as
 * `screenX = translateX + scaleX * (frameLeft + poseX)`, so the inverse is
 * `poseX = (screenX - translateX) / scaleX - frameLeft`.
 * Worklet-safe: called directly from animated styles.
 * @param screenX - Desired X in window coordinates.
 * @param translateX - Container translateX at the current progress.
 * @param scaleX - Container scaleX at the current progress (must be positive).
 * @param frameLeft - Child's layout left inside the static fullscreen container.
 */
export const getContainerLocalPoseX = (
  screenX: number,
  translateX: number,
  scaleX: number,
  frameLeft: number,
): number => {
  'worklet'
  return (screenX - translateX) / scaleX - frameLeft
}

/**
 * Per-axis Y twin of {@link getContainerLocalPoseX}:
 * `poseY = (screenY - translateY) / scaleY - frameTop`.
 * Worklet-safe: called directly from animated styles.
 * @param screenY - Desired Y in window coordinates.
 * @param translateY - Container translateY at the current progress.
 * @param scaleY - Container scaleY at the current progress (must be positive).
 * @param frameTop - Child's layout top inside the static fullscreen container.
 */
export const getContainerLocalPoseY = (
  screenY: number,
  translateY: number,
  scaleY: number,
  frameTop: number,
): number => {
  'worklet'
  return (screenY - translateY) / scaleY - frameTop
}

/**
 * Converts a desired visual scale into the child's local scale on one axis:
 * `localScale = visualScale / axisScale`, because the container applies its
 * own per-axis scale to the whole subtree. The caller passes the axis scale
 * (`scaleX` or `scaleY`) matching the axis being scaled; screen-space terms
 * such as the cover tuckY/pillShift and the title compensation must be
 * converted per axis for the same reason.
 * Worklet-safe: called directly from animated styles.
 * @param visualScale - Scale the element should read at on screen.
 * @param axisScale - Container scale on that axis (must be positive).
 */
export const getContainerLocalScale = (visualScale: number, axisScale: number): number => {
  'worklet'
  return visualScale / axisScale
}
