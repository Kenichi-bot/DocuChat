import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import {GoogleGenAI} from '@google/genai';

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: 'uploads/' });
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '', });

const PORT = process.env.PORT || 3000;

let cachedStoreName: string | null = null; 

async function getOrCreateStore(): Promise<string> {
    if (cachedStoreName)
    return cachedStoreName;
    
    const pager = await ai.fileSearchStores.list();
    for (const store of pager.page) {
        if (store.displayName === 'docuChat-store' && store.name) {
            cachedStoreName = store.name;
            return cachedStoreName;
        }
    }
    const created = await ai.fileSearchStores.create({
    config: { displayName: 'docuChat-store' },
    });
    cachedStoreName = created.name!;
    return cachedStoreName;
}

app.post ('/api/upload', upload.single('file'), async (req, res) => {
   if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    };

    try {
        const storeName = await getOrCreateStore();
    
            let operation = await ai.fileSearchStores.uploadToFileSearchStore({
                fileSearchStoreName: storeName,
                file: req.file.path,
                config: {displayName: req.file.originalname,
                mimeType: req.file.mimetype,               
            }});

            while (!operation.done) { 
                await new Promise ((r) => setTimeout(r, 1500));
                operation = await ai.operations.get({operation}); 
            }

            return res.status(200).json ({
                message: 'File uploaded successfully',
                operation,
            })
            
        } catch (err) {
            res.status(500).json({ error: 'Failed to upload file', details: err});    
            }
          finally {
            if (req.file && fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }
        }            
});

app.post('/api/chat', async (req, res) => {
  const { question } = req.body;
  if (!question) {
    return res.status(400).json({ error: 'Question is required' });
  }

  try {
    const storeName = await getOrCreateStore();

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: question,
      config: {
        systemInstruction:
            'You are DocuChat. Always answer using the uploaded documents in the file search store.',
        tools: [{ fileSearch: { fileSearchStoreNames: [storeName] } }],
    },
});

    return res.status(200).json({ answer: response.text });
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : String(err);
    return res.status(500).json({ error: 'Failed to generate answer', details: message });
  }
});

app.get('/api/files', async (_req, res) => {
  try {
    const storeName = await getOrCreateStore();
    const docs = await ai.fileSearchStores.documents.list({ parent: storeName });

    const files = [];
    for await (const doc of docs) {
      files.push({
        name: doc.name,
        displayName: doc.displayName || doc.name,
        state: doc.state,
      });
    }

    return res.status(200).json({ files });
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : String(err);
    return res.status(500).json({ error: 'Failed to list files', details: message });
  }
});

app.delete('/api/files', async (req, res) => {
  const name = req.query.name as string | undefined;
  if (!name) {
    return res.status(400).json({ error: 'File name is required' });
  }

  try {
    await ai.fileSearchStores.documents.delete({
      name,
      config: { force: true },
    });
    return res.status(200).json({ message: 'File deleted successfully' });
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : String(err);
    return res.status(500).json({ error: 'Failed to delete file', details: message });
  }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

