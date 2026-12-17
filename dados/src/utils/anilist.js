import axios from 'axios';

const ANILIST_URL = 'https://graphql.anilist.co';

export async function anilistGraphql(query, variables = {}) {
  const response = await axios.post(
    ANILIST_URL,
    { query, variables },
    {
      timeout: 10000,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    }
  );

  if (response.data?.errors?.length) {
    const error = new Error(
      response.data.errors.map(({ message }) => message).filter(Boolean).join('; ')
        || 'AniList returned a GraphQL error'
    );
    error.status = response.status;
    throw error;
  }

  return response.data?.data ?? null;
}

function getRetryAfter(error) {
  const headers = error?.response?.headers;
  const value = headers?.['retry-after'] ?? headers?.get?.('retry-after');
  if (!value) return null;

  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, Math.ceil(seconds));

  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : Math.max(0, Math.ceil((timestamp - Date.now()) / 1000));
}

export function logAniListError(command, error) {
  const status = error?.response?.status ?? error?.status ?? 'N/A';
  const message = error?.message || 'Unknown error';
  console.error(`[AniList:${command}] status=${status} message=${message}`);

  if (Number(status) !== 429) return null;

  const retryAfter = getRetryAfter(error);
  const waitMessage = retryAfter === null
    ? 'aguarde um minuto'
    : `tente novamente em ${retryAfter} segundo${retryAfter === 1 ? '' : 's'}`;
  return `⏳ Limite de requisições da AniList atingido; ${waitMessage}.`;
}
