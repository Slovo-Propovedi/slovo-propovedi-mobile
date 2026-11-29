package ru.slovopropovedi.insetsync

import android.content.Context
import android.content.res.Configuration
import android.os.SystemClock
import android.util.Log
import android.view.ViewTreeObserver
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
 *
 * The dispatch placement alone is not enough: Fabric can re-lay the container
 * between the dispatch and the JS dimension commit, using the wrapper's OLD
 * Yoga padding. A [ViewTreeObserver.OnGlobalLayoutListener] re-places the
 * container after every layout traversal, before the frame is drawn, so a
 * "wipe" pass is corrected within the same frame. Placement only happens for
 * the frame the current insets were dispatched with: a transient (new size, old
 * insets) pair has no correct box and is left to Yoga. Re-placement converges
 * once the commit lands: the Yoga frame equals the placement box and every
 * later traversal is a single frame comparison.
 */
class InsetSyncView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var debugLogging = false

  private val onInsetsChanged by EventDispatcher<Map<String, Any>>()

  private var edges: Set<String> = ALL_EDGES
  private var insets = InsetEdges(0, 0, 0, 0)

  /**
   * The view frame the stored [insets] were dispatched with — the only size at
   * which their placement box is correct. `null` until a dispatch carries a
   * laid-out frame: an inset dispatch may arrive before the first layout (0x0),
   * and such a pair has no usable box.
   */
  private var dispatchedFrame: FrameSize? = null
  private var lastDispatchAtMs = 0L
  private var globalLayoutObserver: ViewTreeObserver? = null

  private val globalLayoutListener = ViewTreeObserver.OnGlobalLayoutListener {
    placeContent(PlacementSource.TRAVERSAL)
  }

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
    placeContent(PlacementSource.EXPLICIT)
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
    val observer = viewTreeObserver
    globalLayoutObserver = observer
    observer.addOnGlobalLayoutListener(globalLayoutListener)
    requestApplyInsets()
  }

  override fun onDetachedFromWindow() {
    globalLayoutObserver?.removeOnGlobalLayoutListener(globalLayoutListener)
    globalLayoutObserver = null
    super.onDetachedFromWindow()
  }

  override fun onApplyWindowInsets(insets: WindowInsets): WindowInsets {
    val metrics = readMetrics(insets)
    this.insets = metrics.applied
    val frame = FrameSize(width, height)
    dispatchedFrame = if (frame.width > 0 && frame.height > 0) frame else null

    if (debugLogging) {
      Log.i(
        LOG_TAG,
        "[PLACE] onApplyWindowInsets insets=${metrics.applied} " +
          "padding=($paddingLeft,$paddingTop,$paddingRight,$paddingBottom) size=${width}x$height",
      )
    }

    // Synchronous bridge: no JS round-trip, so the first frame is already placed.
    applyPadding()
    placeContent(PlacementSource.EXPLICIT)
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
   * view's own size and the dispatched insets. Placement needs a consistent
   * (insets, frame) pair: the insets are valid only for the frame they arrived
   * with, so a transient Fabric frame of another size has no correct box and is
   * skipped — Yoga owns those frames until the next dispatch pairs fresh values.
   * Disabled edges contribute zero; the bottom is never padded (its chrome has
   * its own latch). An already placed frame is left untouched, so every call is
   * idempotent: the dispatch places the first frame, and a later layout
   * traversal that rebuilt the frame with the pre-commit Yoga padding is
   * corrected before that frame is drawn. `layout()` does not request a new
   * pass, so re-placement never loops.
   */
  private fun placeContent(source: PlacementSource) {
    if (childCount == 0) return
    val frame = dispatchedFrame ?: return
    if (width == 0 || height == 0) return

    val current = FrameSize(width, height)
    if (current != frame) {
      if (debugLogging) {
        Log.i(LOG_TAG, "[PLACE] skip: frame mismatch current=$current dispatched=$frame")
      }
      return
    }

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
      if (debugLogging && source == PlacementSource.EXPLICIT) {
        Log.i(LOG_TAG, "[PLACE] dispatch skipped already placed target=$target")
      }
      return
    }

    val previous = if (debugLogging) {
      "(${child.left},${child.top},${child.right},${child.bottom})"
    } else {
      ""
    }
    child.layout(target.left, target.top, target.right, target.bottom)
    if (!debugLogging) return

    when (source) {
      PlacementSource.EXPLICIT ->
        Log.i(
          LOG_TAG,
          "[PLACE] placed index=0 class=${child.javaClass.simpleName} childCount=$childCount " +
            "target=$target",
        )
      // The dispatch had placed this frame; a traversal rebuilt it differently
      // (Fabric re-layout with the old Yoga padding before the JS commit). This
      // line is the wipe count for the validation session.
      PlacementSource.TRAVERSAL ->
        Log.i(LOG_TAG, "[PLACE] wipe-correction: frame was $previous → $target")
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

/**
 * Origin of a placement: [EXPLICIT] paths (inset dispatch, `edges` change) log
 * every placement; [TRAVERSAL] (the global layout listener) logs corrections only.
 */
private enum class PlacementSource { EXPLICIT, TRAVERSAL }
