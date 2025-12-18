-- ============================================================================
-- MIGRATION: Remove quantity and unit_price columns from quotation_items table
-- ============================================================================
-- This migration removes the quantity and unit_price columns if they exist
-- Run this if you have an existing database with these columns
-- ============================================================================

-- Remove quantity column if it exists
ALTER TABLE public.quotation_items 
DROP COLUMN IF EXISTS quantity;

-- Remove unit_price column if it exists
ALTER TABLE public.quotation_items 
DROP COLUMN IF EXISTS unit_price;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

