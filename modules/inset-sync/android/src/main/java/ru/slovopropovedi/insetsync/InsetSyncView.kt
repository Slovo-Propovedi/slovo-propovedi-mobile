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
 * placement can never move an auxiliary view (blur target, splash probe). On
 * Android the laterals live ONLY here: the committed Yoga padding carries the
 * top only, so Fabric's commit-less resize relayout always measures the content
 * full-width and the laterals are re-applied on dispatch, on every traversal
 * and after every commit.
 *
 * The view also emits [onInsetsChanged] so the JS wrapper can teach the
 * per-orientation cache a trusted early value. `edges` mirrors the
 * SafeAreaView API: only the toggled sides are applied and placed (bottom is
 * never applied — the bottom chrome has its own latch). Insets are left
 * unconsumed for descendants.
 *
 * The dispatch placement alone is not enough: Fabric can re-lay the container
 * between the dispatch and the JS dimension commit, and every commit re-lays
 * the single child at the full Yoga box (the committed padding has no laterals),
 * so [placeAfterCommit] re-places after each props update. A
 * [ViewTreeObserver.OnGlobalLayoutListener] re-places the container after every
 * layout traversal, this view's own layout pass re-places it too (LinearLayout
 * may position the child against pre-dispatch padding), and every actual change
 * invalidates the child so the corrected frame is painted on the next vsync.
 * Placement only happens when the insets fit the current frame: a lateral-free
 * box is orientation-agnostic (valid in either orientation), while a
 * lateral-padded box is placed only on a landscape frame — the insets dispatch
 * may flip orientation before the view resizes, so the frame captured at
 * dispatch is not authoritative.
 */
class InsetSyncView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var debugLogging = false

  private val onInsetsChanged by EventDispatcher<Map<String, Any>>()

  private var edges: Set<String> = ALL_EDGES
  private var insets = InsetEdges(0, 0, 0, 0)

  /**
   * The view frame captured at the insets dispatch. Its size is diagnostic; its
   * ORIENTATION decides which frames may use the stored [insets]: the insets
   * dispatch can flip to the new orientation before the view resizes, so the
   * captured frame may still belong to the previous orientation. `null` until a
   * dispatch carries a laid-out frame: an inset dispatch may arrive before the
   * first layout (0x0), and such a pair has no usable box.
   */
  private var dispatchedFrame: FrameSize? = null
  private var lastDispatchAtMs = 0L
  private var globalLayoutObserver: ViewTreeObserver? = null
  private var commitPlacementPending = false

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
   * Called by the JS wrapper on every commit that changes the applied insets.
   * The placed box is still computed from the last dispatched [insets] — the
   * committed values are informational and only logged. The flag makes the
   * following [placeAfterCommit] re-assert the placement after the commit.
   */
  fun setPaddingInsets(next: Map<String, Int>?) {
    commitPlacementPending = true
    if (!debugLogging || next == null) return

    Log.i(LOG_TAG, "[PLACE] commit insets=(${next["left"]},${next["top"]},${next["right"]})")
  }

  /**
   * Re-asserts the placement after a JS props update. Fabric groups a batch's
   * layout instructions AFTER its props updates, so a direct placement here
   * would be overwritten by the child's own UpdateLayout in the same batch;
   * posting defers it past the whole mount, so the full-width Yoga box the
   * commit restored is re-inset before the frame is drawn.
   */
  fun placeAfterCommit() {
    if (!commitPlacementPending) return

    commitPlacementPending = false
    post { placeContent(PlacementSource.COMMIT) }
  }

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
   *
   * Android's own traversal also runs the placement: LinearLayout positions the
   * child against this view's padding, which can still be the pre-dispatch one,
   * so a corrected frame is applied before the pass is drawn. The global layout
   * listener stays as the post-traversal safety net.
   */
  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
    logLayoutPass(changed, l, t, r, b)
    placeContent(PlacementSource.ON_LAYOUT)
  }

  private fun logLayoutPass(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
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

  /** Laterals the placement box actually applies: an excluded edge cannot make it orientation-sensitive. */
  private fun hasLateralPadding(): Boolean =
    (EDGE_LEFT in edges && insets.left > 0) || (EDGE_RIGHT in edges && insets.right > 0)

  /**
   * Places the single content child at the padded content box, directly from the
   * view's own size and the dispatched insets. The insets must fit the current
   * frame: a box without lateral padding is orientation-agnostic (it is just the
   * frame shifted down by the top inset), so it is placed even when the frame
   * captured at dispatch still described the previous orientation — the insets
   * dispatch flips before the view resizes. A box WITH lateral padding belongs
   * to a landscape window and is placed only when the current frame is landscape
   * too; a genuinely mixed pair has no correct box and is left to Yoga.
   * Disabled edges contribute zero; the bottom is never padded (its chrome has
   * its own latch). An already placed frame is left untouched, so every call is
   * idempotent: the dispatch places the first frame, and a later layout
   * traversal that rebuilt the frame with the pre-commit Yoga padding (Fabric,
   * or Android's own LinearLayout pass against pre-dispatch padding) is
   * corrected before that frame is drawn. Every actual change also invalidates
   * the child: `layout()` alone moves the frame but leaves the previously
   * painted one on screen. `layout()` does not request a new pass, so
   * re-placement never loops.
   */
  private fun placeContent(source: PlacementSource) {
    if (childCount == 0) return
    val dispatched = dispatchedFrame ?: return
    if (width == 0 || height == 0) return

    val current = FrameSize(width, height)
    val sameOrientation = dispatched.isLandscape() == current.isLandscape()
    if (!sameOrientation && hasLateralPadding()) {
      if (debugLogging) {
        Log.i(
          LOG_TAG,
          "[PLACE] skip: orientation mismatch current=$current dispatched=$dispatched " +
            "lateral=(${insets.left},${insets.right})",
        )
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
    // `layout()` only moves the frame; without a dirty region the previously
    // painted frame would stay on screen until something else redraws. Invalidate
    // the child for its new box and this view for the strip it vacated, so the
    // corrected frame is painted on the next vsync.
    child.invalidate()
    invalidate()
    if (!debugLogging) return

    when (source) {
      PlacementSource.EXPLICIT ->
        Log.i(
          LOG_TAG,
          "[PLACE] placed index=0 class=${child.javaClass.simpleName} childCount=$childCount " +
            "target=$target source=${source.tag} repaint=true",
        )
      // A later pass rebuilt the frame differently: Fabric re-layout with the old
      // Yoga padding, Android's own LinearLayout pass against pre-dispatch
      // padding, or the commit's full-box re-lay. This line is the wipe count for
      // the validation session.
      PlacementSource.COMMIT, PlacementSource.TRAVERSAL, PlacementSource.ON_LAYOUT ->
        Log.i(
          LOG_TAG,
          "[PLACE] wipe-correction: frame was $previous → $target " +
            "source=${source.tag} repaint=true",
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

/**
 * Origin of a placement: [EXPLICIT] paths (inset dispatch, `edges` change) log
 * every placement; [COMMIT] (the props-update hook), [TRAVERSAL] (the global
 * layout listener) and [ON_LAYOUT] (this view's own layout pass) log corrections
 * only.
 */
private enum class PlacementSource(val tag: String) {
  EXPLICIT("explicit"),
  COMMIT("commit"),
  TRAVERSAL("traversal"),
  ON_LAYOUT("onLayout"),
}

/** Landscape is strictly wider than tall; a square frame counts as portrait. */
private fun FrameSize.isLandscape() = width > height
