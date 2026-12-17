import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ENV_FILE = path.resolve(__dirname, '../../../.env');
const MODEL = 'gemma-4-31b-it';
const COOLDOWN_MS = 10_000;
const MAX_OUTPUT_TOKENS = 1_024;
const lastRequestByUser = new Map();

function getApiKey() {
  const environmentKey = process.env.GEMINI_API_KEY?.trim();
  if (environmentKey) return environmentKey;

  let envFile;
  try {
    envFile = fs.readFileSync(ENV_FILE, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return '';
    throw new Error('Não foi possível ler dados/.env.', { cause: error });
  }

  const rawKey = envFile.match(/^\s*GEMINI_API_KEY\s*=\s*(.*?)\s*$/m)?.[1]?.trim();
  if (!rawKey) return '';
  return rawKey.replace(/^(['"])(.*)\1$/, '$2');
}

function createGeminiError(message, code, status) {
  const error = new Error(message);
  error.code = code;
  if (status !== undefined) error.status = status;
  return error;
}

function enforceUserCooldown(userId) {
  const now = Date.now();
  for (const [id, lastRequestAt] of lastRequestByUser) {
    if (now - lastRequestAt >= COOLDOWN_MS) lastRequestByUser.delete(id);
  }

  const lastRequestAt = lastRequestByUser.get(userId);
  if (lastRequestAt !== undefined && now - lastRequestAt < COOLDOWN_MS) {
    throw createGeminiError(
      'Aguarde antes de fazer outra consulta ao Gemma.',
      'GEMINI_USER_RATE_LIMITED'
    );
  }

  lastRequestByUser.set(userId, now);
}

export async function makeGeminiRequest(text, userId) {
  if (typeof text !== 'string' || !text.trim()) {
    throw createGeminiError('A pergunta para o Gemma não pode estar vazia.', 'GEMINI_INVALID_INPUT');
  }
  if (typeof userId !== 'string' || !userId.trim()) {
    throw createGeminiError('Não foi possível identificar o usuário.', 'GEMINI_INVALID_USER');
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    throw createGeminiError(
      'GEMINI_API_KEY não configurada em dados/.env.',
      'GEMINI_API_KEY_MISSING'
    );
  }

  enforceUserCooldown(userId);

  let response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: text.trim() }] }],
          generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS }
        }),
        signal: AbortSignal.timeout(60_000)
      }
    );
  } catch (error) {
    const isTimeout = error.name === 'TimeoutError' || error.name === 'AbortError';
    throw createGeminiError(
      isTimeout ? 'A solicitação ao Google Gemini expirou.' : 'Não foi possível conectar à API Google Gemini.',
      isTimeout ? 'GEMINI_TIMEOUT' : 'GEMINI_NETWORK_ERROR'
    );
  }

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw createGeminiError(
      'A API Google Gemini recusou a solicitação.',
      'GEMINI_API_ERROR',
      response.status
    );
  }

  const answer = result?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text)
    .filter((part) => typeof part === 'string' && part.trim())
    .join('\n')
    .trim();

  if (!answer) {
    throw createGeminiError(
      result?.promptFeedback?.blockReason
        ? 'O Google Gemini bloqueou esta solicitação.'
        : 'A API Google Gemini retornou uma resposta vazia.',
      'GEMINI_EMPTY_RESPONSE'
    );
  }

  return answer;
}
