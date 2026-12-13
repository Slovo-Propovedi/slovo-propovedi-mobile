import { useEffect } from 'react'
import { type GlideByStep, type SliderGlideStepRef } from './sliderScroll.types'

// Publishes the list's imperative step handle to the slider root, which owns
// the keydown handler: the root sits above the virtualized list, so it cannot
// create the step itself but must call it.
export const usePublishGlideStep = (
  glideByStepRef: SliderGlideStepRef,
  glideByStep: GlideByStep,
) => {
  useEffect(() => {
    glideByStepRef.current = glideByStep

    return () => {
      glideByStepRef.current = null
    }
  }, [glideByStep, glideByStepRef])
}
