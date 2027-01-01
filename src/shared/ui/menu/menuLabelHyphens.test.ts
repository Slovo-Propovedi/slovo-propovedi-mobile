import {
  hyphenateMenuTileLabel,
  MENU_TILE_LABEL_HYPHENS,
  SOFT_HYPHEN,
  stripSoftHyphens,
} from './menuLabelHyphens'

const TILE_LABELS = ['Добавить', 'Избранное', 'Поделиться'] as const
const HYPHENATED_TILE_LABELS = [
  'До\u00ADба\u00ADвить',
  'Из\u00ADбран\u00ADное',
  'По\u00ADде\u00ADлить\u00ADся',
] as const

describe('menu tile label hyphenation', () => {
  test('uses the soft hyphen character (U+00AD)', () => {
    expect(SOFT_HYPHEN).toBe('\u00AD')
  })

  test('places soft hyphens between the syllables of the known tile labels', () => {
    expect(TILE_LABELS.map(label => MENU_TILE_LABEL_HYPHENS[label])).toEqual(HYPHENATED_TILE_LABELS)
  })

  test('hyphenates the known tile labels and passes unknown labels through', () => {
    expect(TILE_LABELS.map(label => hyphenateMenuTileLabel(label))).toEqual(HYPHENATED_TILE_LABELS)
    expect(hyphenateMenuTileLabel('Ещё')).toBe('Ещё')
  })

  test('strips soft hyphens back to the plain accessible label', () => {
    expect(HYPHENATED_TILE_LABELS.map(label => stripSoftHyphens(label))).toEqual(TILE_LABELS)
    expect(stripSoftHyphens('Ещё')).toBe('Ещё')
  })
})
