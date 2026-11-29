package ru.slovopropovedi.insetsync

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class InsetSyncModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("InsetSync")

    View(InsetSyncView::class) {
      Name("InsetSyncView")

      Events("onInsetsChanged")

      Prop("debugLogging") { view: InsetSyncView, enabled: Boolean ->
        view.debugLogging = enabled
      }

      Prop("edges") { view: InsetSyncView, edges: List<String>? ->
        view.setEdges(edges)
      }

      // The wrapper passes its applied insets in px on every commit that changes
      // them: the placement target stays the dispatched WindowInsets, the prop is
      // the "a commit landed" trigger that re-insets the content after Fabric
      // re-laid it at the full Yoga box (the committed padding has no laterals).
      Prop("paddingInsets") { view: InsetSyncView, insets: Map<String, Int>? ->
        view.setPaddingInsets(insets)
      }

      OnViewDidUpdateProps { view: InsetSyncView ->
        view.placeAfterCommit()
      }
    }
  }
}
