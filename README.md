# Vibe Backend API

Backend for storing wallet components with encrypted and plain IPFS hashes.

## 🚀 Quick Start

```bash
npm install
npm run dev
```

Server runs on `http://localhost:5002`

## ⚙️ Setup

1. Copy `.env.example` to `.env`
2. Add your Supabase credentials
3. Run `database-setup.sql` in Supabase SQL Editor
4. Start server: `npm run dev`

## 📡 API Endpoints

### Wallet Data
- `POST /api/wallet-data` - Store component
- `GET /api/wallet-data/:address` - Get user's components
- `GET /api/all-wallet-data` - Get all components

### Components Marketplace
- `POST /api/register-component` - Register for sale
- `GET /api/components` - List all
- `GET /api/component/:id/owner` - Get owner
- `GET /api/components/owned/:address` - User's owned
- `GET /api/components/purchased/:address` - User's purchased
- `POST /api/component/:id/purchase` - Buy component

## 📦 Request Format

```json
{
  "wallet_address": "0x...",
  "encrypted_hash": "U2FsdGVkX1...",
  "ipfs_hash": "QmAbc123...",
  "component_type": "Button"
}
```

## �️ Database Setup

Run `database-setup.sql` in Supabase to create:
- `wallet_data` table
- `components` table
- `purchases` table
