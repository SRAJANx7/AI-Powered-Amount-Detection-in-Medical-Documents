const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { createWorker } = require('tesseract.js');
const { analyzeText } = require('./pipeline');

const app = express();
app.use(express.json({ limit: '2mb' }));

const upload = multer({ dest: path.join(__dirname, '..', 'uploads') });

async function ocrImageToText(filePath) {
  const worker = await createWorker();
  try {
    await worker.loadLanguage('eng');
    await worker.initialize('eng');
    const { data } = await worker.recognize(filePath);
    return data && data.text ? data.text : '';
  } finally {
    await worker.terminate();
  }
}

app.post('/analyze', upload.single('image'), async (req, res) => {
  try {
    const inputText = req.body && req.body.text ? String(req.body.text) : null;
    let text = inputText;

    if (!text && req.file) {
      text = await ocrImageToText(req.file.path);
     
      fs.unlink(req.file.path, () => {});
    }

    if (!text) {
      return res.status(400).json({ status: 'error', message: "Provide 'text' or an 'image' file" });
    }

    const result = analyzeText(text);
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
});

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});


