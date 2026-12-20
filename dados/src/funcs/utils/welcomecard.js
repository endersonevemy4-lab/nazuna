import axios from 'axios';
import sharp from 'sharp';

const WIDTH = 1000;
const HEIGHT = 500;
const AVATAR_SIZE = 220;

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeColor(color, fallback) {
  if (typeof color !== 'string') return fallback;
  const value = color.trim();
  return /^(#[\da-f]{3,8}|[a-z]{1,20})$/i.test(value) ? value : fallback;
}

async function downloadImage(url) {
  const { data } = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 15000
  });
  return Buffer.from(data);
}

function fallbackBackground() {
  return Buffer.from(`
    <svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#6a1b9a"/>
          <stop offset="100%" stop-color="#251044"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#background)"/>
    </svg>
  `);
}

function fallbackAvatar() {
  return Buffer.from(`
    <svg width="${AVATAR_SIZE}" height="${AVATAR_SIZE}" viewBox="0 0 220 220" xmlns="http://www.w3.org/2000/svg">
      <rect width="220" height="220" fill="#38234d"/>
      <circle cx="110" cy="78" r="42" fill="#d9c6e8"/>
      <path d="M30 220c5-53 34-82 80-82s75 29 80 82" fill="#d9c6e8"/>
    </svg>
  `);
}

async function createCircularAvatar(input) {
  const mask = Buffer.from(`
    <svg width="${AVATAR_SIZE}" height="${AVATAR_SIZE}" xmlns="http://www.w3.org/2000/svg">
      <circle cx="110" cy="110" r="110" fill="white"/>
    </svg>
  `);

  return sharp(input)
    .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: 'cover' })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

export async function gerarWelcomeCardLocal({
  avatar,
  nome,
  texto,
  fundo,
  corMoldura,
  corLinhas
} = {}) {
  const frameColor = normalizeColor(corMoldura, '#ff7eb6');
  const lineColor = normalizeColor(corLinhas, frameColor);
  const title = escapeXml(texto || 'Bem vindo (a)!');
  const name = escapeXml(Array.from(String(nome || '')).slice(0, 24).join(''));

  let background;
  if (fundo) {
    try {
      const downloadedBackground = await downloadImage(fundo);
      background = await sharp(downloadedBackground)
        .resize(WIDTH, HEIGHT, { fit: 'cover' })
        .png()
        .toBuffer();
    } catch {
      background = await sharp(fallbackBackground()).png().toBuffer();
    }
  } else {
    background = await sharp(fallbackBackground()).png().toBuffer();
  }

  const darkOverlay = Buffer.from(`
    <svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#000" fill-opacity="0.35"/>
    </svg>
  `);
  background = await sharp(background)
    .composite([{ input: darkOverlay }])
    .png()
    .toBuffer();

  let avatarImage;
  try {
    avatarImage = await createCircularAvatar(await downloadImage(avatar));
  } catch {
    avatarImage = await createCircularAvatar(fallbackAvatar());
  }

  const titleSize = Math.min(42, Math.max(24, 1100 / Math.max(title.length, 1)));
  const decoration = Buffer.from(`
    <svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <rect x="30" y="25" width="940" height="450" rx="32"
        fill="none" stroke="${frameColor}" stroke-width="8"/>
      <circle cx="500" cy="140" r="114" fill="none"
        stroke="${frameColor}" stroke-width="8"/>
      <text x="500" y="318" text-anchor="middle" fill="#fff"
        font-family="Arial, sans-serif" font-size="${titleSize}" font-weight="700">${title}</text>
      <line x1="365" y1="355" x2="635" y2="355"
        stroke="${lineColor}" stroke-width="5" stroke-linecap="round"/>
      <text x="500" y="420" text-anchor="middle" fill="#fff"
        font-family="Arial, sans-serif" font-size="48" font-weight="700">${name}</text>
    </svg>
  `);

  return sharp(background)
    .composite([
      { input: avatarImage, left: 390, top: 30 },
      { input: decoration }
    ])
    .png()
    .toBuffer();
}
