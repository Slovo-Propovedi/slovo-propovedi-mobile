package ru.slovopropovedi.insetsync

import android.os.Build
import android.view.WindowInsets

internal const val LOG_TAG = "INSETSYNC"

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
  // Status bar and cutout are applied on all sides; the navigation bar only on the
  // bottom (in landscape it may sit on the side, which is intentionally not applied).
  val applied = InsetEdges(
    left = maxOf(status.left, cutout.left),
    top = maxOf(status.top, cutout.top),
    right = maxOf(status.right, cutout.right),
    bottom = maxOf(navigation.bottom, cutout.bottom),
  )
}

internal fun readMetrics(insets: WindowInsets): InsetMetrics {
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
    val legacy = legacyEdges(insets)
    return InsetMetrics(status = legacy, cutout = EMPTY_EDGES, navigation = EMPTY_EDGES)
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
