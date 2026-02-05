import React from 'react';
import { formatDuration } from '../utils/kittingCalculations';

interface StartStopExecutionViewProps {
  jobNumber: string;
  customerName: string;
  currentStepNumber: number;
  totalSteps: number;
  currentStepName: string;
  currentKitNumber: number;
  totalKits: number;
  totalCompletedKits: number;
  stationKitsCompleted: number;
  currentElapsedStepTime: number;
  expectedStepDuration: number;
  isStepInProgress: boolean;
  onStartStep: () => void;
  onStopStep: () => void;
  isPaused: boolean;
  stationName?: string | null;
  performanceStatus: 'AHEAD' | 'ON_TRACK' | 'BEHIND';
}

const StartStopExecutionView: React.FC<StartStopExecutionViewProps> = ({
  jobNumber,
  customerName,
  currentStepNumber,
  totalSteps,
  currentStepName,
  currentKitNumber,
  totalKits,
  totalCompletedKits,
  stationKitsCompleted,
  currentElapsedStepTime,
  expectedStepDuration,
  isStepInProgress,
  onStartStep,
  onStopStep,
  isPaused,
  stationName,
  performanceStatus
}) => {
  const remainingTime = Math.max(0, expectedStepDuration - currentElapsedStepTime);
  const isOverdue = currentElapsedStepTime > expectedStepDuration;

  // Calculate performance color
  const getPerformanceColor = () => {
    if (performanceStatus === 'AHEAD') return 'text-green-600';
    if (performanceStatus === 'BEHIND') return 'text-red-600';
    return 'text-blue-600';
  };

  const getTimerColor = () => {
    if (isOverdue) return 'text-red-600';
    if (remainingTime <= 10) return 'text-orange-600';
    return 'text-gray-700';
  };

  return (
    <div className="flex flex-col h-screen w-full bg-gradient-to-br from-purple-50 to-gray-100 p-4">
      {/* Header Card - Job Info */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-4">
        <div className="grid grid-cols-4 gap-4">
          {/* Job & Customer */}
          <div>
            <h2 className="text-lg font-bold text-gray-800">Job {jobNumber}</h2>
            <p className="text-sm text-gray-600">{customerName}</p>
          </div>

          {/* Kit Progress */}
          <div className="text-center">
            <p className="text-xs text-gray-500 mb-1">Kit Progress</p>
            <p className="text-3xl font-bold text-gray-800">
              {currentKitNumber} / {totalKits}
            </p>
            <p className="text-xs text-gray-600">
              Total: {totalCompletedKits} | Station: {stationKitsCompleted}
            </p>
          </div>

          {/* Station */}
          {stationName && (
            <div className="text-center">
              <p className="text-xs text-gray-500 mb-1">Station</p>
              <div className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                <span className="text-2xl font-bold text-purple-800">{stationName}</span>
              </div>
            </div>
          )}

          {/* Performance */}
          <div className="text-right">
            <p className="text-xs text-gray-500 mb-1">Performance</p>
            <p className={`text-2xl font-bold ${getPerformanceColor()}`}>
              {performanceStatus === 'AHEAD' && '⚡ Ahead'}
              {performanceStatus === 'ON_TRACK' && '✓ On Track'}
              {performanceStatus === 'BEHIND' && '⚠ Behind'}
            </p>
          </div>
        </div>
      </div>

      {/* Current Step Info Card */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-4">
        <div className="text-center">
          {/* Step Number */}
          <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-600 text-white rounded-full text-2xl font-bold mb-3">
            {currentStepNumber}
          </div>

          {/* Step Name */}
          <h3 className="text-3xl font-bold text-gray-900 mb-2">{currentStepName}</h3>

          {/* Step Progress */}
          <p className="text-lg text-gray-600 mb-4">
            Step {currentStepNumber} of {totalSteps}
          </p>

          {/* Timer */}
          <div className="bg-gray-50 rounded-lg p-4 inline-block">
            <p className="text-sm text-gray-500 mb-1">
              {isOverdue ? '⚠️ Overtime' : isStepInProgress ? 'Elapsed Time' : 'Expected Duration'}
            </p>
            <p className={`text-5xl font-mono font-bold ${getTimerColor()} ${
              isOverdue ? 'animate-pulse' : ''
            }`}>
              {isStepInProgress
                ? formatDuration(currentElapsedStepTime)
                : formatDuration(expectedStepDuration)
              }
            </p>
            {isStepInProgress && !isOverdue && (
              <p className="text-sm text-gray-500 mt-2">
                Remaining: {formatDuration(remainingTime)}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Start/Stop Toggle Buttons - Takes remaining space */}
      <div className="flex-1 flex gap-4 pb-4">
        {/* START Button */}
        <button
          onClick={onStartStep}
          disabled={isPaused || isStepInProgress}
          className={`
            flex-1 rounded-3xl shadow-2xl
            text-white text-6xl font-bold
            transition-all duration-300 transform
            flex flex-col items-center justify-center gap-6
            ${isPaused
              ? 'bg-gray-400 cursor-not-allowed'
              : isStepInProgress
                ? 'bg-gray-300 cursor-not-allowed opacity-50'
                : 'bg-gradient-to-br from-green-500 to-green-700 hover:from-green-600 hover:to-green-800 hover:scale-[1.02] active:scale-[0.98]'
            }
          `}
        >
          {isPaused ? (
            <>
              <svg className="w-24 h-24 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
              </svg>
              <span className="text-4xl">PAUSED</span>
            </>
          ) : (
            <>
              <svg className="w-32 h-32" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>START</span>
            </>
          )}
        </button>

        {/* STOP Button */}
        <button
          onClick={onStopStep}
          disabled={isPaused || !isStepInProgress}
          className={`
            flex-1 rounded-3xl shadow-2xl
            text-white text-6xl font-bold
            transition-all duration-300 transform
            flex flex-col items-center justify-center gap-6
            ${isPaused
              ? 'bg-gray-400 cursor-not-allowed'
              : !isStepInProgress
                ? 'bg-gray-300 cursor-not-allowed opacity-50'
                : 'bg-gradient-to-br from-red-500 to-red-700 hover:from-red-600 hover:to-red-800 hover:scale-[1.02] active:scale-[0.98] ring-4 ring-red-400 ring-opacity-50'
            }
          `}
        >
          {isPaused ? (
            <>
              <svg className="w-24 h-24 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
              </svg>
              <span className="text-4xl">PAUSED</span>
            </>
          ) : (
            <>
              <svg className="w-32 h-32" fill="currentColor" viewBox="0 0 24 24">
                <path d="M5.75 3v18h12.5V3H5.75zM17 19H7V5h10v14z"/>
              </svg>
              <span>STOP</span>
              {isStepInProgress && (
                <span className="text-2xl animate-pulse">
                  Complete Step
                </span>
              )}
            </>
          )}
        </button>
      </div>

      {/* Visual Indicator Bar */}
      {isStepInProgress && (
        <div className="fixed bottom-0 left-0 right-0 h-2 bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 animate-pulse">
          <div
            className="h-full bg-white transition-all duration-1000"
            style={{ width: `${Math.min(100, (currentElapsedStepTime / expectedStepDuration) * 100)}%` }}
          />
        </div>
      )}
    </div>
  );
};

export default StartStopExecutionView;
