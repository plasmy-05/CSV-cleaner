'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import { CleaningOptions as CleaningOptionsType } from '../types';

interface CleaningOptionsProps {
  options: CleaningOptionsType;
  onChange: (options: Partial<CleaningOptionsType>) => void;
}

export function CleaningOptions({ options, onChange }: CleaningOptionsProps) {
  const [expanded, setExpanded] = useState(true);

  const updateOption = <K extends keyof CleaningOptionsType>(key: K, value: CleaningOptionsType[K]) => {
    onChange({ [key]: value });
  };

  const toggleExpanded = () => setExpanded(!expanded);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <button
        onClick={toggleExpanded}
        className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3">
          <SlidersHorizontal className="h-5 w-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-gray-900">Cleaning Options</h3>
        </div>
        {expanded ? (
          <ChevronUp className="h-5 w-5 text-gray-400" />
        ) : (
          <ChevronDown className="h-5 w-5 text-gray-400" />
        )}
      </button>

      {expanded && (
        <div className="px-6 pb-6 border-t border-gray-200 pt-4 space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Locale</label>
              <select
                value={options.locale}
                onChange={(e) => updateOption('locale', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="en-IN">English (India) - DD/MM/YYYY</option>
                <option value="en-US">English (US) - MM/DD/YYYY</option>
                <option value="en-GB">English (UK) - DD/MM/YYYY</option>
                <option value="de-DE">German - DD.MM.YYYY</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Date Output Format</label>
              <select
                value={options.dateFormat}
                onChange={(e) => updateOption('dateFormat', e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Phone Format</label>
              <select
                value={options.phoneFormat}
                onChange={(e) => updateOption('phoneFormat', e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="+91 XXXXX XXXXX">+91 XXXXX XXXXX</option>
                <option value="+91XXXXXXXXXX">+91XXXXXXXXXX</option>
                <option value="Indian Standard">Indian Standard (+91-XXXXX-XXXXX)</option>
              </select>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-6 space-y-4">
            <h4 className="font-medium text-gray-900">Row & Whitespace Hygiene</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.removeBlankRows}
                  onChange={(e) => updateOption('removeBlankRows', e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">Remove completely blank rows</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.trimWhitespace}
                  onChange={(e) => updateOption('trimWhitespace', e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">Trim leading/trailing whitespace</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.collapseInternalSpaces}
                  onChange={(e) => updateOption('collapseInternalSpaces', e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">Collapse internal multi-spaces</span>
              </label>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-6 space-y-4">
            <h4 className="font-medium text-gray-900">Normalization Rules</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.normalizeDates}
                  onChange={(e) => updateOption('normalizeDates', e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">Normalize dates</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.normalizePhones}
                  onChange={(e) => updateOption('normalizePhones', e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">Normalize phone numbers</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.normalizeNames}
                  onChange={(e) => updateOption('normalizeNames', e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">Standardize names</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.removeDuplicates}
                  onChange={(e) => updateOption('removeDuplicates', e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">Remove duplicates</span>
              </label>
            </div>

            {options.normalizeNames && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fuzzy Name Matching Threshold: {Math.round(options.fuzzyNameThreshold * 100)}%
                </label>
                <input
                  type="range"
                  min="0.7"
                  max="0.95"
                  step="0.05"
                  value={options.fuzzyNameThreshold}
                  onChange={(e) => updateOption('fuzzyNameThreshold', parseFloat(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Higher = stricter matching. Lower = more aggressive clustering.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}