package ru.slovopropovedi.insetsync

import android.os.Build
import android.view.WindowInsets

internal const val LOG_TAG = "INSETSYNC"

/**
 * Name of the insets device event emitted through `ReactContext.emitDeviceEvent`
 * (`RCTDeviceEventEmitter`). It is NOT an Expo view event: a Fabric view event
 * rides the UI-frame event beat, which the main thread pumps from its
 * Choreographer, so a rotation's relayout (measured ~777 ms on the Redmi Pad)
 * holds it back ~1 s. A device event crosses the JS call invoker directly and
 * reaches the wrapper in ~10 ms. The name and the pixel payload are unchanged.
 */
internal const val INSET_SYNC_EVENT_NAME = "onInsetsChanged"

/**
 * Name of the EARLY frame-only rotation event, emitted from
 * [android.view.View.onConfigurationChanged] at +0 ms. Its payload
 * `{ frameWidth, frameHeight, orientation }` carries NO insets — they are not
 * dispatched yet at the configuration change, and the missing fields are what
 * tells JS to record a frame only. The authoritative insets keep arriving over
 * [INSET_SYNC_EVENT_NAME].
 */
internal const val INSET_SYNC_FRAME_EVENT_NAME = "onFrameChanged"

internal const val ORIENTATION_LANDSCAPE = "landscape"
internal const val ORIENTATION_PORTRAIT = "portrait"

internal const val EDGE_TOP = "top"
internal const val EDGE_LEFT = "left"
internal const val EDGE_RIGHT = "right"
internal val ALL_EDGES = setOf(EDGE_TOP, EDGE_LEFT, EDGE_RIGHT)

internal data class InsetEdges(val left: Int, val top: Int, val right: Int, val bottom: Int) {
  override fun toString() = "($left,$top,$right,$bottom)"
}

internal data class FrameSize(val width: Int, val height: Int) {
  override fun toString() = "${width}x$height"
}

internal class InsetMetrics(
  val status: InsetEdges,
  val cutout: InsetEdges,
  val navigation: InsetEdges,
) {
  // One edge model with the JS safe area: the navigation bar is applied on the
  // bottom AND laterally (in landscape it may sit on the side, 3-button nav).
  // The wrapper's Yoga padding carries the same safe-area top and the laterals
  // are applied here, so the native placement box equals the wrapper's padded
  // content box both at rest and after the commit.
  //
  // Mid-flight discriminator: during the system's own navigation-bar rotation
  // animation Android briefly reports the bar on TWO axes at once (e.g.
  // nav=(0,0,130,130) while a 3-button bar travels right→bottom). Trusting the
  // lateral then paints a gap under a bar that is already leaving, and the
  // settled dispatch drops it a few ms later. So a nav reported on both a
  // lateral and the bottom is honored only on its bottom — the bar that is
  // arriving/settling is the bottom one. Effect: settled landscape
  // nav=(0,0,130,0) keeps the right bridge; settled portrait nav=(0,0,0,130)
  // has right 0; mid-flight nav=(0,0,130,130) has right 0 too (no transient
  // gap). The reverse transition (P→L) loses the lateral bridge for the
  // animation window — acceptable, the bar is arriving there. The bottom
  // handling is untouched: its chrome has its own latch.
  //
  // Legacy (<API 30) path: there is no per-type decomposition, so `legacyEdges`
  // feeds the combined insets into both `status` (top) and `navigation`
  // (laterals/bottom) — in landscape those include a side navigation bar, so
  // pre-R devices get laterally inflated `applied` insets. Platform-forced (no
  // decomposition API before R) and benign: an approximation on pre-R devices.
  /** True when [applied] dropped a lateral because [navigation] was mid-flight. */
  val isMidFlightNav: Boolean =
    navigation.bottom > 0 && (navigation.left > 0 || navigation.right > 0)

  val applied = InsetEdges(
    left = maxOf(cutout.left, if (navigation.bottom > 0) 0 else navigation.left),
    top = maxOf(status.top, cutout.top),
    right = maxOf(cutout.right, if (navigation.bottom > 0) 0 else navigation.right),
    bottom = maxOf(navigation.bottom, cutout.bottom),
  )
}

internal fun readMetrics(insets: WindowInsets): InsetMetrics {
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
    val legacy = legacyEdges(insets)
    return InsetMetrics(status = legacy, cutout = EMPTY_EDGES, navigation = legacy)
  }

  return InsetMetrics(
    status = edgeInsets(insets.getInsets(WindowInsets.Type.statusBars())),
    cutout = edgeInsets(insets.getInsets(WindowInsets.Type.displayCutout())),
    navigation = edgeInsets(insets.getInsets(WindowInsets.Type.navigationBars())),
  )
}

internal fun formatDispatch(
  metrics: InsetMetrics,
  edges: Set<String>,
  frame: FrameSize,
  deltaMs: Long,
): String {
  val applied = metrics.applied
  val midFlight = if (metrics.isMidFlightNav) " midflight" else ""
  return "[INSETSYNC] +${deltaMs}ms insets top=${applied.top} left=${applied.left} " +
    "right=${applied.right} bottom=${applied.bottom} edges=${edges.joinToString(",")} " +
    "frame=$frame status=${metrics.status} cutout=${metrics.cutout} nav=${metrics.navigation}$midFlight"
}

internal fun formatConfigurationChange(orientation: Int?, frame: FrameSize): String =
  "[INSETSYNC] config-change orientation=$orientation frame=$frame"

internal fun formatEarlyFrame(orientation: String, frame: FrameSize): String =
  "[INSETSYNC] early-frame orientation=$orientation frame=$frame"

private val EMPTY_EDGES = InsetEdges(0, 0, 0, 0)

private fun edgeInsets(insets: android.graphics.Insets) =
  InsetEdges(insets.left, insets.top, insets.right, insets.bottom)

@Suppress("DEPRECATION")
private fun legacyEdges(insets: WindowInsets) =
  InsetEdges(
    left = insets.systemWindowInsetLeft,
    top = insets.systemWindowInsetTop,
    right = insets.systemWindowInsetRight,
    bottom = insets.systemWindowInsetBottom,
  )
