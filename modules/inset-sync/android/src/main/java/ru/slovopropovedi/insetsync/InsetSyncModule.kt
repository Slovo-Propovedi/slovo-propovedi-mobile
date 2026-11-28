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

      // Declared but not passed from JS: the echo of the emitted insets was
      // removed, so the setter only re-applies whatever values it is given.
      Prop("paddingInsets") { view: InsetSyncView, insets: Map<String, Int>? ->
        view.setPaddingInsets(insets)
      }

      // Props arrive after the view is attached: force one fresh dispatch so the
      // first logged line and the synchronous padding are never lost to the
      // prop-application race.
      OnViewDidUpdateProps { view: InsetSyncView ->
        view.requestApplyInsets()
      }
    }
  }
}
