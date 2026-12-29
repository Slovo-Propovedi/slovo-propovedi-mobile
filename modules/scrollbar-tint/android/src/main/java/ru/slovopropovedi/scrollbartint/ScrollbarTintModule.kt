package ru.slovopropovedi.scrollbartint

import android.annotation.TargetApi
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.Drawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.View
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.WeakHashMap

private const val TAG = "ScrollbarTint"
private const val MIN_THUMB_TINT_SDK = 29

class ScrollbarTintModule : Module() {
  // Main-thread only (both call paths below run on the main looper). Weak keys let
  // destroyed views be GC'd; containsKey distinguishes a saved null from unsaved.
  private val originalDrawables = WeakHashMap<View, Drawable?>()
  private val mainHandler = Handler(Looper.getMainLooper())

  @TargetApi(29)
  private fun applyThumbColor(viewTag: Int, color: Int?) {
    val view = try {
      appContext.findView<View>(viewTag)
    } catch (e: Exception) {
      Log.w(TAG, "Failed to resolve view for scrollbar tint", e)
      null
    } ?: return

    try {
      if (color == null) {
        if (!originalDrawables.containsKey(view)) return
        val original = originalDrawables.remove(view)
        view.setVerticalScrollbarThumbDrawable(original)
      } else {
        if (!originalDrawables.containsKey(view)) {
          originalDrawables[view] = view.verticalScrollbarThumbDrawable
        }
        view.setVerticalScrollbarThumbDrawable(ColorDrawable(color))
      }
      view.invalidate()
    } catch (e: Exception) {
      // Cosmetic bridge: a detached view or lost runtime must never crash the app.
      Log.w(TAG, "Failed to apply scrollbar tint", e)
    }
  }

  private fun dispatchThumbColor(viewTag: Int, color: Int?) {
    if (Build.VERSION.SDK_INT < MIN_THUMB_TINT_SDK) return

    if (Looper.myLooper() == Looper.getMainLooper()) {
      applyThumbColor(viewTag, color)
    } else {
      mainHandler.post { applyThumbColor(viewTag, color) }
    }
  }

  override fun definition() = ModuleDefinition {
    Name("ScrollbarTint")

    Function("setVerticalScrollThumbColor") { viewTag: Int, color: Int? ->
      dispatchThumbColor(viewTag, color)
    }
  }
}
