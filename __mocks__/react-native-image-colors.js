const getColors = jest.fn(() =>
  Promise.resolve({
    dominant: '#f16031',
    average: '#f16031',
    vibrant: '#f16031',
    darkVibrant: '#f16031',
    lightVibrant: '#f16031',
    muted: '#f16031',
    darkMuted: '#f16031',
    lightMuted: '#f16031',
    platform: 'android',
  }),
)

module.exports = { getColors }
