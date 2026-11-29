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
 * places the SINGLE content child at the padded content box, so the content is
 * already at its target position before Fabric paints the JS commit. The box is
 * computed directly from the view's own size and the dispatched insets — no
 * baseline, no delta. The wrapper renders one Yoga-managed container, so the
 * placement can never move an auxiliary view (blur target, splash probe); the
 * commit's Yoga relayout lands that container at the same box because the
 * wrapper's style padding and these insets share one edge model
 * ([InsetMetrics.applied] includes the navigation-bar laterals).
 *
 * The view also emits [onInsetsChanged] so the JS wrapper can teach the
 * per-orientation cache a trusted early value. `edges` mirrors the
 * SafeAreaView API: only the toggled sides are applied and placed (bottom is
 * never applied — the bottom chrome has its own latch). Insets are left
 * unconsumed for descendants.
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
    placeContentChild(insets)
  }

  /**
   * DECLARED but never set from JS: the placement box is computed from the
   * dispatched insets and the view's own size, so the committed padding is no
   * longer a baseline. The prop stays declared to avoid a pointless Kotlin
   * rename/rebuild churn.
   */
  @Suppress("UNUSED_PARAMETER")
  fun setPaddingInsets(next: Map<String, Int>?) = Unit

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    requestApplyInsets()
  }

  override fun onApplyWindowInsets(insets: WindowInsets): WindowInsets {
    val metrics = readMetrics(insets)
    this.insets = metrics.applied

    if (debugLogging) {
      Log.i(
        LOG_TAG,
        "[PLACE] onApplyWindowInsets insets=${metrics.applied} " +
          "padding=($paddingLeft,$paddingTop,$paddingRight,$paddingBottom) size=${width}x$height",
      )
    }

    // Synchronous bridge: no JS round-trip, so the first frame is already placed.
    applyPadding()
    placeContentChild(metrics.applied)
    logDispatch(metrics)
    emitInsets(metrics)
    return super.onApplyWindowInsets(insets)
  }

  /**
   * PROTOTYPE telemetry: logs every Android layout pass with the self frame and
   * the direct children's frames. A pass between a dispatch and the next one is
   * either Fabric re-laying the container (placement is overwritten) or the
   * dimension commit landing the same box.
   */
  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
    if (!debugLogging) return

    Log.i(LOG_TAG, "[PLACE] onLayout changed=$changed self=($l,$t,$r,$b) size=${width}x$height")
    for (index in 0 until childCount) {
      val child = getChildAt(index)
      Log.i(
        LOG_TAG,
        "[PLACE] onLayout child index=$index class=${child.javaClass.simpleName} " +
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

  /**
   * Places the single content child at the padded content box, directly from the
   * view's own size and the dispatched insets. Disabled edges contribute zero;
   * the bottom is never padded (its chrome has its own latch). An already placed
   * frame is left untouched, so repeated dispatches are idempotent.
   */
  private fun placeContentChild(insets: InsetEdges) {
    if (childCount == 0) return

    val target = InsetEdges(
      left = if (EDGE_LEFT in edges) insets.left else 0,
      top = if (EDGE_TOP in edges) insets.top else 0,
      right = width - if (EDGE_RIGHT in edges) insets.right else 0,
      bottom = height,
    )
    val child = getChildAt(0)
    val alreadyPlaced =
      child.left == target.left && child.top == target.top &&
        child.right == target.right && child.bottom == target.bottom
    if (alreadyPlaced) {
      if (debugLogging) Log.i(LOG_TAG, "[PLACE] dispatch skipped already placed target=$target")
      return
    }

    child.layout(target.left, target.top, target.right, target.bottom)
    if (debugLogging) {
      Log.i(
        LOG_TAG,
        "[PLACE] placed index=0 class=${child.javaClass.simpleName} childCount=$childCount " +
          "target=$target",
      )
    }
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
