export type InstructionType = 'NONE' | 'VIDEO' | 'IMAGE' | 'TEXT';
export type ExecutionInterface = 'STEPS' | 'TARGET' | 'BASIC' | 'START_STOP';

export interface RouteStep {
  id?: string;
  name: string;
  expectedSeconds: number;
  order?: number;
  instructionType: InstructionType;
  instructionUrl?: string;
  instructionText?: string;
  autoLoop: boolean;
}

export interface KittingJobData {
  customerName: string;
  jobNumber: string;
  dueDate: string;
  orderedQuantity: number;
  runLength: number;
  customerSpec: string;
  description: string;
  setup: number; // seconds
  makeReady: number; // seconds
  takeDown: number; // seconds
  stationCount?: number; // optional for job creation, defaults to 1
  routeSteps: RouteStep[]; // array of route steps with instructions
  executionInterface?: ExecutionInterface; // optional for job creation
}

export interface KittingJob {
  id: string;
  customerName: string;
  jobNumber: string;
  dueDate: string;
  orderedQuantity: number;
  runLength: number;
  customerSpec: string;
  description: string;
  setup: number;
  makeReady: number;
  takeDown: number;
  stationCount: number; // number of planned stations (default: 1)
  routeSteps: RouteStep[];
  expectedKitDuration: number; // EKD - calculated
  expectedJobDuration: number; // EJD - calculated
  executionInterface: ExecutionInterface; // execution interface preference
  status: 'scheduled' | 'in-progress' | 'completed' | 'paused';
  createdAt: string;
  scheduledDate?: string;
  scheduledStartTime?: string;
}

export interface KitProgress {
  kitNumber: number;
  startTime: string;
  endTime?: string;
  actualDuration?: number;
  currentStepIndex: number;
  stepStartTime?: string;
  completed: boolean;
}

export interface JobProgress {
  id?: string; // JobProgress record ID
  jobId: string;
  startTime?: string;
  endTime?: string;
  actualJobDuration?: number;
  completedKits: number;
  remainingKits: number;
  currentKit?: KitProgress;
  completedKitsHistory: KitProgress[];
  isActive: boolean;
  pausedTime?: number; // accumulated pause time in seconds
}

export type JobStatus = 'scheduled' | 'in-progress' | 'completed' | 'paused';

export interface TimerState {
  jobStartTime?: number;
  kitStartTime?: number;
  stepStartTime?: number;
  isRunning: boolean;
  isPaused: boolean;
  pausedDuration: number;
}

// ============================================================================
// JOB TYPE SYSTEM
// ============================================================================

export interface JobType {
  id: string;
  name: string; // "KITTING", "PACKAGING", "ASSEMBLY"
  displayName: string; // "Kitting Job", "Packaging Job"
  description?: string;
  icon?: string; // Emoji or icon identifier
  color?: string; // Hex color for UI
  isActive: boolean;
  config?: any; // Type-specific configuration
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// CONDITION SYSTEM
// ============================================================================

export type ConditionType =
  | 'MATERIAL_READY'
  | 'ART_APPROVAL'
  | 'TOOLING_PRESENT'
  | 'QC_CHECK'
  | 'CUSTOM';

export type ConditionPosition = 'BEFORE_STEP' | 'AFTER_STEP';

export interface RouteStepCondition {
  id: string;
  routeStepId: string;
  conditionType: ConditionType;
  name: string; // "Material Ready", "Art Approval"
  description?: string;
  position: ConditionPosition; // BEFORE_STEP or AFTER_STEP
  isRequired: boolean;
  validationApi?: string; // Optional API endpoint for automated validation
  createdAt: string;
  updatedAt: string;
}

export interface ConditionValidation {
  id: string;
  conditionId: string;
  executionId: string; // KitExecution or StepExecution ID
  validatedBy: string; // User ID
  validatedAt: string;
  bypassed: boolean; // Supervisor override flag
  bypassedBy?: string; // Supervisor user ID
  notes?: string;
}

// ============================================================================
// TEMPLATE SYSTEM
// ============================================================================

export interface JobTemplate {
  id: string;
  name: string;
  description?: string;
  jobType: string; // Job type name
  templateData: any; // Complete job configuration
  isPublic: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface RouteStepTemplate {
  id: string;
  name: string;
  description?: string;
  expectedSeconds: number;
  instructionType: InstructionType;
  instructionUrl?: string;
  instructionText?: string;
  autoLoop: boolean;
  category?: string; // "Assembly", "Inspection", "Packaging"
  isPublic: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  conditions?: RouteStepConditionTemplate[];
}

export interface RouteStepConditionTemplate {
  id: string;
  stepTemplateId?: string;
  name: string;
  description?: string;
  conditionType: ConditionType;
  position: ConditionPosition;
  isRequired: boolean;
  validationApi?: string;
  isPublic: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// EXTENDED KITTING JOB WITH NEW FIELDS
// ============================================================================

export interface ExtendedKittingJob extends KittingJob {
  jobType: string; // "KITTING", "PACKAGING", etc.
  jobTypeConfig?: any; // Type-specific metadata
}