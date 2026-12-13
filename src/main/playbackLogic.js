export function clampSpeed(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 1.0;
  const clamped = Math.min(2.5, Math.max(0.25, num));
  return Math.round(clamped * 100) / 100;
}

function fisherYatesShuffle(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createShuffledQueue(trackIds, currentTrackId = null, { avoidFirstId = null, rng = Math.random } = {}) {
  const unique = [...new Set((trackIds || []).map(String))];
  if (unique.length <= 1) return unique;

  const rest = currentTrackId && unique.includes(currentTrackId)
    ? unique.filter((id) => id !== currentTrackId)
    : unique.slice();

  fisherYatesShuffle(rest, rng);

  if (currentTrackId && unique.includes(currentTrackId)) {
    return [currentTrackId, ...rest];
  }

  if (avoidFirstId && rest.length > 1 && rest[0] === String(avoidFirstId)) {
    const swapIdx = 1 + Math.floor(rng() * (rest.length - 1));
    [rest[0], rest[swapIdx]] = [rest[swapIdx], rest[0]];
  }

  return rest;
}

/**
 * Spotify-style no-repeat shuffle bag:
 * Places currentTrackId (if valid) first, followed by all unplayed tracks shuffled.
 * Once all tracks have been played, starts a fresh shuffled cycle avoiding an immediate repeat.
 */
export function createRemainingShuffleQueue(
  allTrackIds,
  playedIds = [],
  currentTrackId = null,
  { rng = Math.random } = {}
) {
  const unique = [...new Set((allTrackIds || []).map(String))];
  if (unique.length <= 1) return unique;

  const playedSet = playedIds instanceof Set ? playedIds : new Set((playedIds || []).map(String));
  const curId = currentTrackId && unique.includes(String(currentTrackId)) ? String(currentTrackId) : null;

  const unplayed = unique.filter((id) => id !== curId && !playedSet.has(id));
  if (unplayed.length === 0) {
    // Cycle complete — start fresh cycle; avoid repeating curId right away when no track is anchored
    if (curId) {
      return createShuffledQueue(unique, curId, { rng });
    }
    return createShuffledQueue(unique, null, { avoidFirstId: null, rng });
  }

  fisherYatesShuffle(unplayed, rng);
  return curId ? [curId, ...unplayed] : unplayed;
}

export function getNextIndex(queueLen, currentIndex, repeatMode = 'off', isManual = false) {
  if (!Number.isInteger(queueLen) || queueLen <= 0) return -1;
  const idx = Number.isInteger(currentIndex) && currentIndex >= 0 ? currentIndex : -1;

  if (!isManual && repeatMode === 'one') {
    return idx >= 0 && idx < queueLen ? idx : 0;
  }

  const next = idx + 1;
  if (next < queueLen) return next;

  if (repeatMode === 'all') {
    return 0;
  }
  return -1;
}

export function getPrevIndex(queueLen, currentIndex, repeatMode = 'off', currentTimeSec = 0) {
  if (!Number.isInteger(queueLen) || queueLen <= 0) return -1;
  const idx = Number.isInteger(currentIndex) && currentIndex >= 0 ? currentIndex : 0;

  if (Number(currentTimeSec) > 3) {
    return idx < queueLen ? idx : 0;
  }

  if (idx - 1 >= 0) {
    return idx - 1;
  }

  if (repeatMode === 'all') {
    return queueLen - 1;
  }

  return 0;
}

export function resolveEffectiveSpeed({ trackOverride = null, playlistOverride = null, globalSettings = null } = {}) {
  if (trackOverride && typeof trackOverride === 'object' && Number.isFinite(Number(trackOverride.speed))) {
    return {
      speed: clampSpeed(trackOverride.speed),
      preservePitch: trackOverride.preservePitch !== undefined ? Boolean(trackOverride.preservePitch) : true,
      source: 'track'
    };
  }
  if (playlistOverride && typeof playlistOverride === 'object' && Number.isFinite(Number(playlistOverride.speed))) {
    return {
      speed: clampSpeed(playlistOverride.speed),
      preservePitch: playlistOverride.preservePitch !== undefined ? Boolean(playlistOverride.preservePitch) : true,
      source: 'playlist'
    };
  }
  return {
    speed: clampSpeed(globalSettings?.speed),
    preservePitch: globalSettings?.preservePitch !== undefined ? Boolean(globalSettings.preservePitch) : true,
    source: 'global'
  };
}
