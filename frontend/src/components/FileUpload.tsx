'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { FileText, Upload, CheckCircle, AlertCircle } from 'lucide-react';
import { CleaningOptions } from '../types';
import { CleaningOptions as CleaningOptionsComponent } from './CleaningOptions';
import { useCleaning } from '../hooks/useCleaning';
import toast from 'react-hot-toast';

interface FileUploadProps {
  options: CleaningOptions;
  onOptionsChange: (options: Partial<CleaningOptions>) => void;
  onCleaned: (result: any) => void;
}

export function FileUpload({ options, onOptionsChange, onCleaned }: FileUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<{ headers: string[]; rows: string[][] } | null>(null);
  const { cleanFile, isLoading } = useCleaning();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file.name.endsWith('.csv')) {
      toast.error('Please select a CSV file');
      return;
    }
    setSelectedFile(file);
    previewFile(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    maxFiles: 1,
  });

  const previewFile = async (file: File) => {
    try {
      const text = await file.text();
      const lines = text.split('\n').filter(l => l.trim());
      if (lines.length === 0) return;

      const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
      const rows = lines.slice(1, 6).map(line => {
        const result = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
          } else {
            current += char;
          }
        }
        result.push(current.trim());
        return result;
      });
      setPreview({ headers, rows });
    } catch (err) {
      console.error('Preview error:', err);
    }
  };

  const handleClean = async () => {
    if (!selectedFile) {
      toast.error('Please select a CSV file first');
      return;
    }
    const result = await cleanFile(selectedFile, options);
    if (result) {
      onCleaned(result);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setPreview(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Upload Your Messy CSV</h2>
          <p className="text-gray-600">Drag and drop or click to select a CSV file with messy data</p>
        </div>

        <div
          {...getRootProps()}
          className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
            isDragActive
              ? 'border-primary-500 bg-primary-50'
              : 'border-gray-300 hover:border-primary-400'
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <p className="text-lg font-medium text-gray-900 mb-1">
            {isDragActive ? 'Drop the CSV file here' : 'Drag & drop your CSV file here'}
          </p>
          <p className="text-gray-500 mb-4">or click to browse</p>
          <p className="text-sm text-gray-400">Supports UTF-8, CRLF/LF, quoted fields, commas in values</p>
        </div>

        {selectedFile && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-3">
              <CheckCircle className="h-6 w-6 text-green-600" />
              <div>
                <p className="font-medium text-green-800">{selectedFile.name}</p>
                <p className="text-sm text-green-600">{(selectedFile.size / 1024).toFixed(1)} KB</p>
              </div>
            </div>
            <button
              onClick={handleRemoveFile}
              className="text-gray-400 hover:text-gray-600 p-1"
              aria-label="Remove file"
            >
              <AlertCircle className="h-5 w-5" />
            </button>
          </div>
        )}

        {preview && (
          <div className="mt-4">
            <h3 className="font-medium text-gray-900 mb-2">Preview (first 5 rows)</h3>
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {preview.headers.map((h, i) => (
                      <th key={i} className="px-3 py-2 text-left font-medium text-gray-700 border-b border-gray-200">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((row, i) => (
                    <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      {row.map((cell, j) => (
                        <td key={j} className="px-3 py-2 text-gray-600 border-b border-gray-100 max-w-xs truncate">
                          {cell || '<empty>'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <CleaningOptionsComponent options={options} onChange={onOptionsChange} />

      <div className="flex justify-center">
        <button
          onClick={handleClean}
          disabled={!selectedFile || isLoading}
          className={`w-full max-w-md px-8 py-3 rounded-lg font-medium text-lg transition-colors flex items-center justify-center gap-2 ${
            selectedFile && !isLoading
              ? 'bg-primary-600 text-white hover:bg-primary-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          {isLoading ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Cleaning...
            </>
          ) : (
            <>
              <FileText className="h-5 w-5" />
              Clean CSV
            </>
          )}
        </button>
      </div>

      <div className="text-center text-sm text-gray-500">
        <p>Sample messy CSV available in <code className="bg-gray-100 px-1 rounded">backend/sample-messy.csv</code></p>
      </div>
    </div>
  );
}