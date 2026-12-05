const toPositiveFinite = (value: null | number | undefined): null | number =>
  value !== null && value !== undefined && Number.isFinite(value) && value > 0 ? value : null

/**
 * Aspect ratio (width / height) of the ORIGINAL cover image from the
 * server-reported dimensions. The backend applies EXIF orientation, so a
 * portrait photo arrives with height > width and yields a ratio below 1.
 * @param imageWidth - Original width in pixels, or null/undefined when unknown.
 * @param imageHeight - Original height in pixels, or null/undefined when unknown.
 * @returns Width / height, or null while either dimension is missing/invalid.
 */
export const getCoverAspectRatio = (
  imageWidth: null | number | undefined,
  imageHeight: null | number | undefined,
): null | number => {
  const width = toPositiveFinite(imageWidth)
  const height = toPositiveFinite(imageHeight)

  return width === null || height === null ? null : width / height
}

/**
 * Placeholder decode aspect priority: the original cover dimensions win, then
 * an explicit prop, then the measured container while the image is unknown.
 * @param coverAspectRatio - Aspect derived from `cover.imageWidth/imageHeight`.
 * @param explicitAspectRatio - Aspect passed explicitly by the caller.
 * @param measuredAspectRatio - Aspect measured from the container layout.
 * @returns The first known aspect ratio, or null while none is known.
 */
export const resolvePlaceholderAspectRatio = (
  coverAspectRatio: null | number,
  explicitAspectRatio: null | number | undefined,
  measuredAspectRatio: null | number,
): null | number => coverAspectRatio ?? explicitAspectRatio ?? measuredAspectRatio
