import express from 'express';
import { storeWalletData, getWalletData, getAllWalletData } from '../controllers/walletController.js';
import { 
  registerComponent, 
  getComponentOwner, 
  getComponentsOwned, 
  getComponentsPurchased, 
  getAllComponents,
  purchaseComponent,
  purchaseComponentById
} from '../controllers/componentController.js';

const router = express.Router();

// ============================================================================
// WALLET DATA ENDPOINTS
// ============================================================================

// POST - Store wallet data
router.post('/wallet-data', storeWalletData);
router.post('/wallet-data/', storeWalletData);

// GET ALL - Retrieve all wallet data
router.get('/all-wallet-data', getAllWalletData);

// GET - Retrieve wallet data by wallet address
router.get('/wallet-data/:wallet_address', getWalletData);
router.get('/wallet-data/:wallet_address/', getWalletData);

// ============================================================================
// COMPONENT ENDPOINTS
// ============================================================================

// POST - Register component ownership
router.post('/register-component', registerComponent);

// GET - Get all components
router.get('/components', getAllComponents);

// POST - Purchase component by numeric ID (must come before :uniqueId route)
router.post('/component/:id(\\d+)/purchase', purchaseComponentById);

// POST - Purchase component by UUID
router.post('/component/:uniqueId/purchase', purchaseComponent);

// GET - Get component owner
router.get('/component/:uniqueId/owner', getComponentOwner);

// GET - Get components owned by address
router.get('/components/owned/:address', getComponentsOwned);

// GET - Get components purchased by address
router.get('/components/purchased/:address', getComponentsPurchased);

export default router;
