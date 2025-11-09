import supabase from '../config/supabase.js';

/**
 * POST - Store wallet data
 * Stores wallet_address, encrypted_hash, ipfs_hash, component_type and optional unique_id in the database
 */
export const storeWalletData = async (req, res) => {
  try {
    const { wallet_address, encrypted_hash, ipfs_hash, component_type, unique_id } = req.body;

    // Validate required fields
    if (!wallet_address || !encrypted_hash) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: wallet_address and encrypted_hash are required'
      });
    }

    // Prepare data object
    const dataToInsert = {
      wallet_address: wallet_address.trim(),
      encrypted_hash: encrypted_hash.trim()
    };

    // Add optional fields
    if (ipfs_hash) {
      dataToInsert.ipfs_hash = ipfs_hash.trim();
    }
    
    if (component_type) {
      dataToInsert.component_type = component_type.trim();
    }

    // Add unique_id only if provided and it's a valid UUID format
    // Otherwise let the database auto-generate it
    if (unique_id) {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (uuidRegex.test(unique_id)) {
        dataToInsert.unique_id = unique_id;
      }
      // If not a valid UUID, ignore it and let DB auto-generate
    }

    // Insert data into Supabase
    const { data, error } = await supabase
      .from('wallet_data')
      .insert([dataToInsert])
      .select();

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to store data',
        error: error.message
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Data stored successfully',
      data: data[0]
    });

  } catch (error) {
    console.error('Server error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

/**
 * GET - Retrieve wallet data by wallet address
 * Returns all records associated with a specific wallet address
 */
export const getWalletData = async (req, res) => {
  try {
    const { wallet_address } = req.params;

    // Validate wallet address
    if (!wallet_address) {
      return res.status(400).json({
        success: false,
        message: 'wallet_address parameter is required'
      });
    }

    // Query data from Supabase
    const { data, error } = await supabase
      .from('wallet_data')
      .select('*')
      .eq('wallet_address', wallet_address.trim())
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve data',
        error: error.message
      });
    }

    if (!data || data.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No data found for this wallet address'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Data retrieved successfully',
      count: data.length,
      data: data
    });

  } catch (error) {
    console.error('Server error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

/**
 * GET ALL - Retrieve all wallet data
 */
export const getAllWalletData = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('wallet_data')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve data',
        error: error.message
      });
    }

    return res.status(200).json({
      success: true,
      count: data?.length || 0,
      data: data || []
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
