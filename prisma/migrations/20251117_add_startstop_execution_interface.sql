-- Migration: Add START_STOP execution interface
-- Date: 2025-11-17
-- Purpose: Add new START_STOP execution interface option for packaging jobs
--
-- SAFETY VERIFICATION:
-- ✅ Only adds new enum value (safe operation)
-- ✅ No data modification
-- ✅ No DROP statements
-- ✅ Backward compatible - existing jobs unaffected
--
-- ROLLBACK SQL (if needed):
-- This cannot be easily rolled back in PostgreSQL without recreating the entire enum.
-- If rollback is needed, contact database administrator.

-- Add new value to ExecutionInterface enum
ALTER TYPE "ExecutionInterface" ADD VALUE IF NOT EXISTS 'START_STOP';

-- Verification query:
-- SELECT enum_range(NULL::"ExecutionInterface");
-- Should show: {STEPS,TARGET,BASIC,START_STOP}
