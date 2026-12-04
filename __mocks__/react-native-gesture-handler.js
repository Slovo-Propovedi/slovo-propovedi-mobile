jest.mock('react-native-gesture-handler', () => {
  const View = require('react-native').View
  const TouchableOpacity = require('react-native').TouchableOpacity
  const { ScrollView } = require('react-native')

  // Each `Gesture.Pan()` gets its own callback bag: a screen can host several
  // simultaneous pan surfaces (the sampling pan plus two scrollbar thumbs), and
  // a single shared bag let the last render overwrite the earlier handlers.
  // `pan(index)` keeps the historical default (the first gesture) so
  // single-gesture tests stay unchanged; `pans()` exposes all of them.
  const panInstances = []
  const pinchInstances = []
  const tapInstances = []

  const chainableStub = new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === 'then') return undefined
        return () => chainableStub
      },
    },
  )

  const createTrackedGesture = instances => {
    const callbacks = {}

    const gesture = new Proxy(
      {},
      {
        get: (_target, prop) => {
          if (prop === 'then') return undefined
          return callback => {
            callbacks[String(prop)] = callback
            return gesture
          }
        },
      },
    )

    instances.push(callbacks)

    return gesture
  }

  const createPan = () => createTrackedGesture(panInstances)

  return {
    Gesture: {
      Exclusive: (...gestures) => gestures[0] ?? chainableStub,
      Native: () => chainableStub,
      Pan: createPan,
      Pinch: () => createTrackedGesture(pinchInstances),
      Race: (...gestures) => gestures[0] ?? chainableStub,
      Simultaneous: (...gestures) => gestures[0] ?? chainableStub,
      Tap: () => createTrackedGesture(tapInstances),
    },
    GestureDetector: ({ children }) => children,
    GestureHandlerRootView: View,
    GestureType: {},
    PanGestureHandler: View,
    PanGestureHandlerProps: {},
    ScrollView,
    State: {},
    TouchableOpacity: TouchableOpacity,
    gestureHandlerRootHOC: component => component,
    __gestureMock: {
      pan: (index = 0) => panInstances[index] ?? {},
      pans: () => panInstances,
      pinch: (index = 0) => pinchInstances[index] ?? {},
      pinches: () => pinchInstances,
      reset: () => {
        panInstances.length = 0
        pinchInstances.length = 0
        tapInstances.length = 0
      },
      tap: (index = 0) => tapInstances[index] ?? {},
      taps: () => tapInstances,
    },
  }
})
