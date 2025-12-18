-- ============================================================================
-- MIGRATION: Add client_id column to quotations table
-- ============================================================================
-- This migration adds the missing client_id field to the quotations table
-- Run this if you have an existing database without this column
-- ============================================================================

-- Add client_id column to quotations table
alter table public.quotations 
add column if not exists client_id bigint references public.clients(id) on delete set null;

-- Add index for client_id
create index if not exists idx_quotations_client_id on public.quotations(client_id);

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

