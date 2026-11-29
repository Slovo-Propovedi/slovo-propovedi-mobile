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

/** Parses the JS `paddingInsets` prop (px, no bottom) into the shift baseline. */
internal fun paddingReference(next: Map<String, Int>) = InsetEdges(
  left = next["left"] ?: 0,
  top = next["top"] ?: 0,
  right = next["right"] ?: 0,
  bottom = 0,
)

internal class InsetMetrics(
  val status: InsetEdges,
  val cutout: InsetEdges,
  val navigation: InsetEdges,
) {
  // Status bar and cutout are applied on all sides; the navigation bar only on the
  // bottom (in landscape it may sit on the side, which is intentionally not applied).
  // Legacy (<API 30) path: there is no per-type decomposition, so `legacyEdges`
  // feeds the combined systemWindowInsetLeft/Right into `status` — in landscape
  // those include a side navigation bar, so pre-R devices get laterally inflated
  // `applied` insets. Platform-forced (no decomposition API before R) and benign:
  // an approximation only on pre-R devices.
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
