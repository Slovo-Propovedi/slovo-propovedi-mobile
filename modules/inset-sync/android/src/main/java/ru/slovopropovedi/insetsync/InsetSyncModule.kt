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

      // The wrapper's committed Yoga padding in px: the baseline for the native
      // child shift. It changes with the dimension commit, so a reference change
      // (and only a change) asks for one fresh dispatch.
      Prop("paddingInsets") { view: InsetSyncView, insets: Map<String, Int>? ->
        view.setPaddingInsets(insets)
      }

      // Props arrive after the view is attached: force one fresh dispatch so the
      // first logged line and the synchronous padding are never lost to the
      // prop-application race.
      OnViewDidUpdateProps { view: InsetSyncView ->
        if (view.consumeReferenceChanged()) view.requestApplyInsets()
      }
    }
  }
}
