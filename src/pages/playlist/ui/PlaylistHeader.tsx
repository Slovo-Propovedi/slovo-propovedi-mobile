import { type ReactElement } from 'react'
import { Text, View } from 'react-native'
import { type ThemeColors } from 'shared/ui/theme'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { createHeaderStyles } from './headerStyles'
import { PlaylistDescription } from './PlaylistDescription'
import { PlaylistHeroCover } from './PlaylistHeroCover'

/**
 * Playlist hero + info block. The cover fades into the palette background, the
 * title sits on that seam as the first info element, then the controls row,
 * the expandable description and the inset hairline divider. The block itself
 * stays transparent: the page container owns the palette background.
 * @param props - Playlist metadata, palette and the composed controls row.
 * @param props.artwork - Playlist artwork URI, or null/undefined without artwork.
 * @param props.controls - Composed hero controls row.
 * @param props.description - Playlist description, if any.
 * @param props.headerImageHeight - Capped hero cover height.
 * @param props.palette - Artwork palette.
 * @param props.theme - Active theme fallback colors.
 * @param props.title - Playlist title.
 */
export const PlaylistHeader = ({
  artwork,
  controls,
  description,
  headerImageHeight,
  palette,
  theme,
  title,
}: {
  artwork: null | string | undefined
  controls: ReactElement
  description?: string
  headerImageHeight: number
  palette: ArtworkPaletteResult
  theme: ThemeColors
  title: string
}) => {
  const headerStyles = createHeaderStyles(palette, theme)

  return (
    <View>
      <PlaylistHeroCover
        theme={theme}
        artwork={artwork}
        palette={palette}
        height={headerImageHeight}
      />
      <View style={headerStyles.info}>
        <Text style={headerStyles.title}>{title}</Text>
        {controls}
        {description ? (
          <PlaylistDescription theme={theme} palette={palette} text={description} />
        ) : null}
        <View style={headerStyles.divider} />
      </View>
    </View>
  )
}
