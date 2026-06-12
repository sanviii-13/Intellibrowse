const { AutoProcessor, CLIPVisionModelWithProjection, RawImage } = require('@xenova/transformers');

async function test() {
  console.log('Loading CLIP model and processor...');
  const processor = await AutoProcessor.from_pretrained('Xenova/clip-vit-base-patch32');
  const model = await CLIPVisionModelWithProjection.from_pretrained('Xenova/clip-vit-base-patch32');
  console.log('Model and processor loaded successfully!');
  
  const imgUrl = 'https://images.unsplash.com/photo-1542887800-faca0261c9e1?w=200';
  console.log('Reading image:', imgUrl);
  const image = await RawImage.read(imgUrl);
  
  console.log('Preprocessing...');
  const image_inputs = await processor(image);
  
  console.log('Extracting embeddings...');
  const { image_embeds } = await model(image_inputs);
  
  console.log('Embedding dimension:', image_embeds.data.length);
  console.log('First 5 elements:', Array.from(image_embeds.data).slice(0, 5));
}

test().catch(console.error);
