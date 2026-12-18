export interface FakeNode {
  attrs: Record<string, string>
  children: FakeNode[]
  closest: (selector: string) => FakeNode | null
  contains: (target: unknown) => boolean
  focus: () => void
  getAttribute: (name: string) => null | string
  getClientRects: () => { length: number }
  hidden?: boolean
  id: string
  parent: FakeNode | null
  querySelectorAll: (selector: string) => FakeNode[]
  removeAttribute: (name: string) => void
  setAttribute: (name: string, value: string) => void
  style: Record<string, string>
  tabIndex: number
  tag: string
}

export interface FakeNodeSpec {
  attrs?: Record<string, string>
  children?: FakeNodeSpec[]
  hidden?: boolean
  id: string
  tag?: string
}
