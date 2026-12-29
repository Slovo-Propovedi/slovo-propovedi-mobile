jest.mock('scrollbar-tint', () => ({
  isScrollbarTintAvailable: jest.fn(() => true),
  setVerticalScrollThumbColor: jest.fn(),
}))
