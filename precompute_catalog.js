const { AutoProcessor, CLIPVisionModelWithProjection, RawImage, env } = require('@xenova/transformers');
const fs = require('fs');
const path = require('path');

// Set up local cache directory to share between script and main process
env.cacheDir = path.join(__dirname, '.model_cache');

const catalogItems = [
  // DOGS (9)
  {
    name: 'Yellow Labrador Retriever',
    category: 'Dog',
    url: 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=400'
  },
  {
    name: 'Sleeping Golden Retriever Puppy',
    category: 'Dog',
    url: 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?w=400'
  },
  {
    name: 'Siberian Husky Portrait',
    category: 'Dog',
    url: 'https://images.unsplash.com/photo-1531804055935-76f44d7c3621?w=400'
  },
  {
    name: 'Inquisitive Pug Face',
    category: 'Dog',
    url: 'https://images.unsplash.com/photo-1517849845537-4d257902454a?w=400'
  },
  {
    name: 'German Shepherd Alert',
    category: 'Dog',
    url: 'https://images.unsplash.com/photo-1589941013453-ec89f33b5e95?w=400'
  },
  {
    name: 'Golden Dog Running on Lawn',
    category: 'Dog',
    url: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=400'
  },
  {
    name: 'Chihuahua Looking Up',
    category: 'Dog',
    url: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=400'
  },
  {
    name: 'Fluffy White Samoyed sitting',
    category: 'Dog',
    url: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=400'
  },
  {
    name: 'French Bulldog Playing',
    category: 'Dog',
    url: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=400'
  },

  // HUMAN PORTRAITS (9)
  {
    name: 'Smiling Woman Studio Closeup',
    category: 'Human Portrait',
    url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400'
  },
  {
    name: 'Corporate Man Headshot',
    category: 'Human Portrait',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400'
  },
  {
    name: 'Classic Young Woman Portrait',
    category: 'Human Portrait',
    url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400'
  },
  {
    name: 'Distinguished Senior Gentleman',
    category: 'Human Portrait',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400'
  },
  {
    name: 'Moody Cyberpunk Neon Portrait',
    category: 'Human Portrait',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400'
  },
  {
    name: 'Black & White Studio Male Portrait',
    category: 'Human Portrait',
    url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400'
  },
  {
    name: 'Laughing Teenager Boy Portrait',
    category: 'Human Portrait',
    url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400'
  },
  {
    name: 'Smiling Woman Nature Portrait',
    category: 'Human Portrait',
    url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400'
  },
  {
    name: 'Man with Glasses Headshot',
    category: 'Human Portrait',
    url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400'
  },

  // GROUP PHOTOS (9)
  {
    name: 'Rock Band Live Performance',
    category: 'Group Photo',
    url: 'https://images.unsplash.com/photo-1542887800-faca0261c9e1?w=400'
  },
  {
    name: 'Family Picnic Outdoor Portrait',
    category: 'Group Photo',
    url: 'https://images.unsplash.com/photo-1511895426328-dc8714191300?w=400'
  },
  {
    name: 'Business Coworkers Office Meeting',
    category: 'Group Photo',
    url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400'
  },
  {
    name: 'College Friends Group Laughing',
    category: 'Group Photo',
    url: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=400'
  },
  {
    name: 'Sports Soccer Team Photo',
    category: 'Group Photo',
    url: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=400'
  },
  {
    name: 'Birthday Party Group Celebrating',
    category: 'Group Photo',
    url: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400'
  },
  {
    name: 'Indie Band Group Portrait Outdoors',
    category: 'Group Photo',
    url: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=400'
  },
  {
    name: 'Graduation Day Class Group',
    category: 'Group Photo',
    url: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=400'
  },
  {
    name: 'Hiking Expedition Summit Team',
    category: 'Group Photo',
    url: 'https://images.unsplash.com/photo-1501555088652-021faa106b9b?w=400'
  },

  // LANDSCAPES (9)
  {
    name: 'Cosmic Starry Nebula Space',
    category: 'Landscape',
    url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=400'
  },
  {
    name: 'Deep Green Mossy Forest Path',
    category: 'Landscape',
    url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=400'
  },
  {
    name: 'Alpine Sunset Lake & Mountains',
    category: 'Landscape',
    url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=400'
  },
  {
    name: 'Ocean Reef Underwater Coral Sea',
    category: 'Landscape',
    url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=400'
  },
  {
    name: 'Tan Desert Dunes Minimalist',
    category: 'Landscape',
    url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=400'
  },
  {
    name: 'Snowy Peak Mountains Glacier',
    category: 'Landscape',
    url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=400'
  },
  {
    name: 'City Skyline Skyscrapers Dusk',
    category: 'Landscape',
    url: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=400'
  },
  {
    name: 'Golden Autumn Trees & Forest',
    category: 'Landscape',
    url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400'
  },
  {
    name: 'Sandy Tropical Beach & Turquoise Sea',
    category: 'Landscape',
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400'
  }
];

async function run() {
  console.log('Loading processor and CLIP model...');
  const processor = await AutoProcessor.from_pretrained('Xenova/clip-vit-base-patch32');
  const model = await CLIPVisionModelWithProjection.from_pretrained('Xenova/clip-vit-base-patch32');
  console.log('Model loaded!');

  const outputCatalog = [];

  for (let i = 0; i < catalogItems.length; i++) {
    const item = catalogItems[i];
    console.log(`Processing [${i+1}/${catalogItems.length}]: ${item.name} (${item.category})...`);
    try {
      const image = await RawImage.read(item.url);
      const inputs = await processor(image);
      const { image_embeds } = await model(inputs);
      const vector = Array.from(image_embeds.data);
      
      outputCatalog.push({
        name: item.name,
        category: item.category,
        url: item.url,
        vector: vector
      });
      console.log('Success!');
    } catch (err) {
      console.error(`Failed to process ${item.name}:`, err.message);
    }
  }

  const outputPath = path.join(__dirname, 'src/renderer/js/cv/image-search/catalog_vectors.json');
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(outputCatalog, null, 2));
  console.log(`Successfully generated and wrote catalog to: ${outputPath}`);
}

run().catch(console.error);
