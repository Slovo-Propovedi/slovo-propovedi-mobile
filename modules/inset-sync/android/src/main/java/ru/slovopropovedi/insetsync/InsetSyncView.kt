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

/**
 * First-frame bridge for the top and lateral safe-area insets.
 *
 * [onApplyWindowInsets] applies the insets with [setPadding] synchronously and
 * shifts the direct children by the inset delta, so the content is already at
 * its target position before Fabric paints the JS commit. The shift is measured
 * against `paddingInsets` — the committed Yoga padding in pixels — because the
 * children's Yoga frames still carry the previous padding until that commit;
 * the commit's relayout lands the correct frames and resets the baseline.
 *
 * The view also emits [onInsetsChanged] so the JS wrapper can teach the
 * per-orientation cache a trusted early value. `edges` mirrors the
 * SafeAreaView API: only the toggled sides are applied and shifted (bottom is
 * never applied — the bottom chrome has its own latch). Insets are left
 * unconsumed for descendants.
 */
class InsetSyncView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var debugLogging = false

  private val onInsetsChanged by EventDispatcher<Map<String, Any>>()

  private val shifter = ChildShifter()
  private var edges: Set<String> = ALL_EDGES
  private var insets = InsetEdges(0, 0, 0, 0)
  private var lastDispatchAtMs = 0L
  private var referenceChanged = false

  init {
    fitsSystemWindows = false
  }

  // React mounts its children through the default params: MATCH_PARENT keeps the
  // content box identical and guarantees plain LinearLayout params here.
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

  /**
   * Sets the wrapper's committed Yoga padding in pixels: the baseline the
   * dispatched insets are compared against. A value change re-baselines the
   * child shift and asks for a fresh dispatch so padding follows the commit.
   */
  fun setPaddingInsets(next: Map<String, Int>?) {
    if (next == null) return

    if (shifter.setReference(paddingReference(next), debugLogging)) referenceChanged = true
  }

  /** Consumes the pending reference change flagged by [setPaddingInsets]. */
  fun consumeReferenceChanged(): Boolean =
    referenceChanged.also { referenceChanged = false }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    requestApplyInsets()
  }

  override fun onApplyWindowInsets(insets: WindowInsets): WindowInsets {
    val metrics = readMetrics(insets)
    this.insets = metrics.applied

    if (debugLogging) {
      // Prop timing: a shift with no reference is a silent no-op on device.
      Log.i(
        LOG_TAG,
        "[SHIFT] onApplyWindowInsets hasReference=${shifter.hasReference} " +
          "insets=${metrics.applied} padding=($paddingLeft,$paddingTop,$paddingRight,$paddingBottom)",
      )
    }

    // Synchronous bridge: no JS round-trip, so the first frame is already placed.
    applyPadding()
    shifter.shiftChildren(this, metrics.applied, edges, debugLogging)
    logDispatch(metrics)
    emitInsets(metrics)
    return super.onApplyWindowInsets(insets)
  }

  /**
   * PROTOTYPE telemetry: logs every Android layout pass with the self frame and
   * the direct children's frames. A pass between a dispatch and the next one is
   * either Fabric re-laying the children (the shift is wiped) or the dimension
   * commit landing the reference.
   */
  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
    if (!debugLogging) return

    Log.i(LOG_TAG, "[SHIFT] onLayout changed=$changed self=($l,$t,$r,$b) size=${width}x$height")
    for (index in 0 until childCount) {
      val child = getChildAt(index)
      Log.i(
        LOG_TAG,
        "[SHIFT] onLayout child index=$index class=${child.javaClass.simpleName} " +
          "frame=(${child.left},${child.top},${child.right},${child.bottom})",
      )
    }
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
