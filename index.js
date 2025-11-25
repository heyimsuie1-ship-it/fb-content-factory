const express = require('express');
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3000;

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello from your Node.js API!');
});

async function readPrompts(filePath) {
  const content = await fs.promises.readFile(filePath, 'utf-8');
  return content
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);
}

async function ensureDir(dirPath) {
  await fs.promises.mkdir(dirPath, { recursive: true });
}

function formatIndex(i) {
  return String(i + 1).padStart(3, '0');
}

async function generateImage(prompt, index, imagesDir) {
  const response = await openai.images.generate({
    model: 'gpt-image-1',
    prompt,
    size: '1024x1024',
    n: 1
  });

  const imageBase64 = response.data[0].b64_json;
  const buffer = Buffer.from(imageBase64, 'base64');

  const filename = `image_${formatIndex(index)}.png`;
  const filePath = path.join(imagesDir, filename);
  await fs.promises.writeFile(filePath, buffer);
}

async function zipDirectory(sourceDir, outPath) {
  const output = fs.createWriteStream(outPath);
  const archive = archiver('zip', { zlib: { level: 9 } });

  return new Promise((resolve, reject) => {
    output.on('close', resolve);
    archive.on('error', reject);

    archive.pipe(output);
    archive.directory(sourceDir, false);
    archive.finalize();
  });
}

app.post('/generate-images', async (req, res) => {
  try {
    const promptsFile = req.body.promptsFile || 'prompts.txt';
    const promptsPath = path.join(__dirname, promptsFile);

    const prompts = await readPrompts(promptsPath);
    if (!prompts.length) {
      return res.status(400).json({ error: 'No prompts found in prompts file.' });
    }

    const imagesDir = path.join(__dirname, 'images');
    await ensureDir(imagesDir);

    for (let i = 0; i < prompts.length; i += 1) {
      const prompt = prompts[i];
      // Generate 1024x1024 PNG per prompt
      // This loop ensures the whole batch is handled as one server task.
      // Depending on your environment, you may want to add logging or progress tracking.
      await generateImage(prompt, i, imagesDir);
    }

    const zipPath = path.join(__dirname, 'images.zip');
    await zipDirectory(imagesDir, zipPath);

    res.json({
      message: 'Images generated and zipped.',
      count: prompts.length,
      downloadUrl: '/download/images.zip'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate images batch.' });
  }
});

app.get('/download/images.zip', (req, res) => {
  const zipPath = path.join(__dirname, 'images.zip');
  if (!fs.existsSync(zipPath)) {
    return res.status(404).send('images.zip not found. Generate it first via /generate-images.');
  }
  res.download(zipPath, 'images.zip');
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
