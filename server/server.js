import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import habitRoutes from './routes/habitRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import exportRoutes from './routes/exportRoutes.js';
import { errorHandler, notFound } from './middleware/error.js';
import { startReminderCron } from './jobs/reminderCron.js';

const app = express();
const port = Number(process.env.PORT || 5000);
const allowedOrigins = process.env.CLIENT_URL?.split(',').map(origin => new URL(origin.trim()).origin) || [];

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set to a random value of at least 32 characters');
}
if (!process.env.CLIENT_URL) throw new Error('CLIENT_URL is required');

app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
}));
app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));
app.use((req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.cookies?.habitflow_token) {
    const origin = req.get('origin');
    if (!origin || !allowedOrigins.includes(origin)) {
      return res.status(403).json({ success: false, data: null, message: 'Request origin is not allowed' });
    }
  }
  next();
});
app.get('/api/health', (req, res) => res.json({ success: true, data: { status: 'ok' }, message: 'HabitFlow API is healthy' }));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/habits', habitRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/export', exportRoutes);
app.use(notFound);
app.use(errorHandler);

await connectDB();
if (process.env.NODE_ENV !== 'test') startReminderCron();
app.listen(port, () => console.log(`HabitFlow API listening on port ${port}`));
