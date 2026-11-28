package ru.slovopropovedi.insetsync

import android.content.Context
import android.content.res.Configuration
import android.os.Build
import android.os.SystemClock
import android.util.Log
import android.view.WindowInsets
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

private const val LOG_TAG = "INSETSYNC"

private data class InsetEdges(val left: Int, val top: Int, val right: Int, val bottom: Int) {
  override fun toString() = "($left,$top,$right,$bottom)"
}

private class InsetMetrics(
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

/**
 * Stage-1 prototype: reads WindowInsets directly from the system dispatch and applies
 * them as its own padding synchronously in the same pass — no JS round-trip, no
 * safe-area-context. Debug logging is off by default (`debugLogging` prop).
 *
 * Insets are deliberately left unconsumed: the prototype observes and adds padding
 * while the existing JS inset pipeline keeps receiving the raw insets unchanged.
 */
class InsetSyncView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var debugLogging = false
  private var lastDispatchAtMs = 0L

  init {
    fitsSystemWindows = false
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    requestApplyInsets()
  }

  override fun onApplyWindowInsets(insets: WindowInsets): WindowInsets {
    val metrics = readMetrics(insets)
    setPadding(metrics.applied.left, metrics.applied.top, metrics.applied.right, metrics.applied.bottom)
    logDispatch(metrics)
    return super.onApplyWindowInsets(insets)
  }

  override fun onConfigurationChanged(newConfig: Configuration?) {
    super.onConfigurationChanged(newConfig)
    if (debugLogging) {
      Log.i(
        LOG_TAG,
        "[INSETSYNC] config-change orientation=${newConfig?.orientation} frame=${width}x${height}"
      )
    }
  }

  private fun readMetrics(insets: WindowInsets): InsetMetrics {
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

  private fun logDispatch(metrics: InsetMetrics) {
    if (!debugLogging) return

    val now = SystemClock.elapsedRealtime()
    val deltaMs = if (lastDispatchAtMs == 0L) 0L else now - lastDispatchAtMs
    lastDispatchAtMs = now

    val applied = metrics.applied
    Log.i(
      LOG_TAG,
      "[INSETSYNC] +${deltaMs}ms insets top=${applied.top} left=${applied.left} " +
        "right=${applied.right} bottom=${applied.bottom} frame=${width}x${height} " +
        "status=${metrics.status} cutout=${metrics.cutout} nav=${metrics.navigation}"
    )
  }

  private companion object {
    val EMPTY_EDGES = InsetEdges(0, 0, 0, 0)
  }
}
