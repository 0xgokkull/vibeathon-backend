-- ============================================
-- COMPLETE DATABASE SETUP
-- Run this in your Supabase SQL Editor
-- ============================================

-- Step 1: Add new columns to wallet_data table
ALTER TABLE wallet_data 
ADD COLUMN IF NOT EXISTS ipfs_hash TEXT,
ADD COLUMN IF NOT EXISTS component_type TEXT;

-- Step 2: Create components table for component ownership
CREATE TABLE IF NOT EXISTS components (
    id BIGSERIAL PRIMARY KEY,
    unique_id TEXT UNIQUE NOT NULL,
    owner_address TEXT NOT NULL,
    ipfs_hash TEXT NOT NULL,
    component_type TEXT DEFAULT 'unknown',
    price DECIMAL(10, 4) DEFAULT 0.01,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Step 3: Create purchases table for tracking component purchases
CREATE TABLE IF NOT EXISTS purchases (
    id BIGSERIAL PRIMARY KEY,
    component_id BIGINT REFERENCES components(id) ON DELETE CASCADE,
    buyer_address TEXT NOT NULL,
    price DECIMAL(10, 4) NOT NULL,
    transaction_hash TEXT,
    purchased_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Step 4: Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_components_owner ON components(owner_address);
CREATE INDEX IF NOT EXISTS idx_components_unique_id ON components(unique_id);
CREATE INDEX IF NOT EXISTS idx_purchases_buyer ON purchases(buyer_address);
CREATE INDEX IF NOT EXISTS idx_purchases_component ON purchases(component_id);

-- Step 5: Enable Row Level Security (if not already enabled)
DO $$ 
BEGIN
    ALTER TABLE components ENABLE ROW LEVEL SECURITY;
EXCEPTION
    WHEN undefined_table THEN NULL;
END $$;

DO $$ 
BEGIN
    ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
EXCEPTION
    WHEN undefined_table THEN NULL;
END $$;

-- Step 6: Create policies (drop existing ones first)
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Allow all operations on components" ON components;
    CREATE POLICY "Allow all operations on components" ON components
        FOR ALL
        USING (true)
        WITH CHECK (true);
EXCEPTION
    WHEN undefined_table THEN NULL;
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Allow all operations on purchases" ON purchases;
    CREATE POLICY "Allow all operations on purchases" ON purchases
        FOR ALL
        USING (true)
        WITH CHECK (true);
EXCEPTION
    WHEN undefined_table THEN NULL;
    WHEN duplicate_object THEN NULL;
END $$;
