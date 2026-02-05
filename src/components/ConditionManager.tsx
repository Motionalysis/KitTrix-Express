import React, { useState, useEffect } from 'react';
import { RouteStep, RouteStepCondition, ConditionPosition } from '../types/kitting';
import { apiUrl } from '../config/api';
import AddConditionDialog from './AddConditionDialog';

interface ConditionManagerProps {
  isOpen: boolean;
  onClose: () => void;
  routeStep: RouteStep;
  jobNumber: string;
  customerName: string;
}

const CONDITION_TYPE_ICONS: Record<string, string> = {
  MATERIAL_READY: '📦',
  ART_APPROVAL: '🎨',
  TOOLING_PRESENT: '🔧',
  QC_CHECK: '✓',
  CUSTOM: '⚙️'
};

const CONDITION_TYPE_LABELS: Record<string, string> = {
  MATERIAL_READY: 'Material Ready',
  ART_APPROVAL: 'Art Approval',
  TOOLING_PRESENT: 'Tooling Present',
  QC_CHECK: 'QC Check',
  CUSTOM: 'Custom'
};

const ConditionManager: React.FC<ConditionManagerProps> = ({
  isOpen,
  onClose,
  routeStep,
  jobNumber,
  customerName
}) => {
  const [conditions, setConditions] = useState<RouteStepCondition[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [addDialogState, setAddDialogState] = useState<{
    isOpen: boolean;
    position: ConditionPosition;
    existingCondition?: RouteStepCondition;
  }>({
    isOpen: false,
    position: 'BEFORE_STEP'
  });

  useEffect(() => {
    if (isOpen && routeStep?.id) {
      fetchConditions();
    }
  }, [isOpen, routeStep?.id]);

  const fetchConditions = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(apiUrl(`/api/route-steps/${routeStep.id}/conditions`));
      if (!response.ok) throw new Error('Failed to fetch conditions');
      const data = await response.json();
      setConditions(data);
    } catch (error) {
      console.error('Error fetching conditions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteCondition = async (conditionId: string) => {
    if (!confirm('Are you sure you want to delete this condition?')) {
      return;
    }

    try {
      const response = await fetch(apiUrl(`/api/conditions/${conditionId}`), {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error('Failed to delete condition');

      await fetchConditions();
    } catch (error) {
      console.error('Error deleting condition:', error);
      alert('Failed to delete condition');
    }
  };

  const handleAddCondition = (position: ConditionPosition) => {
    setAddDialogState({
      isOpen: true,
      position,
      existingCondition: undefined
    });
  };

  const handleEditCondition = (condition: RouteStepCondition) => {
    setAddDialogState({
      isOpen: true,
      position: condition.position,
      existingCondition: condition
    });
  };

  const handleConditionAdded = () => {
    fetchConditions();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  // Separate conditions by position
  const beforeConditions = conditions.filter(c => c.position === 'BEFORE_STEP');
  const afterConditions = conditions.filter(c => c.position === 'AFTER_STEP');

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
        onClick={onClose}
        onKeyDown={handleKeyPress}
      >
        <div
          className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-6 py-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xl font-bold">⚙️ Condition Manager</h2>
              <button
                onClick={onClose}
                className="text-white/80 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="text-sm text-purple-100 space-y-1">
              <div>Job: <span className="font-semibold">{jobNumber}</span> ({customerName})</div>
              <div>Step: <span className="font-semibold">{routeStep.name}</span></div>
            </div>
          </div>

          {/* Body - Scrollable */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {isLoading ? (
              <div className="text-center py-12 text-gray-500">
                <div className="animate-spin w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full mx-auto mb-2"></div>
                Loading conditions...
              </div>
            ) : (
              <>
                {/* Pre-Step Conditions */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                      <span className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-bold">
                        →
                      </span>
                      Pre-Step Conditions
                    </h3>
                    <button
                      onClick={() => handleAddCondition('BEFORE_STEP')}
                      className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1"
                    >
                      <span className="text-lg">+</span>
                      Add Pre-Step Condition
                    </button>
                  </div>

                  {beforeConditions.length === 0 ? (
                    <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-6 text-center text-gray-500">
                      No pre-step conditions defined
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {beforeConditions.map((condition) => (
                        <ConditionCard
                          key={condition.id}
                          condition={condition}
                          onEdit={() => handleEditCondition(condition)}
                          onDelete={() => handleDeleteCondition(condition.id)}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Step Card */}
                <div className="bg-gradient-to-r from-purple-50 to-purple-100 border-2 border-purple-300 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-600 text-white rounded-lg flex items-center justify-center font-bold">
                      {routeStep.order || '#'}
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-purple-900">{routeStep.name}</div>
                      <div className="text-sm text-purple-700">
                        Expected: {Math.floor(routeStep.expectedSeconds / 60)}m {routeStep.expectedSeconds % 60}s
                      </div>
                    </div>
                  </div>
                </div>

                {/* Post-Step Conditions */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                      <span className="w-8 h-8 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-sm font-bold">
                        ✓
                      </span>
                      Post-Step Conditions
                    </h3>
                    <button
                      onClick={() => handleAddCondition('AFTER_STEP')}
                      className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors flex items-center gap-1"
                    >
                      <span className="text-lg">+</span>
                      Add Post-Step Condition
                    </button>
                  </div>

                  {afterConditions.length === 0 ? (
                    <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-6 text-center text-gray-500">
                      No post-step conditions defined
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {afterConditions.map((condition) => (
                        <ConditionCard
                          key={condition.id}
                          condition={condition}
                          onEdit={() => handleEditCondition(condition)}
                          onDelete={() => handleDeleteCondition(condition.id)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex items-center justify-between">
            <div className="text-sm text-gray-600">
              {conditions.length === 0 ? (
                'No conditions defined for this step'
              ) : (
                <>
                  Total: <span className="font-semibold">{conditions.length}</span> condition{conditions.length !== 1 ? 's' : ''}
                  {' '}({beforeConditions.length} pre-step, {afterConditions.length} post-step)
                </>
              )}
            </div>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Add/Edit Condition Dialog */}
      <AddConditionDialog
        isOpen={addDialogState.isOpen}
        onClose={() => setAddDialogState({ ...addDialogState, isOpen: false })}
        routeStepId={routeStep.id!}
        position={addDialogState.position}
        existingCondition={addDialogState.existingCondition}
        onConditionAdded={handleConditionAdded}
      />
    </>
  );
};

// Condition Card Component
interface ConditionCardProps {
  condition: RouteStepCondition;
  onEdit: () => void;
  onDelete: () => void;
}

const ConditionCard: React.FC<ConditionCardProps> = ({ condition, onEdit, onDelete }) => {
  const icon = CONDITION_TYPE_ICONS[condition.conditionType] || '⚙️';
  const label = CONDITION_TYPE_LABELS[condition.conditionType] || condition.conditionType;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-xl flex-shrink-0">
          {icon}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-gray-900 truncate">{condition.name}</h4>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-700 rounded">
                  {label}
                </span>
                {condition.isRequired && (
                  <span className="text-xs px-2 py-0.5 bg-red-100 text-red-700 rounded font-medium">
                    Required
                  </span>
                )}
                {!condition.isRequired && (
                  <span className="text-xs px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded">
                    Optional
                  </span>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                onClick={onEdit}
                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                title="Edit condition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
              <button
                onClick={onDelete}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                title="Delete condition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </div>

          {/* Description */}
          {condition.description && (
            <p className="text-sm text-gray-600 mt-2">{condition.description}</p>
          )}

          {/* Validation API */}
          {condition.validationApi && (
            <div className="mt-2 text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded">
              <span className="font-medium">API:</span> {condition.validationApi}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConditionManager;
