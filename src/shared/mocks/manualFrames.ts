interface ManualFrames {
  cancel: jest.Mock
  flush: () => void
  pending: () => number
  restore: () => void
}

/**
 * Replaces `requestAnimationFrame`/`cancelAnimationFrame` with a manual queue so
 * tests can assert rAF-coalesced work deterministically: queued callbacks run
 * only on `flush()`, and a cancelled frame never runs.
 * @returns Controls for flushing, inspecting and restoring the frame queue.
 */
export const installManualFrames = (): ManualFrames => {
  const callbacks = new Map<number, FrameRequestCallback>()
  let nextId = 1
  const originalRaf = global.requestAnimationFrame
  const originalCancel = global.cancelAnimationFrame
  const cancel = jest.fn((id: number) => {
    callbacks.delete(id)
  })
  Object.defineProperty(global, 'requestAnimationFrame', {
    configurable: true,
    value: jest.fn((callback: FrameRequestCallback) => {
      const id = nextId++
      callbacks.set(id, callback)

      return id
    }),
    writable: true,
  })
  Object.defineProperty(global, 'cancelAnimationFrame', {
    configurable: true,
    value: cancel,
    writable: true,
  })

  return {
    cancel,
    flush: () => {
      const entries = [...callbacks.entries()]
      callbacks.clear()
      for (const [, callback] of entries) callback(0)
    },
    pending: () => callbacks.size,
    restore: () => {
      Object.defineProperty(global, 'requestAnimationFrame', {
        configurable: true,
        value: originalRaf,
        writable: true,
      })
      Object.defineProperty(global, 'cancelAnimationFrame', {
        configurable: true,
        value: originalCancel,
        writable: true,
      })
    },
  }
}
