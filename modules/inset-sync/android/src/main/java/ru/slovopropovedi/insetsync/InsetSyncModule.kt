package ru.slovopropovedi.insetsync

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class InsetSyncModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("InsetSync")

    View(InsetSyncView::class) {
      Name("InsetSyncView")

      // The insets leave the view as an RCTDeviceEventEmitter device event
      // (InsetSyncView.emitInsets), not as an Expo view event: a Fabric view
      // event rides the UI-frame event beat and lags behind a rotation's
      // main-thread relayout.

      Prop("debugLogging") { view: InsetSyncView, enabled: Boolean ->
        view.debugLogging = enabled
      }

      Prop("edges") { view: InsetSyncView, edges: List<String>? ->
        view.setEdges(edges)
      }

      // The wrapper passes its applied insets in px on every commit that changes
      // them. They are the actual committed Yoga padding and the ONLY placement
      // source: placing against them keeps the container frame equal to the box
      // Yoga measured, in both rotation directions and at rest. The prop also
      // acts as the "a commit landed" trigger that re-asserts the placement
      // after Fabric re-laid the content (an idempotent no-op once Yoga's box
      // equals it).
      Prop("paddingInsets") { view: InsetSyncView, insets: Map<String, Int>? ->
        view.setPaddingInsets(insets)
      }

      OnViewDidUpdateProps { view: InsetSyncView ->
        view.placeAfterCommit()
      }
    }
  }
}
