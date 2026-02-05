import React, { useEffect, useState } from 'react';
import { JobType } from '../types/kitting';
import { apiUrl } from '../config/api';

interface JobTypeSelectorProps {
  selectedJobType: string;
  onChange: (jobType: string) => void;
  disabled?: boolean;
}

const JobTypeSelector: React.FC<JobTypeSelectorProps> = ({
  selectedJobType,
  onChange,
  disabled = false
}) => {
  const [jobTypes, setJobTypes] = useState<JobType[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchJobTypes();
  }, []);

  const fetchJobTypes = async () => {
    try {
      const response = await fetch(apiUrl('/api/job-types?activeOnly=true'));
      if (!response.ok) throw new Error('Failed to fetch job types');
      const data = await response.json();
      setJobTypes(data);
    } catch (error) {
      console.error('Error fetching job types:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="h-10 bg-gray-200 rounded"></div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-700">
        Job Type
      </label>

      {/* Card-based selector for visual job type selection */}
      <div className="grid grid-cols-2 gap-3">
        {jobTypes.map((jobType) => {
          const isSelected = selectedJobType === jobType.name;
          return (
            <button
              key={jobType.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(jobType.name)}
              className={`
                relative p-4 rounded-lg border-2 transition-all text-left
                ${isSelected
                  ? 'border-blue-500 bg-blue-50 shadow-md'
                  : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                }
                ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              {/* Selection indicator */}
              {isSelected && (
                <div className="absolute top-2 right-2 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                  <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              )}

              {/* Icon and name */}
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl">{jobType.icon || '📦'}</span>
                <div className="flex-1">
                  <div className={`font-semibold ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}>
                    {jobType.displayName}
                  </div>
                </div>
              </div>

              {/* Description */}
              {jobType.description && (
                <p className={`text-xs ${isSelected ? 'text-blue-700' : 'text-gray-500'}`}>
                  {jobType.description}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Dropdown fallback for many job types */}
      {jobTypes.length > 4 && (
        <select
          value={selectedJobType}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Select Job Type...</option>
          {jobTypes.map((jobType) => (
            <option key={jobType.id} value={jobType.name}>
              {jobType.icon} {jobType.displayName}
            </option>
          ))}
        </select>
      )}
    </div>
  );
};

export default JobTypeSelector;
