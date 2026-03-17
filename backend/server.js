// server.js
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const FormData = require('form-data');
const fetch = require('node-fetch'); // Make sure to npm install node-fetch

const app = express();
app.use(cors());

// Use multer to handle memory storage (keeps file in RAM, doesn't save to host OS)
const upload = multer({ storage: multer.memoryStorage() });

// The endpoint React talks to
app.post('/api/scan', upload.single('malwareFile'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    // 1. Prepare the file to send to the Python AI Engine
    const aiFormData = new FormData();
    aiFormData.append('file', req.file.buffer, req.file.originalname);

    // 2. Forward to the internal Docker URL (defined in docker-compose.yml)
    const AI_URL = process.env.AI_ENGINE_URL || 'http://ai-engine:8000/predict';
    
    const response = await fetch(AI_URL, {
      method: 'POST',
      body: aiFormData,
      headers: aiFormData.getHeaders()
    });

    // 3. Send the AI engine's result back to React
    const aiResult = await response.json();
    res.json(aiResult);

  } catch (error) {
    console.error("AI Engine Communication Error:", error);
    // Fallback mock data if Python engine isn't running yet
    res.json({
      status: "Malicious",
      family: "Adialer",
      confidence: 0.98,
      note: "Mocked data: Python engine unreachable."
    });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));