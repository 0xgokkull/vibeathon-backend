import express from 'express';
import { config } from 'dotenv';
import { paymentMiddleware } from 'x402-express';
import cors from 'cors';
import supabase from './config/supabase.js';

config();

const app = express();
const PORT = process.env.PAYMENT_PORT || 4021;

// Enable CORS for frontend
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// ============================================================================
// COMPONENT REGISTRATION & OWNERSHIP
// ============================================================================

// Register component ownership when contributed
app.post('/api/register-component', async (req, res) => {
  const { uniqueId, walletAddress, ipfsHash, componentType, price } = req.body;
  
  if (!uniqueId || !walletAddress) {
    return res.status(400).json({ 
      success: false,
      error: 'Missing required fields: uniqueId and walletAddress' 
    });
  }
  
  try {
    // Store in Supabase components table
    const { data, error } = await supabase
      .from('components')
      .insert([{
        unique_id: uniqueId,
        owner_address: walletAddress,
        ipfs_hash: ipfsHash || uniqueId,
        component_type: componentType || 'unknown',
        price: price || '0.01'
      }])
      .select();
    
    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({ 
        success: false,
        error: 'Failed to register component',
        message: error.message 
      });
    }
    
    res.json({
      success: true,
      message: 'Component registered successfully',
      uniqueId,
      owner: walletAddress,
      data: data[0]
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Get component owner address
app.get('/api/component/:uniqueId/owner', async (req, res) => {
  const { uniqueId } = req.params;
  
  try {
    const { data, error } = await supabase
      .from('components')
      .select('*')
      .eq('unique_id', uniqueId)
      .single();
    
    if (error || !data) {
      return res.status(404).json({ 
        success: false,
        error: 'Component not found' 
      });
    }
    
    res.json({
      success: true,
      uniqueId,
      owner: data.owner_address,
      price: data.price + ' ETH',
      ipfsHash: data.ipfs_hash,
      componentType: data.component_type
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Get components owned by address
app.get('/api/components/owned/:address', async (req, res) => {
  const { address } = req.params;
  
  try {
    const { data, error } = await supabase
      .from('components')
      .select('*')
      .eq('owner_address', address)
      .order('created_at', { ascending: false });
    
    if (error) {
      return res.status(500).json({ 
        success: false,
        error: error.message 
      });
    }
    
    res.json({
      success: true,
      count: data?.length || 0,
      components: data || []
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Get components purchased by address
app.get('/api/components/purchased/:address', async (req, res) => {
  const { address } = req.params;
  
  try {
    const { data, error } = await supabase
      .from('purchases')
      .select('*, components(*)')
      .eq('buyer_address', address)
      .order('purchased_at', { ascending: false });
    
    if (error) {
      return res.status(500).json({ 
        success: false,
        error: error.message 
      });
    }
    
    res.json({
      success: true,
      count: data?.length || 0,
      purchases: data || []
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// ============================================================================
// PAYMENT ENDPOINTS (X402 Protected)
// ============================================================================

// Purchase component endpoint
app.get('/api/component/:uniqueId', async (req, res) => {
  const { uniqueId } = req.params;
  
  try {
    // Get component details
    const { data: component, error } = await supabase
      .from('components')
      .select('*')
      .eq('unique_id', uniqueId)
      .single();
    
    if (error || !component) {
      return res.status(404).json({ 
        success: false,
        error: 'Component not found' 
      });
    }
    
    // Apply X402 payment middleware
    const paymentMW = paymentMiddleware(
      component.owner_address,
      {
        [`GET /api/component/${uniqueId}`]: {
          price: `$${component.price}`,
          network: process.env.NETWORK || 'base-sepolia',
        }
      },
      {
        url: process.env.FACILITATOR_URL || 'https://x402.org/facilitator',
      }
    );
    
    // Apply middleware and handle payment
    paymentMW(req, res, async () => {
      // Payment successful - record purchase
      try {
        const buyerAddress = req.headers['x-wallet-address']; // X402 provides this
        
        if (buyerAddress) {
          await supabase
            .from('purchases')
            .insert([{
              component_id: component.id,
              buyer_address: buyerAddress,
              price: component.price,
              transaction_hash: req.headers['x-transaction-hash']
            }]);
        }
        
        res.json({
          success: true,
          message: '✅ Payment received! Component unlocked.',
          uniqueId,
          owner: component.owner_address,
          ipfsHash: component.ipfs_hash,
          componentType: component.component_type,
          paid: true,
          timestamp: new Date().toISOString()
        });
      } catch (err) {
        console.error('Purchase recording error:', err);
        // Still return success since payment was received
        res.json({
          success: true,
          message: '✅ Payment received! Component unlocked.',
          uniqueId,
          ipfsHash: component.ipfs_hash,
          paid: true
        });
      }
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// ============================================================================
// FREE ENDPOINTS
// ============================================================================

app.get('/api/health', async (req, res) => {
  try {
    const { count } = await supabase
      .from('components')
      .select('*', { count: 'exact', head: true });
    
    res.json({
      status: 'ok',
      message: 'Payment server is running',
      timestamp: new Date().toISOString(),
      network: process.env.NETWORK || 'base-sepolia',
      componentsRegistered: count || 0,
      facilitator: process.env.FACILITATOR_URL
    });
  } catch (error) {
    res.json({
      status: 'ok',
      message: 'Payment server is running',
      timestamp: new Date().toISOString()
    });
  }
});

// Get all components
app.get('/api/components', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('components')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      return res.status(500).json({ 
        success: false,
        error: error.message 
      });
    }
    
    res.json({
      success: true,
      count: data?.length || 0,
      components: data || []
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message,
  });
});

// Start server
app.listen(PORT, () => {
  console.log('\n🚀 X402 Component Payment Server Started!\n');
  console.log('━'.repeat(70));
  console.log(`📍 Server:          http://localhost:${PORT}`);
  console.log(`🌐 Network:         ${process.env.NETWORK || 'base-sepolia'}`);
  console.log(`🔗 Facilitator:     ${process.env.FACILITATOR_URL || 'https://x402.org/facilitator'}`);
  console.log(`💾 Supabase:        ${process.env.SUPABASE_URL ? 'Connected' : 'Not configured'}`);
  console.log('━'.repeat(70));
  console.log('\n📋 Available Endpoints:\n');
  console.log('  🆓 FREE ENDPOINTS:');
  console.log('     GET  /api/health                        - Health check');
  console.log('     GET  /api/components                    - List all components');
  console.log('     POST /api/register-component            - Register component owner');
  console.log('     GET  /api/component/:id/owner           - Get component owner');
  console.log('     GET  /api/components/owned/:address     - Components owned by address');
  console.log('     GET  /api/components/purchased/:address - Components purchased by address');
  console.log('');
  console.log('  💰 PAID ENDPOINTS (X402):');
  console.log('     GET  /api/component/:id                 - Purchase component (0.01 ETH)');
  console.log('\n✅ Server ready to accept payments!\n');
});

export default app;
