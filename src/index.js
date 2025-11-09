import express from 'express';
import { config } from 'dotenv';
import cors from 'cors';
import apiRoutes from './routes/api.js';

config();

const app = express();
const PORT = process.env.PORT || 5002;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Vibe Backend API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    supabase: process.env.SUPABASE_URL ? 'connected' : 'not configured'
  });
});

// API Routes (Supabase endpoints)
app.use('/api', apiRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: err.message
  });
});

// Start server
app.listen(PORT, () => {
  console.log('\n🚀 Vibe Backend with Components Started!\n');
  console.log('━'.repeat(70));
  console.log(`📍 Server:      http://localhost:${PORT}`);
  console.log(`💾 Supabase:    ${process.env.SUPABASE_URL ? 'Connected' : 'Not configured'}`);
  console.log('━'.repeat(70));
  console.log('\n📋 Available Endpoints:\n');
  console.log('  🆓 WALLET DATA:');
  console.log('     GET  /                               - API Info');
  console.log('     GET  /api/health                     - Health check');
  console.log('     POST /api/wallet-data                - Store wallet data');
  console.log('     GET  /api/wallet-data/:address       - Get wallet data');
  console.log('     GET  /api/all-wallet-data            - Get all wallet data');
  console.log('');
  console.log('  🎨 COMPONENTS:');
  console.log('     POST /api/register-component         - Register component');
  console.log('     GET  /api/components                 - Get all components');
  console.log('     GET  /api/component/:id/owner        - Get component owner');
  console.log('     GET  /api/components/owned/:address  - Get owned components');
  console.log('     GET  /api/components/purchased/:addr - Get purchased components');
  console.log('     POST /api/component/:id/purchase     - Purchase component');
  console.log('\n✅ Server ready!\n');
});

export default app;
