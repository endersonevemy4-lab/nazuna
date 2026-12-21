import axios from 'axios';

const BING_IMAGES_URL = 'https://www.bing.com/images/async';
const MOBILE_USER_AGENT = 'Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';

const buscarConsulta = async (termo, sufixo, qft) => {
  try {
    const response = await axios.get(BING_IMAGES_URL, {
      params: {
        q: `${termo} ${sufixo}`,
        first: 1,
        count: 50,
        adlt: 'strict',
        mmasync: 1,
        ...(qft ? { qft } : {})
      },
      headers: {
        Cookie: 'SRCHHPGUSR=ADLT=STRICT',
        'User-Agent': MOBILE_USER_AGENT
      },
      timeout: 20000
    });

    const resultados = [];
    const markup = typeof response.data === 'string' ? response.data : '';
    const atributoRegex = /\bm="([^"]+)"/g;
    let match;

    while ((match = atributoRegex.exec(markup)) !== null) {
      try {
        const dados = JSON.parse(match[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
        if (typeof dados.murl === 'string' && !/\.(?:svg|gif)(?:[?#]|$)/i.test(dados.murl)) {
          resultados.push(dados.murl);
        }
      } catch {
        // Ignore malformed image metadata and continue parsing the response.
      }
    }

    return resultados;
  } catch (error) {
    console.error(`Erro na busca de imagens "${termo} ${sufixo}":`, error.message);
    return [];
  }
};

const buscarImagens = async (termo, max = 20) => {
  const [transparentes, figurinhas] = await Promise.all([
    buscarConsulta(termo, 'png', '+filterui:photo-transparent'),
    buscarConsulta(termo, 'figurinha')
  ]);
  const intercalados = [];
  const vistos = new Set();
  const maiorLista = Math.max(transparentes.length, figurinhas.length);

  for (let i = 0; i < maiorLista; i++) {
    for (const lista of [transparentes, figurinhas]) {
      const url = lista[i];
      if (url && !vistos.has(url)) {
        vistos.add(url);
        intercalados.push(url);
      }
    }
  }

  for (let i = intercalados.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [intercalados[i], intercalados[j]] = [intercalados[j], intercalados[i]];
  }

  return intercalados.slice(0, Math.max(0, max));
};

const baixarImagem = async (url) => {
  try {
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 20000,
      maxContentLength: 8 * 1024 * 1024,
      headers: {
        'User-Agent': MOBILE_USER_AGENT
      }
    });
    const contentType = response.headers['content-type'] || '';
    const buffer = Buffer.from(response.data);

    if (!contentType.toLowerCase().startsWith('image/') || buffer.length < 1000) {
      return null;
    }

    return buffer;
  } catch (error) {
    console.error(`Erro ao baixar imagem "${url}":`, error.message);
    return null;
  }
};

export { buscarImagens, baixarImagem };
