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

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

