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
 * computed directly from the view's own size and the committed Yoga padding —
 * no baseline, no delta. The wrapper renders one Yoga-managed container, so the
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
 *
 * The placement target is ALWAYS the committed Yoga padding: the container's
 * frame is `(committed.left, committed.top, width − committed.right, height)`,
 * exactly the box Yoga measured the content with. The dispatched insets keep
 * their other roles — the synchronous [setPadding] bridge for the background
 * bars and the emitted event that feeds the JS cache — but they never drive the
 * placement. After a rotation the dispatched insets belong to the new frame
 * while Yoga's measures still come from the previous commit's padding, so a
 * frame placed from them contradicts the measures and leaves an empty strip on
 * one side. Following the committed padding keeps the frame and the measures
 * consistent in both transition directions (narrow-consistent → correct on
 * commit for landscape→portrait, full-width-consistent → inset for the
 * reverse), and the JS commit ships the new prop together with the style, so
 * the placement follows it on the next commit. Without a committed value (cold
 * start before the first render's prop) there is no truthful box and the
 * placement is skipped, leaving it to Yoga.
 */
class InsetSyncView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var debugLogging = false

  private var edges: Set<String> = ALL_EDGES
  private var insets = InsetEdges(0, 0, 0, 0)

  /**
   * The wrapper's ACTUAL committed Yoga padding (px, edges filtered), sent with
   * every commit that changes the applied insets. It is the ONLY placement
   * source: it is the padding the Fabric relayout measured the content with, so
   * the container frame placed against it always matches Yoga's measures — no
   * orientation bookkeeping needed. `null` until the first commit: the wrapper
   * sends the prop from the same render that commits the style, so the two
   * travel together and cannot disagree; if a render ever commits a style
   * without a prop update, the values self-correct on the next commit.
   */
  private var committedInsets: InsetEdges? = null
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
   * The values are the wrapper's actual committed Yoga padding (px, edges
   * filtered), so they are stored as [committedInsets] — the placement target,
   * i.e. exactly the box Yoga measured the content with. The flag makes the
   * following [placeAfterCommit] re-assert the placement after the commit (an
   * idempotent no-op once Yoga's box equals the target).
   */
  fun setPaddingInsets(next: Map<String, Int>?) {
    committedInsets = next?.let {
      InsetEdges(
        left = it["left"] ?: 0,
        top = it["top"] ?: 0,
        right = it["right"] ?: 0,
        bottom = 0,
      )
    }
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
    if (newConfig != null) {
      // +0 ms: the frame-only event lets the JS wrapper commit the TARGET
      // orientation's cached padding before the first drawn frame (the insets
      // dispatch lands +43…153 ms later and stays authoritative).
      emitEarlyFrame(newConfig)
      // Pull the authoritative WindowInsets dispatch closer to the config
      // change: it reconciles the early frame (±1 dp) and writes the slot.
      requestApplyInsets()
    }
    if (debugLogging) {
      Log.i(LOG_TAG, formatConfigurationChange(newConfig?.orientation, FrameSize(width, height)))
    }
  }

  /**
   * Emits the EARLY frame-only rotation event at the configuration change
   * (+0 ms): the NEW frame and orientation WITHOUT insets — they are not
   * dispatched yet, and the payload's lack of inset fields is what tells the JS
   * wrapper to record a frame only. The wrapper then reads the target
   * orientation's already-cached insets slot, so its padding commits before the
   * first drawn frame; the real dispatch lands afterwards and stays
   * authoritative (it reconciles this frame's ±1 dp and writes the slot).
   *
   * The frame prefers the view's display metrics (whole pixels) when they
   * already describe the new orientation; a stale snapshot would pair outgoing
   * dimensions with the new orientation, so it falls back to the NEW
   * configuration's dp dimensions (guaranteed to belong to [config]). A frame
   * neither source aligns with the new orientation is not emitted — the
   * dispatch still follows and today's path takes over.
   */
  private fun emitEarlyFrame(config: Configuration) {
    val frame = resolveEarlyFrame(config) ?: return
    val reactContext = context as? ReactContext ?: return
    val orientation =
      if (config.orientation == Configuration.ORIENTATION_LANDSCAPE) {
        ORIENTATION_LANDSCAPE
      } else {
        ORIENTATION_PORTRAIT
      }
    val payload = Arguments.createMap().apply {
      putInt("frameWidth", frame.width)
      putInt("frameHeight", frame.height)
      putString("orientation", orientation)
    }

    if (debugLogging) {
      Log.i(LOG_TAG, formatEarlyFrame(orientation, frame))
    }
    try {
      reactContext.emitDeviceEvent(INSET_SYNC_FRAME_EVENT_NAME, payload)
    } catch (error: Exception) {
      Log.w(LOG_TAG, "frame device event was dropped", error)
    }
  }

  /**
   * The frame of [config]: display metrics when they already describe the new
   * orientation (whole pixels, matching the view's eventual size), otherwise
   * the new configuration's dp dimensions converted back to px. Returns `null`
   * when neither source agrees with the new orientation — a stale or
   * degenerate frame must not reach the store, because the wrapper keys its
   * insets slot by the frame's own orientation.
   */
  private fun resolveEarlyFrame(config: Configuration): FrameSize? {
    val metrics = resources.displayMetrics
    val landscape = config.orientation == Configuration.ORIENTATION_LANDSCAPE
    val fromMetrics = FrameSize(metrics.widthPixels, metrics.heightPixels)
    if (
      fromMetrics.width > 0 && fromMetrics.height > 0 &&
      (fromMetrics.width > fromMetrics.height) == landscape
    ) return fromMetrics

    val width = Math.round(config.screenWidthDp * metrics.density)
    val height = Math.round(config.screenHeightDp * metrics.density)
    if (width <= 0 || height <= 0 || (width > height) != landscape) return null

    return FrameSize(width, height)
  }

  private fun applyPadding() {
    val left = if (EDGE_LEFT in edges) insets.left else 0
    val top = if (EDGE_TOP in edges) insets.top else 0
    val right = if (EDGE_RIGHT in edges) insets.right else 0
    if (paddingLeft == left && paddingTop == top && paddingRight == right) return

    setPadding(left, top, right, 0)
  }

  /**
   * Places the single content child at the box defined by the COMMITTED Yoga
   * padding: `(committed.left, committed.top, width − committed.right, height)`,
   * edges-filtered. That is exactly the box Yoga measured the content with, so
   * the frame always matches the measures — in both transition directions and
   * at rest. The dispatched insets are deliberately not a placement source:
   * after a rotation they describe the new frame while Yoga's measures still
   * come from the previous commit's padding, so placing from them leaves an
   * empty strip on one side (the four-stage L→P artifact). Without a committed
   * value (cold start before the first render's prop) there is no truthful box
   * and the placement is skipped, leaving it to Yoga.
   *
   * Disabled edges contribute zero; the bottom is never padded (its chrome has
   * its own latch). An already placed frame is left untouched, so every call is
   * idempotent: a layout traversal that rebuilt the frame with the pre-commit
   * Yoga padding (Fabric, or Android's own LinearLayout pass against
   * pre-dispatch padding) is corrected before that frame is drawn, and the
   * commit's own props update re-places against the new committed values.
   * Every actual change also invalidates the child: `layout()` alone moves the
   * frame but leaves the previously painted one on screen. `layout()` does not
   * request a new pass, so re-placement never loops.
   */
  private fun placeContent() {
    if (childCount == 0) return
    if (width == 0 || height == 0) return
    val committed = committedInsets ?: return

    val target = InsetEdges(
      left = if (EDGE_LEFT in edges) committed.left else 0,
      top = if (EDGE_TOP in edges) committed.top else 0,
      right = width - if (EDGE_RIGHT in edges) committed.right else 0,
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
