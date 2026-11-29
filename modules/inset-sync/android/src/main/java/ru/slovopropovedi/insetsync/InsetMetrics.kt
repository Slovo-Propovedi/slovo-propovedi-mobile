package ru.slovopropovedi.insetsync

import android.os.Build
import android.view.WindowInsets

internal const val LOG_TAG = "INSETSYNC"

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
  // The wrapper's Yoga padding uses the same safe-area values, so the native
  // placement box equals the Yoga content box both at rest and after the commit.
  // Legacy (<API 30) path: there is no per-type decomposition, so `legacyEdges`
  // feeds the combined insets into both `status` (top) and `navigation`
  // (laterals/bottom) — in landscape those include a side navigation bar, so
  // pre-R devices get laterally inflated `applied` insets. Platform-forced (no
  // decomposition API before R) and benign: an approximation on pre-R devices.
  val applied = InsetEdges(
    left = maxOf(cutout.left, navigation.left),
    top = maxOf(status.top, cutout.top),
    right = maxOf(cutout.right, navigation.right),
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
  return "[INSETSYNC] +${deltaMs}ms insets top=${applied.top} left=${applied.left} " +
    "right=${applied.right} bottom=${applied.bottom} edges=${edges.joinToString(",")} " +
    "frame=$frame status=${metrics.status} cutout=${metrics.cutout} nav=${metrics.navigation}"
}

internal fun formatConfigurationChange(orientation: Int?, frame: FrameSize): String =
  "[INSETSYNC] config-change orientation=$orientation frame=$frame"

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
