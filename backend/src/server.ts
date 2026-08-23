import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import orderRouter from './routes/orderRouter';
import paymentRouter from './routes/paymentRouter';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Setup Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'], // standard Vite dev URL
  credentials: true
}));
app.use(express.json());

// Initialize Supabase Client with service role bypass for admin writes
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Critical warning: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables are missing!');
}

export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
});

// Configure API Routes
app.use('/api/orders', orderRouter);
app.use('/api/payments', paymentRouter);

// Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Start Server
app.listen(PORT, () => {
  console.log(`🌾 AgriGo backend server is running on http://localhost:${PORT}`);
});
