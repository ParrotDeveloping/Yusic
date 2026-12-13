import test from 'node:test';
import assert from 'node:assert/strict';
import { DownloadManager } from '../src/main/downloader.js';

test('DownloadManager builds yt-dlp speed limit and concurrent fragment args from settings', () => {
  let mockSettings = {
    downloadSpeedLimitKbps: 0,
    downloadConcurrentFragments: 4
  };
  const dm = new DownloadManager({
    muzikDir: 'C:\\tmp\\m',
    tmpDir: 'C:\\tmp\\t',
    library: null,
    store: { getSettings: () => mockSettings },
    ytDlpPath: 'yt-dlp.exe',
    ffmpegPath: 'ffmpeg.exe'
  });

  assert.deepEqual(dm._buildSpeedAndFragmentArgs(), ['--concurrent-fragments', '4']);

  mockSettings = {
    downloadSpeedLimitKbps: 2048,
    downloadConcurrentFragments: 8
  };
  assert.deepEqual(dm._buildSpeedAndFragmentArgs(), [
    '--limit-rate',
    '2048K',
    '--concurrent-fragments',
    '8'
  ]);
});
