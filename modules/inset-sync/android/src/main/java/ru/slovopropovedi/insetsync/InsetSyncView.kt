package ru.slovopropovedi.insetsync

import android.content.Context
import android.content.res.Configuration
import android.os.Build
import android.os.SystemClock
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.widget.FrameLayout
import android.widget.LinearLayout
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

private const val LOG_TAG = "INSETSYNC"
private const val EDGE_TOP = "top"
private const val EDGE_LEFT = "left"
private const val EDGE_RIGHT = "right"
private val ALL_EDGES = setOf(EDGE_TOP, EDGE_LEFT, EDGE_RIGHT)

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
 * Production padding authority for the top and lateral safe-area insets: reads
 * the WindowInsets of the system dispatch in [onApplyWindowInsets] and applies
 * them synchronously, with no JS round-trip.
 *
 * The insets live on an INTERNAL `FrameLayout` (created here, invisible to
 * React) as layout margins instead of this view's own padding: React commits
 * its own padding/layout on the managed view at the next JS commit, which wiped
 * the prototype's `setPadding`, while the internal child is never rewritten.
 * React children are re-parented into it, so their Yoga frames stay relative to
 * the inset content box and the native geometry survives every commit.
 *
 * The managed view itself is a `LinearLayout`, but its child accessors are
 * proxied to the frame's children for React's mounting pass. Its own
 * measure/layout pass therefore cannot walk the children (they carry
 * `FrameLayout` params), so this class sizes and places the frame in
 * [onMeasure]/[onLayout] instead.
 *
 * `edges` mirrors the SafeAreaView API: only the toggled sides are applied
 * (bottom is never applied — the bottom chrome has its own latch). Defaults to
 * all three so a view without the prop keeps the prototype behaviour.
 *
 * Insets are left unconsumed: the system keeps dispatching them to descendants.
 */
class InsetSyncView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var debugLogging = false

  private val content = FrameLayout(context)

  // The one instance shared with [content] and mutated in place: the ExpoView is a
  // LinearLayout, so a foreign params type would be cast and thrown in its layout pass.
  private val contentParams =
    LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.MATCH_PARENT,
    )
  private var edges: Set<String> = ALL_EDGES
  private var appliedInsets = InsetEdges(0, 0, 0, 0)
  private var lastDispatchAtMs = 0L

  init {
    fitsSystemWindows = false
    super.addView(content, -1, contentParams)
  }

  /** Selects which insets are applied; re-applies them on change. */
  fun setEdges(next: List<String>?) {
    val normalized = next?.map { it.lowercase() }?.toSet() ?: ALL_EDGES
    if (normalized == edges) return

    edges = normalized
    applyMargins()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    requestApplyInsets()
  }

  override fun onApplyWindowInsets(insets: WindowInsets): WindowInsets {
    val metrics = readMetrics(insets)
    appliedInsets = metrics.applied
    applyMargins()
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

  // React manages its children as if they were direct children of this view; the
  // internal frame is the real parent, so every child operation is proxied into it.
  override fun addView(child: View?, index: Int, params: ViewGroup.LayoutParams?) {
    if (child === content) {
      super.addView(child, index, params)
      return
    }

    if (child != null) content.addView(child, index, params)
  }

  override fun removeViewAt(index: Int) {
    content.removeViewAt(index)
  }

  override fun removeView(child: View?) {
    if (child !== content) content.removeView(child)
  }

  override fun getChildCount(): Int = content.childCount

  override fun getChildAt(index: Int): View? = content.getChildAt(index)

  // The LinearLayout pass would walk the proxied children above and cast their
  // FrameLayout params; measuring and placing the frame here bypasses it.
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val width = MeasureSpec.getSize(widthMeasureSpec)
    val height = MeasureSpec.getSize(heightMeasureSpec)
    val horizontalMargins = contentParams.leftMargin + contentParams.rightMargin
    val verticalMargins = contentParams.topMargin + contentParams.bottomMargin

    content.measure(
      MeasureSpec.makeMeasureSpec(maxOf(0, width - horizontalMargins), MeasureSpec.EXACTLY),
      MeasureSpec.makeMeasureSpec(maxOf(0, height - verticalMargins), MeasureSpec.EXACTLY),
    )
    setMeasuredDimension(width, height)
  }

  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
    content.layout(
      contentParams.leftMargin,
      contentParams.topMargin,
      contentParams.leftMargin + content.measuredWidth,
      contentParams.topMargin + content.measuredHeight,
    )
  }

  private fun applyMargins() {
    val left = if (EDGE_LEFT in edges) appliedInsets.left else 0
    val top = if (EDGE_TOP in edges) appliedInsets.top else 0
    val right = if (EDGE_RIGHT in edges) appliedInsets.right else 0
    if (contentParams.leftMargin == left &&
      contentParams.topMargin == top &&
      contentParams.rightMargin == right
    ) {
      return
    }

    contentParams.setMargins(left, top, right, 0)
    requestLayout()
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
        "right=${applied.right} bottom=${applied.bottom} edges=${edges.joinToString(",")} " +
        "frame=${width}x${height} status=${metrics.status} cutout=${metrics.cutout} " +
        "nav=${metrics.navigation}"
    )
  }

  private companion object {
    val EMPTY_EDGES = InsetEdges(0, 0, 0, 0)
  }
}
