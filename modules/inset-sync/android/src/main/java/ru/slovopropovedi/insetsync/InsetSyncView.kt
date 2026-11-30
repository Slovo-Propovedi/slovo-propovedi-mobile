package ru.slovopropovedi.insetsync

import android.content.Context
import android.content.res.Configuration
import android.os.SystemClock
import android.util.Log
import android.view.ViewTreeObserver
import android.view.WindowInsets
import android.widget.LinearLayout
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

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
 * ([InsetMetrics.applied] includes the navigation-bar laterals). The placement
 * then bridges the frames before that commit and re-asserts the box after it.
 *
 * The view also emits [INSET_SYNC_EVENT_NAME] as an `RCTDeviceEventEmitter`
 * device event so the JS wrapper can teach the per-orientation cache a trusted
 * early value. The channel is deliberate: an Expo/Fabric view event is pumped
 * by the main thread's Choreographer and lags ~1 s after a rotation while the
 * window is being relaid out, whereas the device event lands in ~10 ms. `edges`
 * mirrors the SafeAreaView API: only the toggled sides are applied and placed
 * (bottom is never applied — the bottom chrome has its own latch). Insets are
 * left unconsumed for descendants.
 *
 * The dispatch placement alone is not enough: Fabric can re-lay the container
 * between the dispatch and the JS dimension commit, so [placeAfterCommit]
 * re-places after each props update (an idempotent no-op once Yoga's box equals
 * the placement target). A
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

  private var edges: Set<String> = ALL_EDGES
  private var insets = InsetEdges(0, 0, 0, 0)

  /**
   * The view frame captured at the insets dispatch. Its orientation decides
   * which frames may use the stored [insets]: the insets dispatch can flip to
   * the new orientation before the view resizes, so the captured frame may
   * still belong to the previous orientation. `null` until a dispatch carries a
   * laid-out frame: an inset dispatch may arrive before the first layout (0x0),
   * and such a pair has no usable box.
   */
  private var dispatchedFrame: FrameSize? = null
  private var lastDispatchAtMs = 0L
  private var globalLayoutObserver: ViewTreeObserver? = null
  private var commitPlacementPending = false

  private val globalLayoutListener = ViewTreeObserver.OnGlobalLayoutListener {
    placeContent()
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
    placeContent()
  }

  /**
   * Called by the JS wrapper on every commit that changes the applied insets.
   * The placed box is still computed from the last dispatched [insets]; the
   * committed values are informational. The flag makes the following
   * [placeAfterCommit] re-assert the placement after the commit (an idempotent
   * no-op once Yoga's box equals the target).
   */
  fun setPaddingInsets(next: Map<String, Int>?) {
    commitPlacementPending = true
  }

  /**
   * Re-asserts the placement after a JS props update. Fabric groups a batch's
   * layout instructions AFTER its props updates, so a direct placement here
   * would be overwritten by the child's own UpdateLayout in the same batch;
   * posting defers it past the whole mount, so the commit's Yoga box is
   * re-inset before the frame is drawn.
   */
  fun placeAfterCommit() {
    if (!commitPlacementPending) return

    commitPlacementPending = false
    post { placeContent() }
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

    // Synchronous bridge: no JS round-trip, so the first frame is already placed.
    applyPadding()
    placeContent()
    logDispatch(metrics)
    emitInsets(metrics)
    return super.onApplyWindowInsets(insets)
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    super.onLayout(changed, l, t, r, b)
    // Android's own traversal may have positioned the child against this view's
    // padding, which can still be the pre-dispatch one, so the corrected frame
    // is applied before the pass is drawn.
    placeContent()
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
  private fun placeContent() {
    if (childCount == 0) return
    val dispatched = dispatchedFrame ?: return
    if (width == 0 || height == 0) return

    val current = FrameSize(width, height)
    val sameOrientation = dispatched.isLandscape() == current.isLandscape()
    if (!sameOrientation && hasLateralPadding()) return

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
    if (alreadyPlaced) return

    child.layout(target.left, target.top, target.right, target.bottom)
    // `layout()` only moves the frame; without a dirty region the previously
    // painted frame would stay on screen until something else redraws. Invalidate
    // the child for its new box and this view for the strip it vacated, so the
    // corrected frame is painted on the next vsync.
    child.invalidate()
    invalidate()
  }

  /**
   * Emits the applied insets through `RCTDeviceEventEmitter`, in raw pixels
   * (`{ top, left, right, frameWidth, frameHeight }`). The wrapper divides the
   * values by the pixel ratio and feeds both the event-first padding and the
   * per-orientation cache. The React instance may be gone (teardown, reload):
   * this bridge is cosmetic, so a missing context or a dropped event is never
   * allowed to crash the view.
   */
  private fun emitInsets(metrics: InsetMetrics) {
    val reactContext = context as? ReactContext ?: return
    val frame = FrameSize(width, height)
    val payload = Arguments.createMap().apply {
      putInt("top", metrics.applied.top)
      putInt("left", metrics.applied.left)
      putInt("right", metrics.applied.right)
      putInt("frameWidth", frame.width)
      putInt("frameHeight", frame.height)
    }

    try {
      reactContext.emitDeviceEvent(INSET_SYNC_EVENT_NAME, payload)
    } catch (error: Exception) {
      Log.w(LOG_TAG, "insets device event was dropped", error)
    }
  }

  private fun logDispatch(metrics: InsetMetrics) {
    if (!debugLogging) return

    val now = SystemClock.elapsedRealtime()
    val deltaMs = if (lastDispatchAtMs == 0L) 0L else now - lastDispatchAtMs
    lastDispatchAtMs = now
    Log.i(LOG_TAG, formatDispatch(metrics, edges, FrameSize(width, height), deltaMs))
  }
}

/** Landscape is strictly wider than tall; a square frame counts as portrait. */
private fun FrameSize.isLandscape() = width > height
