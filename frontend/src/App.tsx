import { useState } from 'react';
import { FileUpload } from './components/FileUpload';
import { ResultsDashboard } from './components/ResultsDashboard';
import { CleanResult, CleaningOptions } from './types';
import toast from 'react-hot-toast';

function App() {
  const [result, setResult] = useState<CleanResult | null>(null);
  const [options, setOptions] = useState<CleaningOptions>({
    locale: 'en-IN',
    dateFormat: 'YYYY-MM-DD',
    phoneFormat: '+91 XXXXX XXXXX',
    removeBlankRows: true,
    trimWhitespace: true,
    collapseInternalSpaces: true,
    normalizeDates: true,
    normalizePhones: true,
    normalizeNames: true,
    removeDuplicates: true,
    fuzzyNameThreshold: 0.85,
  });
  const [activeTab, setActiveTab] = useState<'upload' | 'results'>('upload');

  const handleFileCleaned = (cleanResult: CleanResult) => {
    setResult(cleanResult);
    setActiveTab('results');
  };

  const handleOptionsChange = (newOptions: Partial<CleaningOptions>) => {
    setOptions((prev: CleaningOptions) => ({ ...prev, ...newOptions }));
  };

  const handleReprocess = async () => {
    if (!result) return;
    toast.loading('Reprocessing with new options...', { id: 'reprocess' });
    try {
      const response = await fetch('/api/clean/json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          csvContent: result.cleanedCSV,
          options,
        }),
      });
      if (!response.ok) throw new Error('Failed to reprocess');
      const newResult = await response.json();
      setResult(newResult);
      toast.success('Reprocessed successfully', { id: 'reprocess' });
    } catch (err) {
      toast.error('Failed to reprocess', { id: 'reprocess' });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <h1 className="text-xl font-bold text-gray-900">Messy CSV Cleaner</h1>
            </div>
            <nav className="flex gap-4" role="tablist">
              <button
                role="tab"
                aria-selected={activeTab === 'upload'}
                onClick={() => setActiveTab('upload')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'upload'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Upload & Clean
              </button>
              {result && (
                <button
                  role="tab"
                  aria-selected={activeTab === 'results'}
                  onClick={() => setActiveTab('results')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === 'results'
                      ? 'bg-primary-600 text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  Results
                </button>
              )}
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'upload' && (
          <FileUpload
            options={options}
            onOptionsChange={handleOptionsChange}
            onCleaned={handleFileCleaned}
          />
        )}

        {activeTab === 'results' && result && (
          <ResultsDashboard
            result={result}
            options={options}
            onOptionsChange={handleOptionsChange}
            onReprocess={handleReprocess}
          />
        )}

        {!result && activeTab === 'results' && (
          <div className="text-center py-12">
            <p className="text-gray-500">No results to display. Please upload a CSV file first.</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;