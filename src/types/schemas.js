/**
 * Request and Response type definitions for the API
 */

/**
 * POST /api/wallet-data
 * Request Body
 */
const postRequestSchema = {
  wallet_address: "string (required) - The wallet address",
  encrypted_hash: "string (required) - Encrypted hash string",
  unique_id: "string (optional) - Unique identifier (auto-generated if not provided)"
};

/**
 * POST /api/wallet-data
 * Response Body - Success (201)
 */
const postResponseSuccess = {
  success: true,
  message: "Data stored successfully",
  data: {
    id: "number - Database record ID",
    unique_id: "string - UUID",
    wallet_address: "string - Wallet address",
    encrypted_hash: "string - Encrypted hash",
    created_at: "string - ISO timestamp",
    updated_at: "string - ISO timestamp"
  }
};

/**
 * POST /api/wallet-data
 * Response Body - Error (400/500)
 */
const postResponseError = {
  success: false,
  message: "Error message describing what went wrong",
  error: "Detailed error information (optional)"
};

/**
 * GET /api/wallet-data/:wallet_address
 * Response Body - Success (200)
 */
const getResponseSuccess = {
  success: true,
  message: "Data retrieved successfully",
  count: "number - Number of records found",
  data: [
    {
      id: "number - Database record ID",
      unique_id: "string - UUID",
      wallet_address: "string - Wallet address",
      encrypted_hash: "string - Encrypted hash",
      created_at: "string - ISO timestamp",
      updated_at: "string - ISO timestamp"
    }
  ]
};

/**
 * GET /api/wallet-data/:wallet_address
 * Response Body - Error (404/500)
 */
const getResponseError = {
  success: false,
  message: "Error message describing what went wrong",
  error: "Detailed error information (optional)"
};

module.exports = {
  postRequestSchema,
  postResponseSuccess,
  postResponseError,
  getResponseSuccess,
  getResponseError
};
