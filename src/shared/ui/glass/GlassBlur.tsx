import { type BlurTint, BlurView } from 'expo-blur'
import { StyleSheet, View } from 'react-native'
import { type BlurTargetRef } from './blurTargets'
import { GLASS } from './glass'

/**
 * Native backdrop-blur layer of the shared glass recipe. With `blurSize` the
 * BlurView is pinned to that fixed box anchored at the shell's bottom-left, so
 * a shell that resizes per frame (the morphing tab island) keeps the true live
 * geometry and clips a fixed blur band instead of resizing the BlurView.
 * @param root0 - Blur layer props.
 * @param root0.blurSize - Fixed blur box size; omit to fill the shell.
 * @param root0.blurSize.height - Fixed band height (dp).
 * @param root0.blurSize.width - Fixed band width (dp).
 * @param root0.blurTarget - Resolved backdrop target; `undefined` disables blur.
 * @param root0.intensity - Blur intensity from the glass recipe.
 * @param root0.tint - Light/dark blur tint.
 */
export const GlassBlur = ({
  blurSize,
  blurTarget,
  intensity,
  tint,
}: {
  blurSize?: { height: number; width: number }
  blurTarget?: BlurTargetRef
  intensity: number
  tint: BlurTint
}) => {
  const blur = (
    <BlurView
      tint={tint}
      intensity={intensity}
      blurTarget={blurTarget}
      style={StyleSheet.absoluteFill}
      // Ask for no native blur explicitly when there is no target: a dimezis
      // method without `blurTarget` makes expo-blur warn and fall back to `none`
      // anyway.
      blurMethod={blurTarget ? GLASS.blur.androidMethod : 'none'}
    />
  )
  if (blurSize === undefined) return blur

  return (
    <View
      pointerEvents='none'
      style={[styles.blurBox, { height: blurSize.height, width: blurSize.width }]}
    >
      {blur}
    </View>
  )
}

const styles = StyleSheet.create({
  blurBox: {
    bottom: 0,
    left: 0,
    position: 'absolute',
  },
})
