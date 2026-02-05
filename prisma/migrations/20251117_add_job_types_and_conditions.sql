-- Migration: Add Job Types and Step Conditions System
-- Date: 2025-11-17
-- Author: Claude Code
-- Purpose: Enable extensible job types (Kitting, Packaging, etc.) with conditional step execution
--
-- SAFETY VERIFICATION:
-- ✅ Only uses ADD COLUMN, CREATE TABLE, CREATE TYPE (safe operations)
-- ✅ Only affects KitTrix-owned tables (kitting_jobs, route_steps, + new tables)
-- ✅ No DROP statements
-- ✅ No ALTER COLUMN TYPE statements
-- ✅ All new columns have defaults or are nullable
-- ✅ Backward compatible - existing jobs will default to "KITTING" type
--
-- ROLLBACK SQL (in case of issues):
-- ALTER TABLE kitting_jobs DROP COLUMN job_type;
-- ALTER TABLE kitting_jobs DROP COLUMN job_type_config;
-- DROP TABLE condition_validations;
-- DROP TABLE route_step_conditions;
-- DROP TABLE route_step_condition_templates;
-- DROP TABLE route_step_templates;
-- DROP TABLE job_templates;
-- DROP TABLE job_types;
-- DROP TYPE "ConditionType";
-- DROP TYPE "ConditionPosition";

-- ============================================================================
-- PHASE 1: Create Enums
-- ============================================================================

-- Enum for condition types
CREATE TYPE "ConditionType" AS ENUM (
  'MATERIAL_READY',
  'ART_APPROVAL',
  'TOOLING_PRESENT',
  'QC_CHECK',
  'CUSTOM'
);

-- Enum for condition position (before/after step)
CREATE TYPE "ConditionPosition" AS ENUM (
  'BEFORE_STEP',
  'AFTER_STEP'
);

-- ============================================================================
-- PHASE 2: Add Job Type Fields to Existing Table
-- ============================================================================

-- Add job type column to kitting_jobs (safe - adds column with default)
ALTER TABLE kitting_jobs
ADD COLUMN job_type TEXT DEFAULT 'KITTING' NOT NULL;

-- Add job type config column for type-specific metadata (safe - nullable)
ALTER TABLE kitting_jobs
ADD COLUMN job_type_config JSONB;

-- Create index for faster filtering by job type
CREATE INDEX idx_kitting_jobs_job_type ON kitting_jobs(job_type);

-- ============================================================================
-- PHASE 3: Create Job Type Catalog Table
-- ============================================================================

CREATE TABLE job_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  description TEXT,
  icon TEXT, -- Emoji or icon identifier
  color TEXT, -- Hex color for UI
  is_active BOOLEAN NOT NULL DEFAULT true,
  config JSONB, -- Default configuration for this type
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Insert default job types
INSERT INTO job_types (id, name, display_name, description, icon, color, is_active) VALUES
  ('jt-kitting', 'KITTING', 'Kitting Job', 'Standard kitting operations with route steps', '📦', '#3B82F6', true),
  ('jt-packaging', 'PACKAGING', 'Packaging Job', 'Packaging jobs with conditional step requirements', '📋', '#10B981', true);

-- ============================================================================
-- PHASE 4: Create Route Step Condition Tables
-- ============================================================================

-- Table for conditions attached to route steps
CREATE TABLE route_step_conditions (
  id TEXT PRIMARY KEY,
  route_step_id TEXT NOT NULL REFERENCES route_steps(id) ON DELETE CASCADE,
  condition_type "ConditionType" NOT NULL,
  name TEXT NOT NULL, -- "Material Ready", "Art Approval", etc.
  description TEXT,
  position "ConditionPosition" NOT NULL, -- BEFORE_STEP or AFTER_STEP
  is_required BOOLEAN NOT NULL DEFAULT true,
  validation_api TEXT, -- Optional API endpoint for automated validation
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_route_step_conditions_route_step_id ON route_step_conditions(route_step_id);
CREATE INDEX idx_route_step_conditions_type ON route_step_conditions(condition_type);

-- Table for tracking condition validations during execution
CREATE TABLE condition_validations (
  id TEXT PRIMARY KEY,
  condition_id TEXT NOT NULL REFERENCES route_step_conditions(id) ON DELETE CASCADE,
  execution_id TEXT NOT NULL, -- References kit_executions.id or step_executions.id
  validated_by TEXT NOT NULL, -- User ID who validated
  validated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  bypassed BOOLEAN NOT NULL DEFAULT false, -- Supervisor override flag
  bypassed_by TEXT, -- Supervisor user ID who approved bypass
  notes TEXT, -- Reason for bypass or validation notes
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_condition_validations_condition_id ON condition_validations(condition_id);
CREATE INDEX idx_condition_validations_execution_id ON condition_validations(execution_id);

-- ============================================================================
-- PHASE 5: Create Template System Tables
-- ============================================================================

-- Job templates for quick job creation
CREATE TABLE job_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  job_type TEXT NOT NULL, -- References job type name
  template_data JSONB NOT NULL, -- Complete job configuration
  is_public BOOLEAN NOT NULL DEFAULT false,
  created_by TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Index for filtering by job type
CREATE INDEX idx_job_templates_job_type ON job_templates(job_type);

-- Route step templates for reusable steps
CREATE TABLE route_step_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  expected_seconds INTEGER NOT NULL,
  instruction_type "InstructionType" NOT NULL DEFAULT 'NONE',
  instruction_url TEXT,
  instruction_text TEXT,
  auto_loop BOOLEAN NOT NULL DEFAULT true,
  category TEXT, -- "Assembly", "Inspection", "Packaging", etc.
  is_public BOOLEAN NOT NULL DEFAULT false,
  created_by TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Index for filtering by category
CREATE INDEX idx_route_step_templates_category ON route_step_templates(category);

-- Condition templates for reusable conditions
CREATE TABLE route_step_condition_templates (
  id TEXT PRIMARY KEY,
  step_template_id TEXT REFERENCES route_step_templates(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  condition_type "ConditionType" NOT NULL,
  position "ConditionPosition" NOT NULL,
  is_required BOOLEAN NOT NULL DEFAULT true,
  validation_api TEXT,
  is_public BOOLEAN NOT NULL DEFAULT false,
  created_by TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Index for filtering by step template
CREATE INDEX idx_route_step_condition_templates_step_id ON route_step_condition_templates(step_template_id);

-- ============================================================================
-- PHASE 6: Data Backfill (ensure all existing jobs have job_type)
-- ============================================================================

-- Backfill: Ensure all existing jobs are marked as KITTING type
UPDATE kitting_jobs
SET job_type = 'KITTING'
WHERE job_type IS NULL;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Verification queries (run these to verify migration success):
-- SELECT COUNT(*) FROM job_types; -- Should return 2 (KITTING, PACKAGING)
-- SELECT job_type, COUNT(*) FROM kitting_jobs GROUP BY job_type; -- All should be KITTING
-- \d+ route_step_conditions -- Should show new table structure
-- \dT -- Should show new enum types
