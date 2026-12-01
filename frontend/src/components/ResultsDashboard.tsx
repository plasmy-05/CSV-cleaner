'use client';

import { useState, useMemo } from 'react';
import { Download, FileText, X, AlertTriangle, CheckCircle } from 'lucide-react';
import { CleanResult, CleaningOptions, RuleType } from '../types';
import { parseCSV } from '../utils/csv';
import { useCleaning, useChangeLogFilter } from '../hooks/useCleaning';
import { CleaningOptions as CleaningOptionsComponent } from './CleaningOptions';

interface ResultsDashboardProps {
  result: CleanResult;
  options: CleaningOptions;
  onOptionsChange: (options: Partial<CleaningOptions>) => void;
  onReprocess: () => void;
}

const RULE_LABELS: Record<RuleType, string> = {
  blank_row_removed: 'Blank Row Removed',
  whitespace_trimmed: 'Whitespace Trimmed',
  internal_spaces_collapsed: 'Internal Spaces Collapsed',
  date_normalized: 'Date Normalized',
  ambiguous_date_resolved: 'Ambiguous Date Resolved',
  invalid_date_flagged: 'Invalid Date Flagged',
  phone_normalized: 'Phone Normalized',
  phone_flagged_malformed: 'Malformed Phone',
  name_standardized: 'Name Standardized',
  name_cluster_merged: 'Name Cluster Merged',
  duplicate_removed_exact: 'Exact Duplicate Removed',
  duplicate_removed_normalized: 'Normalized Duplicate Removed',
  case_normalized: 'Case Normalized',
};

const RULE_COLORS: Record<RuleType, string> = {
  blank_row_removed: 'bg-red-100 text-red-800',
  whitespace_trimmed: 'bg-blue-100 text-blue-800',
  internal_spaces_collapsed: 'bg-blue-100 text-blue-800',
  date_normalized: 'bg-green-100 text-green-800',
  ambiguous_date_resolved: 'bg-yellow-100 text-yellow-800',
  invalid_date_flagged: 'bg-red-100 text-red-800',
  phone_normalized: 'bg-indigo-100 text-indigo-800',
  phone_flagged_malformed: 'bg-red-100 text-red-800',
  name_standardized: 'bg-purple-100 text-purple-800',
  name_cluster_merged: 'bg-pink-100 text-pink-800',
  duplicate_removed_exact: 'bg-red-100 text-red-800',
  duplicate_removed_normalized: 'bg-red-100 text-red-800',
  case_normalized: 'bg-purple-100 text-purple-800',
};

export function ResultsDashboard({ result, options, onOptionsChange, onReprocess }: ResultsDashboardProps) {
  const [activeView, setActiveView] = useState<'diff' | 'changelog' | 'summary'>('diff');
  const [cleanedData, setCleanedData] = useState<{ headers: string[]; rows: any[] } | null>(null);
  const [selectedRow, setSelectedRow] = useState<number | null>(null);

  const { exportCleaned, exportChangeReportCsv, exportChangeReportJson, isLoading: exportLoading } = useCleaning();
  const { filter, setFilter, filteredLog, availableRuleTypes, availableColumns } = useChangeLogFilter(result.changeLog);

  useMemo(() => {
    parseCSV(result.cleanedCSV).then(setCleanedData);
  }, [result.cleanedCSV]);

  const handleExportCleaned = async () => {
    if (!result.jobId) return;
    await exportCleaned(result.jobId);
  };

  const handleExportChangeReportCsv = async () => {
    if (!result.jobId) return;
    await exportChangeReportCsv(result.jobId);
  };

  const handleExportChangeReportJson = async () => {
    if (!result.jobId) return;
    await exportChangeReportJson(result.jobId);
  };

  const summaryStats = [
    { label: 'Input Rows', value: result.summary.totalInputRows, color: 'bg-blue-500' },
    { label: 'Cleaned Rows', value: result.cleanedRowCount, color: 'bg-green-500' },
    { label: 'Blank Rows Removed', value: result.summary.blankRowsRemoved, color: 'bg-red-500' },
    { label: 'Duplicates Removed', value: result.summary.duplicatesRemoved, color: 'bg-orange-500' },
    { label: 'Total Changes', value: result.summary.totalCellChanges, color: 'bg-purple-500' },
  ];

  const categoryStats = Object.entries(result.summary.changesByCategory)
    .filter(([, count]) => count > 0)
    .map(([rule, count]) => ({ rule: rule as RuleType, count }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Cleaning Results</h2>
          <p className="text-gray-600 mt-1">
            {result.summary.totalInputRows} rows processed → {result.cleanedRowCount} clean rows ({result.summary.totalCellChanges} changes)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CleaningOptionsComponent options={options} onChange={onOptionsChange} />
          <button
            onClick={onReprocess}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 flex items-center gap-2"
            disabled={exportLoading}
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Reprocess
          </button>
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1" role="group">
            {(['diff', 'changelog', 'summary'] as const).map(view => (
              <button
                key={view}
                onClick={() => setActiveView(view)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  activeView === view
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {view.charAt(0).toUpperCase() + view.slice(1)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleExportCleaned} disabled={exportLoading} className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 flex items-center gap-2">
              <Download className="h-4 w-4" /> Cleaned CSV
            </button>
            <button onClick={handleExportChangeReportCsv} disabled={exportLoading} className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 flex items-center gap-2">
              <FileText className="h-4 w-4" /> Report (CSV)
            </button>
            <button onClick={handleExportChangeReportJson} disabled={exportLoading} className="px-4 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 flex items-center gap-2">
              <FileText className="h-4 w-4" /> Report (JSON)
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {summaryStats.map((stat, i) => (
          <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl ${stat.color} flex items-center justify-center`}>
                <CheckCircle className="h-6 w-6 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {activeView === 'summary' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Changes by Category</h3>
          </div>
          <div className="divide-y divide-gray-200">
            {categoryStats.map(({ rule, count }) => (
              <div key={rule} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${RULE_COLORS[rule]}`}>
                    {RULE_LABELS[rule]}
                  </span>
                </div>
                <span className="text-xl font-bold text-gray-900">{count}</span>
              </div>
            ))}
            {categoryStats.length === 0 && (
              <div className="px-6 py-12 text-center text-gray-500">
                No changes detected
              </div>
            )}
          </div>

          <div className="p-6 border-t border-gray-200">
            <h4 className="font-medium text-gray-900 mb-3">Configuration Used</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div><span className="text-gray-500">Date Format:</span> <span className="font-medium ml-2">{options.dateFormat}</span></div>
              <div><span className="text-gray-500">Phone Format:</span> <span className="font-medium ml-2">{options.phoneFormat}</span></div>
              <div><span className="text-gray-500">Locale:</span> <span className="font-medium ml-2">{options.locale}</span></div>
              <div><span className="text-gray-500">Fuzzy Threshold:</span> <span className="font-medium ml-2">{Math.round(options.fuzzyNameThreshold * 100)}%</span></div>
            </div>
          </div>
        </div>
      )}

      {activeView === 'diff' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h3 className="text-lg font-semibold text-gray-900">Before / After Comparison</h3>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-green-200"></span> Added/Changed
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-red-200"></span> Removed
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-yellow-200"></span> Modified
              </span>
            </div>
          </div>

          <div className="table-container max-h-[600px]">
            <table className="w-full text-sm sticky-header">
              <thead>
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-700 border-b border-gray-200 w-12">Row</th>
                  {cleanedData?.headers.map((header, i) => (
                    <th key={i} className="px-3 py-2 text-left font-medium text-gray-700 border-b border-gray-200 min-w-[150px] max-w-[300px]">
                      {header}
                    </th>
                  ))}
                  <th className="px-3 py-2 text-left font-medium text-gray-700 border-b border-gray-200 w-32">Status</th>
                </tr>
              </thead>
              <tbody>
                {cleanedData?.rows.map((row, rowIndex) => {
                  const changes = result.changeLog.filter(c => c.rowNumber === rowIndex + 1);
                  const hasChanges = changes.length > 0;
                  const hasAmbiguous = changes.some(c => c.ruleTriggered === 'ambiguous_date_resolved');

                  return (
                    <tr
                      key={rowIndex}
                      className={`${selectedRow === rowIndex ? 'bg-primary-50' : rowIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-gray-50 transition-colors cursor-pointer`}
                      onClick={() => setSelectedRow(selectedRow === rowIndex ? null : rowIndex)}
                    >
                      <td className="px-3 py-2 font-mono text-gray-600 border-b border-gray-100">{rowIndex + 1}</td>
                      {cleanedData.headers.map((header, colIndex) => {
                        const cellChanges = changes.filter(c => c.columnName === header);
                        const isChanged = cellChanges.length > 0;
                        const cellChange = cellChanges[0];

                        return (
                          <td
                            key={colIndex}
                            className={`px-3 py-2 border-b border-gray-100 max-w-[300px] ${isChanged ? 'diff-changed' : ''}`}
                          >
                            <div className="flex items-center gap-2">
                              {isChanged && (
                                <span className="flex-shrink-0">
                                  {cellChange?.ruleTriggered === 'ambiguous_date_resolved' ? (
                                    <span title="Ambiguous date resolved"><AlertTriangle className="h-4 w-4 text-yellow-600" /></span>
                                  ) : (
                                    <span className="w-2 h-2 rounded-full bg-yellow-400" title="Modified" />
                                  )}
                                </span>
                              )}
                              <span className="truncate block">{row[header] || '<empty>'}</span>
                            </div>
                          </td>
                        );
                      })}
                      <td className="px-3 py-2 border-b border-gray-100">
                        {hasAmbiguous && (
                          <span className="ambiguous-badge">Ambiguous Date</span>
                        )}
                        {hasChanges && !hasAmbiguous && (
                          <span className="text-xs text-green-600 font-medium">Modified</span>
                        )}
                        {!hasChanges && (
                          <span className="text-xs text-gray-400">Unchanged</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {selectedRow !== null && (
            <div className="p-4 border-t border-gray-200 bg-gray-50 animate-fade-in">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium text-gray-900">Row {selectedRow + 1} Details</h4>
                <button onClick={() => setSelectedRow(null)} className="text-gray-400 hover:text-gray-600">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-64 overflow-y-auto">
                {cleanedData?.headers.map(header => {
                  const cellChanges = result.changeLog.filter(c => c.rowNumber === selectedRow + 1 && c.columnName === header);
                  if (cellChanges.length === 0) return null;
                  const change = cellChanges[0];
                  return (
                    <div key={header} className="bg-white p-3 rounded-lg border border-gray-200">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">{header}</p>
                      <div className="space-y-2">
                        <div>
                          <p className="text-xs text-gray-500">Original</p>
                          <p className="font-mono text-sm text-gray-900 bg-red-50 p-2 rounded">{change.originalValue || '<empty>'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Cleaned</p>
                          <p className="font-mono text-sm text-gray-900 bg-green-50 p-2 rounded">{change.cleanedValue || '<empty>'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Rule</p>
                          <span className={`rule-badge rule-${change.ruleTriggered}`}>{RULE_LABELS[change.ruleTriggered]}</span>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Reason</p>
                          <p className="text-sm text-gray-700">{change.reason}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {activeView === 'changelog' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h3 className="text-lg font-semibold text-gray-900">Change Log ({filteredLog.length} entries)</h3>
            <div className="flex flex-wrap gap-2">
              <select
                value={filter.ruleTypes.join(',')}
                onChange={(e) => setFilter({ ...filter, ruleTypes: e.target.value ? [e.target.value] : [] })}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
              >
                <option value="">All Rule Types</option>
                {availableRuleTypes.map(rule => (
                  <option key={rule} value={rule}>{RULE_LABELS[rule]}</option>
                ))}
              </select>
              <select
                value={filter.columns.join(',')}
                onChange={(e) => setFilter({ ...filter, columns: e.target.value ? [e.target.value] : [] })}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
              >
                <option value="">All Columns</option>
                {availableColumns.map(col => (
                  <option key={col} value={col}>{col}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Search changes..."
                value={filter.search}
                onChange={(e) => setFilter({ ...filter, search: e.target.value })}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm w-64"
              />
              {(filter.ruleTypes.length > 0 || filter.columns.length > 0 || filter.search) && (
                <button
                  onClick={() => setFilter({ ruleTypes: [], columns: [], search: '' })}
                  className="px-3 py-1.5 text-gray-500 hover:text-gray-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="table-container max-h-[600px]">
            <table className="w-full text-sm sticky-header">
              <thead>
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-700 border-b border-gray-200 w-12">Row</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700 border-b border-gray-200">Column</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700 border-b border-gray-200">Rule</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700 border-b border-gray-200">Original</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700 border-b border-gray-200">Cleaned</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700 border-b border-gray-200">Reason</th>
                </tr>
              </thead>
              <tbody>
                {filteredLog.map((entry, index) => (
                  <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-3 py-2 font-mono text-gray-600 border-b border-gray-100">{entry.rowNumber}</td>
                    <td className="px-3 py-2 text-gray-900 border-b border-gray-100 font-medium">{entry.columnName}</td>
                    <td className="px-3 py-2 border-b border-gray-100">
                      <span className={`rule-badge rule-${entry.ruleTriggered}`}>{RULE_LABELS[entry.ruleTriggered]}</span>
                    </td>
                    <td className="px-3 py-2 border-b border-gray-100">
                      <code className="text-red-600 bg-red-50 px-1.5 py-0.5 rounded text-xs">{entry.originalValue || '<empty>'}</code>
                    </td>
                    <td className="px-3 py-2 border-b border-gray-100">
                      <code className="text-green-600 bg-green-50 px-1.5 py-0.5 rounded text-xs">{entry.cleanedValue || '<empty>'}</code>
                    </td>
                    <td className="px-3 py-2 text-gray-600 border-b border-gray-100 max-w-md truncate">{entry.reason}</td>
                  </tr>
                ))}
                {filteredLog.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-12 text-center text-gray-500">
                      No changes match the current filters
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}