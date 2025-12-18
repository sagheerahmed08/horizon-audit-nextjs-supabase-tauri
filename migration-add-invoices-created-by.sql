-- ============================================================================
-- MIGRATION: Add created_by column to invoices table
-- ============================================================================
-- This migration adds the created_by field to track which user created each invoice
-- Run this if you have an existing database without this column
-- ============================================================================

-- Add created_by column to invoices table
ALTER TABLE public.invoices 
ADD COLUMN IF NOT EXISTS created_by text DEFAULT '' NOT NULL;

-- Add index for created_by
CREATE INDEX IF NOT EXISTS idx_invoices_created_by ON public.invoices(created_by);

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

