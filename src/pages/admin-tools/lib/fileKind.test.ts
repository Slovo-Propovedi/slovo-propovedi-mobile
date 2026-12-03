import { type APITypes } from 'shared/api'
import { formatFileSize, getMediaFileKind, isDeletableOrphan } from './fileKind'

type MediaFileKind = 'audio' | 'image' | 'text'

const file = (fileName: string): APITypes.FileMetadataDto => ({
  fileName,
  fileUrl: `https://cdn.test/${fileName}`,
  lastModified: null,
  size: 1024,
  used: false,
})

const CASES: Array<[string, MediaFileKind]> = [
  ['sermon.mp3', 'audio'],
  ['sermon.M4A', 'audio'],
  ['doc.pdf', 'text'],
  ['book.fb2', 'text'],
  ['cover.jpg', 'image'],
  ['art.webp', 'image'],
]

describe('getMediaFileKind', () => {
  test.each(CASES)('classifies %s as %s', (fileName, expected) => {
    expect(getMediaFileKind(fileName)).toBe(expected)
  })
})

describe('isDeletableOrphan', () => {
  test('treats audio and text orphans as deletable', () => {
    expect(isDeletableOrphan(file('orphan.m4a'))).toBe(true)
    expect(isDeletableOrphan(file('orphan.fb2'))).toBe(true)
  })

  test('never treats images as deletable', () => {
    expect(isDeletableOrphan(file('cover.jpg'))).toBe(false)
    expect(isDeletableOrphan(file('art.webp'))).toBe(false)
  })
})

describe('formatFileSize', () => {
  test('renders a dash for a missing size', () => {
    expect(formatFileSize(null)).toBe('—')
  })

  test.each([
    [0, '0 Б'],
    [1023, '1023 Б'],
    [1024, '1.0 КБ'],
    [1536, '1.5 КБ'],
    [1048576, '1.0 МБ'],
    [2621440, '2.5 МБ'],
  ])('formats %i bytes as %s', (size, expected) => {
    expect(formatFileSize(size)).toBe(expected)
  })
})
