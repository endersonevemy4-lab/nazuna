import axios from 'axios';
import fs from 'fs/promises';
import fsSync from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';

const execFileAsync = promisify(execFile);
const cookiesPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../cookies.txt');

async function baixarVideoLocal(url, maxMB = 60) {
  const tempPrefix = path.join(os.tmpdir(), `nazuna-${randomUUID()}`);

  try {
    const args = [
      '--no-playlist',
      '--no-warnings',
      '--max-filesize',
      `${maxMB}M`,
      '-f',
      'b[ext=mp4]/b',
      '-o',
      `${tempPrefix}.%(ext)s`
    ];

    if (fsSync.existsSync(cookiesPath)) {
      args.push('--cookies', cookiesPath);
    }

    args.push(url);
    await execFileAsync('yt-dlp', args, { maxBuffer: 10 * 1024 * 1024 });

    const files = await fs.readdir(os.tmpdir());
    const outputFile = files
      .filter(file => file.startsWith(path.basename(tempPrefix)))
      .map(file => path.join(os.tmpdir(), file))[0];

    if (!outputFile) {
      return { ok: false, msg: '❌ O yt-dlp não gerou um arquivo para este link.' };
    }

    const buffer = await fs.readFile(outputFile);
    const extension = path.extname(outputFile).toLowerCase();
    const type = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'].includes(extension)
      ? 'image'
      : 'video';

    return { ok: true, type, buffer };
  } catch (error) {
    if (error.code === 'ENOENT') {
      return { ok: false, msg: '❌ yt-dlp não encontrado. Instale com: pkg install yt-dlp' };
    }
    return { ok: false, msg: error.stderr?.trim() || error.message };
  } finally {
    const files = await fs.readdir(os.tmpdir()).catch(() => []);
    await Promise.all(files
      .filter(file => file.startsWith(path.basename(tempPrefix)))
      .map(file => fs.unlink(path.join(os.tmpdir(), file)).catch(error => {
        if (error.code !== 'ENOENT') throw error;
      })));
  }
}

async function baixarPinterestLocal(url) {
  try {
    const { data: html } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
      },
      timeout: 30000
    });

    const videoMatch = html.match(/["']contentUrl["']\s*:\s*["']([^"']+?\.mp4(?:\?[^"']*)?)["']/i);
    const metaVideoMatch = html.match(/<meta[^>]+property=["']og:video(?::url)?["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:video(?::url)?["']/i);
    const mediaUrl = (videoMatch?.[1] || metaVideoMatch?.[1])
      ?.replace(/\\\//g, '/')
      .replace(/&amp;/g, '&');

    if (mediaUrl && /\.mp4(?:[?#]|$)/i.test(mediaUrl)) {
      return { ok: true, type: 'video', url: mediaUrl };
    }

    const imageMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    const imageUrl = imageMatch?.[1]?.replace(/&amp;/g, '&');

    if (imageUrl) {
      return { ok: true, type: 'image', url: imageUrl };
    }

    return await baixarVideoLocal(url);
  } catch {
    return await baixarVideoLocal(url);
  }
}

export { baixarVideoLocal, baixarPinterestLocal };
