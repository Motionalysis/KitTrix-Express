import React, { useState, useEffect } from 'react';
import { ConditionType, ConditionPosition, RouteStepCondition } from '../types/kitting';
import { apiUrl } from '../config/api';

interface AddConditionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  routeStepId: string;
  position: ConditionPosition;
  existingCondition?: RouteStepCondition;
  onConditionAdded: () => void;
}

const CONDITION_TYPES: { value: ConditionType; label: string; icon: string; description: string }[] = [
  {
    value: 'MATERIAL_READY',
    label: 'Material Ready',
    icon: '📦',
    description: 'Required materials are available and staged'
  },
  {
    value: 'ART_APPROVAL',
    label: 'Art Approval',
    icon: '🎨',
    description: 'Artwork has been approved by customer'
  },
  {
    value: 'TOOLING_PRESENT',
    label: 'Tooling Present',
    icon: '🔧',
    description: 'Required tooling/equipment is in place'
  },
  {
    value: 'QC_CHECK',
    label: 'QC Check',
    icon: '✓',
    description: 'Quality control inspection required'
  },
  {
    value: 'CUSTOM',
    label: 'Custom Condition',
    icon: '⚙️',
    description: 'Custom condition defined by user'
  }
];

const AddConditionDialog: React.FC<AddConditionDialogProps> = ({
  isOpen,
  onClose,
  routeStepId,
  position,
  existingCondition,
  onConditionAdded
}) => {
  const [conditionType, setConditionType] = useState<ConditionType>('MATERIAL_READY');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isRequired, setIsRequired] = useState(true);
  const [validationApi, setValidationApi] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load existing condition data if editing
  useEffect(() => {
    if (existingCondition) {
      setConditionType(existingCondition.conditionType);
      setName(existingCondition.name);
      setDescription(existingCondition.description || '');
      setIsRequired(existingCondition.isRequired);
      setValidationApi(existingCondition.validationApi || '');
    } else {
      // Reset form for new condition
      const defaultCondition = CONDITION_TYPES[0];
      setConditionType(defaultCondition.value);
      setName(defaultCondition.label);
      setDescription(defaultCondition.description);
      setIsRequired(true);
      setValidationApi('');
    }
    setError(null);
  }, [existingCondition, isOpen]);

  // Auto-fill name and description when condition type changes
  const handleConditionTypeChange = (type: ConditionType) => {
    setConditionType(type);
    const typeInfo = CONDITION_TYPES.find(t => t.value === type);
    if (typeInfo && !existingCondition) {
      setName(typeInfo.label);
      setDescription(typeInfo.description);
    }
  };

  const handleSave = async () => {
    // Validation
    if (!name.trim()) {
      setError('Condition name is required');
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const conditionData = {
        routeStepId,
        conditionType,
        name: name.trim(),
        description: description.trim() || undefined,
        position,
        isRequired,
        validationApi: validationApi.trim() || undefined
      };

      const url = existingCondition
        ? apiUrl(`/api/conditions/${existingCondition.id}`)
        : apiUrl('/api/conditions');

      const method = existingCondition ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(conditionData)
      });

      if (!response.ok) {
        throw new Error(`Failed to ${existingCondition ? 'update' : 'create'} condition`);
      }

      onConditionAdded();
      onClose();
    } catch (err) {
      console.error('Error saving condition:', err);
      setError(err instanceof Error ? err.message : 'Failed to save condition');
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            {existingCondition ? 'Edit Condition' : `Add ${position === 'BEFORE_STEP' ? 'Pre-Step' : 'Post-Step'} Condition`}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Condition Type Selector */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Condition Type
            </label>
            <div className="grid grid-cols-2 gap-3">
              {CONDITION_TYPES.map((type) => {
                const isSelected = conditionType === type.value;
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => handleConditionTypeChange(type.value)}
                    className={`
                      relative p-3 rounded-lg border-2 transition-all text-left
                      ${isSelected
                        ? 'border-blue-500 bg-blue-50 shadow-md'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                      }
                    `}
                  >
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xl">{type.icon}</span>
                      <span className={`font-medium text-sm ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}>
                        {type.label}
                      </span>
                    </div>
                    <p className={`text-xs ${isSelected ? 'text-blue-700' : 'text-gray-500'}`}>
                      {type.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Name Field */}
          <div className="space-y-2">
            <label htmlFor="condition-name" className="block text-sm font-medium text-gray-700">
              Condition Name <span className="text-red-500">*</span>
            </label>
            <input
              id="condition-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="e.g., Customer PO Received"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Description Field */}
          <div className="space-y-2">
            <label htmlFor="condition-description" className="block text-sm font-medium text-gray-700">
              Description (Optional)
            </label>
            <textarea
              id="condition-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Additional details about this condition..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Is Required Toggle */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex-1">
              <label htmlFor="is-required" className="font-medium text-gray-900">
                Required Condition
              </label>
              <p className="text-sm text-gray-500">
                Worker cannot proceed without validation
              </p>
            </div>
            <button
              id="is-required"
              type="button"
              onClick={() => setIsRequired(!isRequired)}
              className={`
                relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                ${isRequired ? 'bg-blue-600' : 'bg-gray-200'}
              `}
            >
              <span
                className={`
                  inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                  ${isRequired ? 'translate-x-6' : 'translate-x-1'}
                `}
              />
            </button>
          </div>

          {/* Validation API Field */}
          <div className="space-y-2">
            <label htmlFor="validation-api" className="block text-sm font-medium text-gray-700">
              Validation API Endpoint (Optional)
            </label>
            <input
              id="validation-api"
              type="text"
              value={validationApi}
              onChange={(e) => setValidationApi(e.target.value)}
              placeholder="/api/validate-material-ready"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-500">
              Optional API endpoint for automated validation checks
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || !name.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? 'Saving...' : existingCondition ? 'Update Condition' : 'Add Condition'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddConditionDialog;
