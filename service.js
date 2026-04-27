// Background TrackPlayer service — delegates to PlayerService handlers
module.exports = async function () {
  const { playbackService } = require('./src/services/PlayerService');
  await playbackService();
};
