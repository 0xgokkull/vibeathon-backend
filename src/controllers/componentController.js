import supabase from '../config/supabase.js';

/**
 * Component Registration & Ownership Controllers
 */

// Register component ownership
export const registerComponent = async (req, res) => {
  const { uniqueId, walletAddress, ipfsHash, componentType, price } = req.body;
  
  if (!uniqueId || !walletAddress) {
    return res.status(400).json({ 
      success: false,
      error: 'Missing required fields: uniqueId and walletAddress' 
    });
  }
  
  try {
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
};

// Get component owner
export const getComponentOwner = async (req, res) => {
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
};

// Get components owned by address
export const getComponentsOwned = async (req, res) => {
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
};

// Get components purchased by address
export const getComponentsPurchased = async (req, res) => {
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
};

// Get all components
export const getAllComponents = async (req, res) => {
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
};

// Purchase component by UUID (simplified without X402 for now)
export const purchaseComponent = async (req, res) => {
  const { uniqueId } = req.params;
  const { buyerAddress, transactionHash } = req.body;
  
  try {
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
    
    // Record purchase
    if (buyerAddress) {
      await supabase
        .from('purchases')
        .insert([{
          component_id: component.id,
          buyer_address: buyerAddress,
          price: component.price,
          transaction_hash: transactionHash
        }]);
    }
    
    res.json({
      success: true,
      message: '✅ Component unlocked!',
      uniqueId,
      owner: component.owner_address,
      ipfsHash: component.ipfs_hash,
      componentType: component.component_type,
      paid: true,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
};

// Purchase component by numeric ID (for frontend compatibility)
export const purchaseComponentById = async (req, res) => {
  const componentId = req.params.id;
  const { buyerAddress, transactionHash } = req.body;
  
  try {
    // First, try to get from components table by numeric ID
    const { data: component, error: componentError } = await supabase
      .from('components')
      .select('*')
      .eq('id', componentId)
      .single();
    
    // If not found in components table, try wallet_data table
    if (componentError || !component) {
      const { data: walletComponent, error: walletError } = await supabase
        .from('wallet_data')
        .select('*')
        .eq('id', componentId)
        .single();
      
      if (walletError || !walletComponent) {
        return res.status(404).json({ 
          success: false,
          error: 'Component not found in either components or wallet_data table'
        });
      }
      
      // Return the IPFS hash from wallet_data (not encrypted_hash!)
      return res.json({
        success: true,
        message: '✅ Component unlocked!',
        componentId: walletComponent.id,
        uniqueId: walletComponent.unique_id,
        owner: walletComponent.wallet_address,
        ipfsHash: walletComponent.ipfs_hash || null,
        componentType: walletComponent.component_type,
        paid: true,
        timestamp: new Date().toISOString(),
        source: 'wallet_data'
      });
    }
    
    // Record purchase in components table
    if (buyerAddress) {
      await supabase
        .from('purchases')
        .insert([{
          component_id: component.id,
          buyer_address: buyerAddress,
          price: component.price,
          transaction_hash: transactionHash
        }]);
    }
    
    res.json({
      success: true,
      message: '✅ Component unlocked!',
      componentId: component.id,
      uniqueId: component.unique_id,
      owner: component.owner_address,
      ipfsHash: component.ipfs_hash,
      componentType: component.component_type,
      paid: true,
      timestamp: new Date().toISOString(),
      source: 'components'
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
};
