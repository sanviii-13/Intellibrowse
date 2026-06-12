const { ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let processor = null;
let model = null;
let modelLoadingPromise = null;

async function getCLIPModel() {
  if (processor && model) return { processor, model };
  if (modelLoadingPromise) return modelLoadingPromise;

  modelLoadingPromise = (async () => {
    try {
      console.log('Attempting to load local CLIP embedding model and processor...');
      const {
  AutoProcessor,
  CLIPVisionModelWithProjection,
  env
} = await import('@xenova/transformers');
      
      // Configure cache folder locally inside the workspace to keep it self-contained
      env.cacheDir = path.join('c:/intellibrowse', '.model_cache');
      
      processor = await AutoProcessor.from_pretrained('Xenova/clip-vit-base-patch32');
      model = await CLIPVisionModelWithProjection.from_pretrained('Xenova/clip-vit-base-patch32');
      console.log('CLIP embedding model and processor loaded successfully.');
      return { processor, model };
    } catch (err) {
  console.error('Could not load local CLIP model/processor:', err);
  processor = null;
  model = null;
  return null;
}
  })();

  return modelLoadingPromise;
}

// IPC handler wrapper for clip embeddings
ipcMain.handle('clip-embed', async (event, { imageBase64 }) => {
  try {
    const loaded = await getCLIPModel();
    if (!loaded) {
      throw new Error('CLIP model not loaded.');
    }

    const { processor, model } = loaded;
    const { RawImage } = await import('@xenova/transformers');

    // Generate unique temporary filename
    const tempFilename = `.temp_embed_${Date.now()}_${Math.random().toString(36).substring(7)}.png`;
    const tempPath = path.join('c:/intellibrowse', tempFilename);

    const data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    fs.writeFileSync(tempPath, Buffer.from(data, 'base64'));

    try {
      const image = await RawImage.read(tempPath);
      const inputs = await processor(image);
      const { image_embeds } = await model(inputs);

      if (image_embeds && image_embeds.data) {
        return Array.from(image_embeds.data);
      } else {
        throw new Error('No embedding data returned from CLIP model.');
      }
    } finally {
      if (fs.existsSync(tempPath)) {
        try {
          fs.unlinkSync(tempPath);
        } catch (unlinkErr) {
          console.warn('Failed to delete temp file:', tempPath, unlinkErr.message);
        }
      }
    }
  } catch (err) {
    console.error('CLIP inference failed in main process:', err);
    throw err;
  }
});

getCLIPModel().then(result => {
  console.log("CLIP TEST RESULT:", result ? "SUCCESS" : "FAILED");
});

module.exports = {
  getCLIPModel
};

