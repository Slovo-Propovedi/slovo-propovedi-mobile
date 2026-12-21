import { markPageHeader, PAGE_HEADER_ATTRIBUTE, PAGE_HEADER_SELECTOR } from './pageHeader'

describe('markPageHeader', () => {
  test('marks a DOM node with the page header attribute', () => {
    const attributes: Record<string, string> = {}
    const node = {
      setAttribute: (name: string, value: string) => {
        attributes[name] = value
      },
    }

    markPageHeader(node)

    expect(attributes[PAGE_HEADER_ATTRIBUTE]).toBe('true')
    expect(PAGE_HEADER_SELECTOR).toBe(`[${PAGE_HEADER_ATTRIBUTE}]`)
  })

  test('ignores non-DOM nodes and null', () => {
    expect(() => markPageHeader(null)).not.toThrow()
    expect(() => markPageHeader({})).not.toThrow()
    expect(() => markPageHeader({ setAttribute: 'not-a-function' })).not.toThrow()
  })
})
