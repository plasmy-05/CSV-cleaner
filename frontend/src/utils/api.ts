import { CleanResult, CleaningOptions, Job } from '../types';

const API_BASE = '/api';

export async function cleanCSV(
  file: File,
  options: Partial<CleaningOptions>
): Promise<CleanResult> {
  const formData = new FormData();
  formData.append('file', file);

  Object.entries(options).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
    }
  });

  const response = await fetch(`${API_BASE}/clean`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to clean CSV' }));
    throw new Error(error.error || 'Failed to clean CSV');
  }

  return response.json();
}

export async function cleanCSVJson(
  csvContent: string,
  options: Partial<CleaningOptions>
): Promise<CleanResult> {
  const response = await fetch(`${API_BASE}/clean/json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ csvContent, options }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to clean CSV' }));
    throw new Error(error.error || 'Failed to clean CSV');
  }

  return response.json();
}

export async function exportJob(
  jobId: string,
  format: 'cleaned-csv' | 'change-report-csv' | 'change-report-json'
): Promise<Blob> {
  const response = await fetch(`${API_BASE}/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jobId, format }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to export' }));
    throw new Error(error.error || 'Failed to export');
  }

  return response.blob();
}

export async function fetchJobs(): Promise<Job[]> {
  const response = await fetch(`${API_BASE}/jobs`);
  if (!response.ok) throw new Error('Failed to fetch jobs');
  return response.json();
}

export async function fetchJob(jobId: string): Promise<any> {
  const response = await fetch(`${API_BASE}/jobs/${jobId}`);
  if (!response.ok) throw new Error('Failed to fetch job');
  return response.json();
}

export async function applyResolutions(
  jobId: string,
  resolutions: Array<{
    type: string;
    originalValue: string;
    resolvedValue: string;
    rowIndex: number;
    columnName: string;
  }>
): Promise<CleanResult> {
  const response = await fetch(`${API_BASE}/jobs/${jobId}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resolutions }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Failed to apply resolutions' }));
    throw new Error(error.error || 'Failed to apply resolutions');
  }

  return response.json();
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}