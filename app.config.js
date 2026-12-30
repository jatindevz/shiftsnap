// Keep native and standalone builds at the root. The portfolio serves a subdirectory.
module.exports = ({ config }) =>
  process.env.EXPO_PUBLIC_PORTFOLIO === '1'
    ? { ...config, experiments: { ...config.experiments, baseUrl: '/shiftsnap-app' } }
    : config;
