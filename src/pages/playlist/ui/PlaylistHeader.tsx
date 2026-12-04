import { type ReactElement } from 'react'
import { Text, View } from 'react-native'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { createHeaderStyles } from './headerStyles'
import { PlaylistDescription } from './PlaylistDescription'
import { PlaylistHeroCover } from './PlaylistHeroCover'
import { PlaylistHeroGradient } from './PlaylistHeroGradient'

/**
 * Playlist hero + info block. The cover keeps clear artwork at the top; the info
 * gradient then ramps across the seam, the title and the controls row, with the
 * solid dominant starting below the play row. The title sits directly over the
 * hero gradient, then the expandable description and the inset hairline divider.
 * The block itself stays transparent: the page background owns the palette color.
 * @param props - Playlist metadata, palette and the composed controls row.
 * @param props.artwork - Playlist artwork URI, or null/undefined without artwork.
 * @param props.blurhash - Playlist cover BlurHash shown while the artwork loads.
 * @param props.controls - Composed hero controls row.
 * @param props.description - Playlist description, if any.
 * @param props.headerImageHeight - Capped visible hero cover height.
 * @param props.imageHeight - Original cover height; decodes the placeholder at the source aspect.
 * @param props.imageWidth - Original cover width; decodes the placeholder at the source aspect.
 * @param props.palette - Resolved artwork palette.
 * @param props.reserveHeight - Cropped top reserve that fills the pull gap.
 * @param props.title - Playlist title.
 */
export const PlaylistHeader = ({
  artwork,
  blurhash,
  controls,
  description,
  headerImageHeight,
  imageHeight,
  imageWidth,
  palette,
  reserveHeight,
  title,
}: {
  artwork: null | string | undefined
  /** Playlist cover BlurHash for the hero while the artwork loads. */
  blurhash?: null | string
  controls: ReactElement
  description?: string
  headerImageHeight: number
  /** Original cover height; decodes the placeholder at the source aspect. */
  imageHeight?: null | number
  /** Original cover width; decodes the placeholder at the source aspect. */
  imageWidth?: null | number
  palette: ArtworkPaletteResult
  reserveHeight: number
  title: string
}) => {
  const headerStyles = createHeaderStyles(palette)

  return (
    <View>
      <PlaylistHeroCover
        artwork={artwork}
        blurhash={blurhash}
        imageWidth={imageWidth}
        imageHeight={imageHeight}
        height={headerImageHeight}
        reserveHeight={reserveHeight}
      />
      <View style={headerStyles.gradientZone}>
        <PlaylistHeroGradient
          bottomColor={palette.bottomColor}
          primaryColor={palette.primaryColor}
        />
        <Text style={headerStyles.title}>{title}</Text>
        {controls}
      </View>
      <View style={headerStyles.solidZone}>
        {description ? <PlaylistDescription palette={palette} text={description} /> : null}
        <View style={headerStyles.divider} />
      </View>
    </View>
  )
}
