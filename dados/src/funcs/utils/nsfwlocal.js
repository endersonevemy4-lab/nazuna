let tensorflow;
let modelPromise;
let warningLogged = false;

export async function classificarImagemLocal(buffer) {
  try {
    if (!modelPromise) {
      modelPromise = (async () => {
        tensorflow = await import('@tensorflow/tfjs');
        const backendSet = await tensorflow.setBackend('cpu');
        if (!backendSet) {
          throw new Error('Não foi possível ativar o backend CPU do TensorFlow.js.');
        }
        await tensorflow.ready();
        const nsfwjs = await import('nsfwjs');
        return nsfwjs.load();
      })();
    }

    const model = await modelPromise;
    const sharpModule = await import('sharp');
    const sharp = sharpModule.default || sharpModule;
    const { data, info } = await sharp(buffer)
      .resize(224, 224, { fit: 'fill' })
      .toColourspace('srgb')
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    if (info.channels !== 3) {
      throw new Error(`Esperados 3 canais RGB, recebidos ${info.channels}.`);
    }

    const imagem = tensorflow.tensor3d(data, [224, 224, 3]);
    try {
      return await model.classify(imagem);
    } finally {
      imagem.dispose();
    }
  } catch (error) {
    if (!warningLogged) {
      warningLogged = true;
      console.warn('Falha ao classificar imagem localmente para anti-porn:', error);
    }
    return null;
  }
}
