import React, { useState, useEffect } from 'react';
import { RouteStepCondition, ConditionPosition } from '../types/kitting';
import { apiUrl } from '../config/api';

interface ConditionChecklistProps {
  routeStepId: string;
  position: ConditionPosition;
  kitExecutionId: string;
  onAllConditionsMet: () => void;
  onConditionsBlocking: () => void;
}

interface ConditionValidationState {
  [conditionId: string]: {
    validated: boolean;
    bypassed: boolean;
    validatedBy?: string;
    bypassedBy?: string;
    notes?: string;
  };
}

const CONDITION_TYPE_ICONS: Record<string, string> = {
  MATERIAL_READY: '📦',
  ART_APPROVAL: '🎨',
  TOOLING_PRESENT: '🔧',
  QC_CHECK: '✓',
  CUSTOM: '⚙️'
};

const ConditionChecklist: React.FC<ConditionChecklistProps> = ({
  routeStepId,
  position,
  kitExecutionId,
  onAllConditionsMet,
  onConditionsBlocking
}) => {
  const [conditions, setConditions] = useState<RouteStepCondition[]>([]);
  const [validationState, setValidationState] = useState<ConditionValidationState>({});
  const [isLoading, setIsLoading] = useState(true);
  const [bypassRequestState, setBypassRequestState] = useState<{
    conditionId: string | null;
    notes: string;
    isSubmitting: boolean;
  }>({
    conditionId: null,
    notes: '',
    isSubmitting: false
  });

  // Fetch conditions for this route step
  useEffect(() => {
    const fetchConditions = async () => {
      try {
        const response = await fetch(
          apiUrl(`/api/route-steps/${routeStepId}/conditions?position=${position}`)
        );

        if (!response.ok) throw new Error('Failed to fetch conditions');

        const data: RouteStepCondition[] = await response.json();
        const filteredConditions = data.filter(c => c.position === position);
        setConditions(filteredConditions);

        // Initialize validation state
        const initialState: ConditionValidationState = {};
        filteredConditions.forEach(condition => {
          initialState[condition.id] = {
            validated: false,
            bypassed: false
          };
        });
        setValidationState(initialState);
      } catch (error) {
        console.error('Error fetching conditions:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchConditions();
  }, [routeStepId, position]);

  // Check if all required conditions are met
  useEffect(() => {
    const requiredConditions = conditions.filter(c => c.isRequired);
    const allRequiredMet = requiredConditions.every(condition => {
      const state = validationState[condition.id];
      return state?.validated || state?.bypassed;
    });

    if (conditions.length === 0) {
      // No conditions - allow progression
      onAllConditionsMet();
    } else if (allRequiredMet) {
      onAllConditionsMet();
    } else {
      onConditionsBlocking();
    }
  }, [conditions, validationState, onAllConditionsMet, onConditionsBlocking]);

  const handleValidate = async (conditionId: string) => {
    try {
      const response = await fetch(apiUrl(`/api/conditions/${conditionId}/validate`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          executionId: kitExecutionId,
          validatedBy: 'current_user', // TODO: Replace with actual user ID
          notes: ''
        })
      });

      if (!response.ok) throw new Error('Failed to validate condition');

      setValidationState(prev => ({
        ...prev,
        [conditionId]: {
          ...prev[conditionId],
          validated: true,
          validatedBy: 'current_user'
        }
      }));
    } catch (error) {
      console.error('Error validating condition:', error);
      alert('Failed to validate condition');
    }
  };

  const handleRequestBypass = (conditionId: string) => {
    setBypassRequestState({
      conditionId,
      notes: '',
      isSubmitting: false
    });
  };

  const handleSubmitBypassRequest = async () => {
    if (!bypassRequestState.conditionId) return;

    setBypassRequestState(prev => ({ ...prev, isSubmitting: true }));

    try {
      const response = await fetch(
        apiUrl(`/api/conditions/${bypassRequestState.conditionId}/bypass`),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            executionId: kitExecutionId,
            validatedBy: 'current_user', // TODO: Replace with actual user ID
            bypassedBy: 'supervisor_user', // TODO: Replace with actual supervisor ID
            notes: bypassRequestState.notes
          })
        }
      );

      if (!response.ok) throw new Error('Failed to bypass condition');

      setValidationState(prev => ({
        ...prev,
        [bypassRequestState.conditionId!]: {
          ...prev[bypassRequestState.conditionId!],
          bypassed: true,
          bypassedBy: 'supervisor_user',
          notes: bypassRequestState.notes
        }
      }));

      setBypassRequestState({
        conditionId: null,
        notes: '',
        isSubmitting: false
      });
    } catch (error) {
      console.error('Error bypassing condition:', error);
      alert('Failed to bypass condition');
      setBypassRequestState(prev => ({ ...prev, isSubmitting: false }));
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
        <div className="flex items-center gap-2 text-gray-500">
          <div className="animate-spin w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full"></div>
          <span>Loading conditions...</span>
        </div>
      </div>
    );
  }

  if (conditions.length === 0) {
    return null; // No conditions to display
  }

  const positionLabel = position === 'BEFORE_STEP' ? 'Pre-Step' : 'Post-Step';
  const positionIcon = position === 'BEFORE_STEP' ? '→' : '✓';
  const positionColor = position === 'BEFORE_STEP' ? 'blue' : 'green';

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-8 h-8 bg-${positionColor}-100 text-${positionColor}-600 rounded-full flex items-center justify-center text-sm font-bold`}>
          {positionIcon}
        </div>
        <h3 className="text-lg font-semibold text-gray-900">
          {positionLabel} Conditions
        </h3>
      </div>

      {/* Condition Cards */}
      <div className="space-y-2">
        {conditions.map((condition) => {
          const state = validationState[condition.id] || { validated: false, bypassed: false };
          const icon = CONDITION_TYPE_ICONS[condition.conditionType] || '⚙️';
          const isMet = state.validated || state.bypassed;

          return (
            <div
              key={condition.id}
              className={`
                p-4 rounded-lg border-2 transition-all
                ${isMet
                  ? state.bypassed
                    ? 'bg-yellow-50 border-yellow-400'
                    : 'bg-green-50 border-green-400'
                  : condition.isRequired
                    ? 'bg-red-50 border-red-400'
                    : 'bg-gray-50 border-gray-300'
                }
              `}
            >
              <div className="flex items-start gap-3">
                {/* Icon */}
                <div className="text-2xl flex-shrink-0 mt-0.5">
                  {isMet ? (state.bypassed ? '⚠️' : '✅') : '⏸️'}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xl">{icon}</span>
                        <h4 className="font-semibold text-gray-900">{condition.name}</h4>
                      </div>

                      {condition.description && (
                        <p className="text-sm text-gray-600 mt-1">{condition.description}</p>
                      )}

                      {/* Status badges */}
                      <div className="flex items-center gap-2 mt-2">
                        {condition.isRequired && (
                          <span className="text-xs px-2 py-0.5 bg-red-100 text-red-700 rounded font-medium">
                            Required
                          </span>
                        )}

                        {isMet && state.validated && (
                          <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded font-medium">
                            ✅ Validated
                          </span>
                        )}

                        {isMet && state.bypassed && (
                          <span className="text-xs px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded font-medium">
                            ⚠️ Bypassed by Supervisor
                          </span>
                        )}

                        {!isMet && (
                          <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-700 rounded">
                            ⏸️ Pending
                          </span>
                        )}
                      </div>

                      {/* Bypass notes */}
                      {state.bypassed && state.notes && (
                        <div className="mt-2 text-xs text-gray-600 bg-white p-2 rounded border border-gray-200">
                          <strong>Bypass Reason:</strong> {state.notes}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    {!isMet && (
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        <button
                          onClick={() => handleValidate(condition.id)}
                          className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition-colors whitespace-nowrap"
                        >
                          ✓ Validate
                        </button>

                        {condition.isRequired && (
                          <button
                            onClick={() => handleRequestBypass(condition.id)}
                            className="px-3 py-1.5 bg-yellow-600 hover:bg-yellow-700 text-white text-sm rounded-lg transition-colors whitespace-nowrap"
                          >
                            ⚠️ Request Bypass
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bypass Request Modal */}
      {bypassRequestState.conditionId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Request Supervisor Bypass
            </h3>

            <p className="text-sm text-gray-600 mb-4">
              This condition cannot be met. Please provide a reason for the supervisor bypass request.
            </p>

            <textarea
              value={bypassRequestState.notes}
              onChange={(e) => setBypassRequestState(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Reason for bypass (e.g., 'Material delayed, supervisor approved alternate')"
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 mb-4"
            />

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setBypassRequestState({ conditionId: null, notes: '', isSubmitting: false })}
                disabled={bypassRequestState.isSubmitting}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitBypassRequest}
                disabled={bypassRequestState.isSubmitting || !bypassRequestState.notes.trim()}
                className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {bypassRequestState.isSubmitting ? 'Submitting...' : 'Submit Bypass Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConditionChecklist;
