import { findSliderEdgeTitleNode, findSliderTitleNode } from './sliderAdjacentTitle'

const originalDocument = globalThis.document

const installSliderDom = () => {
  const titles = [0, 1, 2].map(index => ({ focus: jest.fn(), name: `title-${index}` }))
  const roots = [0, 1, 2].map(index => ({
    querySelector: jest.fn((selector: string) =>
      selector === '[data-testid="slider-title-button"]' ? titles[index] : null,
    ),
  }))
  const target = (rootIndex: number) => ({
    closest: jest.fn((selector: string) =>
      selector === '[data-testid="slider-root"]' ? roots[rootIndex] : null,
    ),
  })

  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { querySelectorAll: jest.fn(() => roots) },
    writable: true,
  })

  return { roots, target, titles }
}

describe('findSliderTitleNode', () => {
  afterEach(() => {
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: originalDocument,
      writable: true,
    })
  })

  test('resolves the current slider own header', () => {
    const dom = installSliderDom()

    expect(findSliderTitleNode(dom.target(1), 'self')).toBe(dom.titles[1])
  })

  test('resolves the next and previous section headers in document order', () => {
    const dom = installSliderDom()

    expect(findSliderTitleNode(dom.target(0), 'next')).toBe(dom.titles[1])
    expect(findSliderTitleNode(dom.target(1), 'prev')).toBe(dom.titles[0])
  })

  test('returns null at the first and last section boundaries', () => {
    const dom = installSliderDom()

    expect(findSliderTitleNode(dom.target(0), 'prev')).toBeNull()
    expect(findSliderTitleNode(dom.target(2), 'next')).toBeNull()
  })

  test('resolves the outer slider headers for block wrap', () => {
    const dom = installSliderDom()

    expect(findSliderEdgeTitleNode(dom.target(1), 'first')).toBe(dom.titles[0])
    expect(findSliderEdgeTitleNode(dom.target(1), 'last')).toBe(dom.titles[2])
  })

  test('returns null outside the web DOM', () => {
    expect(findSliderTitleNode({}, 'self')).toBeNull()
  })
})
