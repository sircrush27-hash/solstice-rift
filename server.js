import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const indexHtmlPath = path.join(__dirname, 'index.html');
const assetsDir = path.join(__dirname, 'assets');

app.use('/assets', express.static(assetsDir));

app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    return res.sendFile(indexHtmlPath);
  }
  return next();
});

app.listen(PORT, HOST, () => {
  console.log(`Solstice Rift server running at http://${HOST}:${PORT}`);
});
