package ru.slovopropovedi.insetsync

import android.content.Context
import android.content.res.Configuration
import android.os.SystemClock
import android.util.Log
import android.view.WindowInsets
import android.widget.LinearLayout
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import expo.modules.kotlin.viewevent.EventDispatcher

private const val EDGE_TOP = "top"
private const val EDGE_LEFT = "left"
private const val EDGE_RIGHT = "right"
private val ALL_EDGES = setOf(EDGE_TOP, EDGE_LEFT, EDGE_RIGHT)

/**
 * First-frame bridge for the top and lateral safe-area insets.
 *
 * [onApplyWindowInsets] applies the insets with [setPadding] synchronously — the
 * bridge that makes the first frames after a rotation correct, before JS can
 * react. That padding does not survive a React commit: RN writes the JS style
 * padding with the same `setPadding`, so every Fabric commit resets the native
 * padding to 0. In the rest state the screens' own JS paddings, taken from the
 * per-orientation inset cache, own the top/lateral insets; the view also emits
 * [onInsetsChanged] so the JS wrapper can teach that cache a trusted early
 * value. There is no echo back into the view: the `paddingInsets` prop stays
 * declared but unset from JS.
 *
 * `edges` mirrors the SafeAreaView API: only the toggled sides are applied
 * (bottom is never applied — the bottom chrome has its own latch). Defaults to
 * all three. Insets are left unconsumed for descendants.
 */
class InsetSyncView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var debugLogging = false

  private val onInsetsChanged by EventDispatcher<Map<String, Any>>()

  private var edges: Set<String> = ALL_EDGES
  private var insets = InsetEdges(0, 0, 0, 0)
  private var lastDispatchAtMs = 0L

  init {
    fitsSystemWindows = false
  }

  // React mounts its children through the default params. MATCH_PARENT keeps the
  // content box identical to the previous frame and guarantees plain
  // LinearLayout params in this view's own measure/layout walk.
  override fun generateDefaultLayoutParams(): LinearLayout.LayoutParams =
    LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.MATCH_PARENT,
    )

  /** Selects which insets are applied; re-applies them on change. */
  fun setEdges(next: List<String>?) {
    val normalized = next?.map { it.lowercase() }?.toSet() ?: ALL_EDGES
    if (normalized == edges) return

    edges = normalized
    applyPadding()
  }

  /** Sets the declared `paddingInsets` prop; JS does not pass it (no echo). */
  fun setPaddingInsets(next: Map<String, Int>?) {
    if (next == null) return

    insets = InsetEdges(
      left = next["left"] ?: 0,
      top = next["top"] ?: 0,
      right = next["right"] ?: 0,
      bottom = 0,
    )
    applyPadding()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    requestApplyInsets()
  }

  override fun onApplyWindowInsets(insets: WindowInsets): WindowInsets {
    val metrics = readMetrics(insets)
    this.insets = metrics.applied

    // Synchronous bridge: no JS round-trip, so the first frame is already padded.
    applyPadding()
    logDispatch(metrics)
    emitInsets(metrics)
    return super.onApplyWindowInsets(insets)
  }

  override fun onConfigurationChanged(newConfig: Configuration?) {
    super.onConfigurationChanged(newConfig)
    if (debugLogging) {
      Log.i(LOG_TAG, formatConfigurationChange(newConfig?.orientation, FrameSize(width, height)))
    }
  }

  private fun applyPadding() {
    val left = if (EDGE_LEFT in edges) insets.left else 0
    val top = if (EDGE_TOP in edges) insets.top else 0
    val right = if (EDGE_RIGHT in edges) insets.right else 0
    if (paddingLeft == left && paddingTop == top && paddingRight == right) return

    setPadding(left, top, right, 0)
  }

  private fun emitInsets(metrics: InsetMetrics) {
    val frame = FrameSize(width, height)
    onInsetsChanged(
      mapOf(
        "top" to metrics.applied.top,
        "left" to metrics.applied.left,
        "right" to metrics.applied.right,
        "frameWidth" to frame.width,
        "frameHeight" to frame.height,
      ),
    )
  }

  private fun logDispatch(metrics: InsetMetrics) {
    if (!debugLogging) return

    val now = SystemClock.elapsedRealtime()
    val deltaMs = if (lastDispatchAtMs == 0L) 0L else now - lastDispatchAtMs
    lastDispatchAtMs = now
    Log.i(LOG_TAG, formatDispatch(metrics, edges, FrameSize(width, height), deltaMs))
  }
}
