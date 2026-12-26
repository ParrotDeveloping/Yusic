import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const ROOT_DIR = path.resolve(__dirname, '../..');
export const MUZIK_DIR = path.join(ROOT_DIR, 'muzik');
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const COVERS_DIR = path.join(DATA_DIR, 'covers');
export const TMP_DIR = path.join(DATA_DIR, 'tmp');
export const LYRICS_CACHE_DIR = path.join(DATA_DIR, 'lyrics-cache');
export const DB_PATH = path.join(DATA_DIR, 'yusic-db.json');
export const ICON_PATH = path.join(ROOT_DIR, 'assets', 'icon.png');

const runtime = {
  isPackaged: false,
  rootDir: ROOT_DIR,
  exeDir: '',
  muzikDir: MUZIK_DIR,
  dataDir: DATA_DIR,
  coversDir: COVERS_DIR,
  tmpDir: TMP_DIR,
  lyricsCacheDir: LYRICS_CACHE_DIR,
  dbPath: DB_PATH,
  iconPath: ICON_PATH,
  bundledBinDir: path.join(ROOT_DIR, 'build-bin')
};

export function initRuntimePaths({
  isPackaged = false,
  userDataDir = '',
  musicDir = '',
  exeDir = '',
  resourcesDir = ''
} = {}) {
  runtime.isPackaged = Boolean(isPackaged);
  runtime.exeDir = exeDir || '';

  if (runtime.isPackaged) {
    const safeMusicBase = musicDir || userDataDir || ROOT_DIR;
    const safeDataBase = userDataDir || ROOT_DIR;
    runtime.muzikDir = path.join(safeMusicBase, 'Yusic');
    runtime.dataDir = path.join(safeDataBase, 'data');
    runtime.bundledBinDir = resourcesDir ? path.join(resourcesDir, 'bin') : path.join(ROOT_DIR, 'build-bin');
  } else {
    runtime.muzikDir = MUZIK_DIR;
    runtime.dataDir = DATA_DIR;
    runtime.bundledBinDir = path.join(ROOT_DIR, 'build-bin');
  }

  runtime.coversDir = path.join(runtime.dataDir, 'covers');
  runtime.tmpDir = path.join(runtime.dataDir, 'tmp');
  runtime.lyricsCacheDir = path.join(runtime.dataDir, 'lyrics-cache');
  runtime.dbPath = path.join(runtime.dataDir, 'yusic-db.json');
  return getRuntimePaths();
}

export function getRuntimePaths() {
  return { ...runtime };
}

export function ensureAppDirs() {
  for (const dir of [
    runtime.muzikDir,
    runtime.dataDir,
    runtime.coversDir,
    runtime.tmpDir,
    runtime.lyricsCacheDir
  ]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const BIN_EXT = process.platform === 'win32' ? '.exe' : '';

function whereFirst(cmdName) {
  const locator = process.platform === 'win32' ? 'where.exe' : 'which';
  try {
    const out = execFileSync(locator, [cmdName], {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 3000
    });
    const first = out
      .split(/\r?\n/)
      .map((s) => s.trim())
      .find(Boolean);
    return first || null;
  } catch {
    return null;
  }
}

export function resolveYtDlp() {
  const bundledBin = path.join(runtime.bundledBinDir, `yt-dlp${BIN_EXT}`);
  if (fs.existsSync(bundledBin)) return bundledBin;
  const venvBin =
    process.platform === 'win32'
      ? path.join(ROOT_DIR, '.venv', 'Scripts', 'yt-dlp.exe')
      : path.join(ROOT_DIR, '.venv', 'bin', 'yt-dlp');
  if (fs.existsSync(venvBin)) return venvBin;
  const localBin = path.join(ROOT_DIR, 'bin', `yt-dlp${BIN_EXT}`);
  if (fs.existsSync(localBin)) return localBin;
  return whereFirst('yt-dlp');
}

export function resolveFfmpeg() {
  const bundledBin = path.join(runtime.bundledBinDir, `ffmpeg${BIN_EXT}`);
  const ffmpegPath = fs.existsSync(bundledBin) ? bundledBin : whereFirst('ffmpeg');
  if (!ffmpegPath) return { ffmpegPath: null, ffmpegDir: null };
  return {
    ffmpegPath,
    ffmpegDir: path.dirname(ffmpegPath)
  };
}

export function resolveFfprobe() {
  const bundledBin = path.join(runtime.bundledBinDir, `ffprobe${BIN_EXT}`);
  if (fs.existsSync(bundledBin)) return bundledBin;
  return whereFirst('ffprobe');
}

export function resolveNode() {
  const fromPath = whereFirst('node');
  if (fromPath && fs.existsSync(fromPath)) return fromPath;
  if (process.platform === 'win32') {
    const standard = 'C:\\Program Files\\nodejs\\node.exe';
    if (fs.existsSync(standard)) return standard;
    const x86 = 'C:\\Program Files (x86)\\nodejs\\node.exe';
    if (fs.existsSync(x86)) return x86;
  } else {
    const usrBin = '/usr/bin/node';
    if (fs.existsSync(usrBin)) return usrBin;
    const usrLocalBin = '/usr/local/bin/node';
    if (fs.existsSync(usrLocalBin)) return usrLocalBin;
  }
  return null;
}

export function getToolsStatus() {
  const ytDlpPath = resolveYtDlp();
  const { ffmpegPath, ffmpegDir } = resolveFfmpeg();
  const nodePath = resolveNode();
  return {
    ytDlpPath,
    ffmpegPath,
    ffmpegDir,
    nodePath,
    readyForYoutube: Boolean(ytDlpPath && ffmpegPath),
    readyForSpotify: Boolean(ytDlpPath && ffmpegPath)
  };
}
