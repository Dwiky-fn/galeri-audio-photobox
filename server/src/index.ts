import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import videosRouter, { videoErrorHandler } from './routes/videos';

const app = express();

// Trust the first reverse proxy hop (e.g. Railway, Render, Vercel) so req.ip and express-rate-limit work properly
app.set('trust proxy', 1);

app.use(
  cors({
    origin: env.clientOrigin,
    methods: ['GET'],
  }),
);

const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 requests per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Terlalu banyak permintaan. Silakan tunggu sebentar sebelum mencoba lagi.',
  },
});

const healthHandler: express.RequestHandler = (_req, res) => {
  res.json({
    status: 'ok',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};

app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

app.use('/api', apiLimiter, videosRouter);
app.use(videoErrorHandler);

app.listen(env.port, () => {
  console.log(
    `Audio Guestbook API running on http://localhost:${env.port} (cloud: ${env.cloudinaryCloudName})`,
  );
});
