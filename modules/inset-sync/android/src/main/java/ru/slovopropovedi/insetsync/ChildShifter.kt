package ru.slovopropovedi.insetsync

import android.util.Log
import android.view.ViewGroup

/**
 * Moves the direct children to the target inset position for the frames before
 * the JS dimension commit.
 *
 * At a rotation the dispatch arrives ~15 ms before the commit, while the
 * children's Yoga frames still carry the wrapper's OLD padding. Shifting them
 * by `insets - reference` therefore lands them exactly where the new padding
 * will put them. The commit changes the wrapper's Yoga padding (the child's
 * frame changes, Fabric re-lays it at the correct position, overwriting the
 * shift) and lands the new reference, which resets [applied] to zero.
 *
 * `reference` is the committed Yoga padding in pixels; `applied` is the
 * cumulative shift written into the children since that reference arrived.
 * An unchanged reference never resets [applied] — a JS commit that re-sends
 * the same values must not make the next dispatch double the shift.
 *
 * PROTOTYPE: every step logs under [LOG_TAG] with the `[SHIFT]` prefix when
 * `debugLogging` is on. The logs exist to diagnose the device drift and are
 * not part of the final mechanism.
 */
internal class ChildShifter {
  var hasReference = false
    private set

  private var reference = InsetEdges(0, 0, 0, 0)
  private var applied = InsetEdges(0, 0, 0, 0)

  /**
   * Re-baselines the shift on the committed padding. Returns true when the
   * values actually changed (a re-dispatch is worth requesting then).
   */
  fun setReference(next: InsetEdges, debugLogging: Boolean): Boolean {
    val changed = !hasReference || next != reference
    if (debugLogging) {
      Log.i(
        LOG_TAG,
        "[SHIFT] setReference incoming=$next previous=$reference " +
          "hasReference=$hasReference changed=$changed",
      )
    }
    if (!changed) return false

    reference = next
    applied = InsetEdges(0, 0, 0, 0)
    hasReference = true
    return true
  }

  /**
   * Shifts every direct child by the increment between the target shift and the
   * shift already applied. Before the first reference everything is treated as
   * already at rest: no shift, which is safe at rest.
   */
  fun shiftChildren(parent: ViewGroup, insets: InsetEdges, edges: Set<String>, debugLogging: Boolean) {
    if (!hasReference) {
      if (debugLogging) Log.i(LOG_TAG, "[SHIFT] dispatch skipped: no reference")
      return
    }

    val target = InsetEdges(
      left = if (EDGE_LEFT in edges) insets.left - reference.left else 0,
      top = if (EDGE_TOP in edges) insets.top - reference.top else 0,
      right = if (EDGE_RIGHT in edges) insets.right - reference.right else 0,
      bottom = 0,
    )
    val appliedBefore = applied
    val increment = InsetEdges(
      left = target.left - appliedBefore.left,
      top = target.top - appliedBefore.top,
      right = target.right - appliedBefore.right,
      bottom = 0,
    )
    applied = target

    if (debugLogging) {
      Log.i(
        LOG_TAG,
        "[SHIFT] dispatch reference=$reference appliedBefore=$appliedBefore " +
          "target=$target increment=$increment",
      )
      logChildFrames(parent, "before")
    }

    if (increment == InsetEdges(0, 0, 0, 0)) return
    for (index in 0 until parent.childCount) {
      val child = parent.getChildAt(index)
      // The bottom edge never shifts: the bottom chrome has its own latch.
      child.layout(
        child.left + increment.left,
        child.top + increment.top,
        child.right - increment.right,
        child.bottom,
      )
    }

    if (debugLogging) logChildFrames(parent, "after")
  }

  private fun logChildFrames(parent: ViewGroup, phase: String) {
    for (index in 0 until parent.childCount) {
      val child = parent.getChildAt(index)
      Log.i(
        LOG_TAG,
        "[SHIFT] child $phase index=$index class=${child.javaClass.simpleName} " +
          "frame=(${child.left},${child.top},${child.right},${child.bottom})",
      )
    }
  }
}
