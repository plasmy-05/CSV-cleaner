import { NameCluster } from '../types';
import * as natural from 'natural';

const metaphone = natural.Metaphone;

// Simple Jaro-Winkler implementation to avoid natural library issues
function jaroWinkler(a: string, b: string): number {
  const jaro = (s1: string, s2: string): number => {
    if (s1 === s2) return 1.0;
    const len1 = s1.length;
    const len2 = s2.length;
    if (len1 === 0 || len2 === 0) return 0.0;

    const matchDistance = Math.floor(Math.max(len1, len2) / 2) - 1;
    const s1Matches = new Array(len1).fill(false);
    const s2Matches = new Array(len2).fill(false);
    let matches = 0;
    let transpositions = 0;

    for (let i = 0; i < len1; i++) {
      const start = Math.max(0, i - matchDistance);
      const end = Math.min(i + matchDistance + 1, len2);
      for (let j = start; j < end; j++) {
        if (s2Matches[j] || s1[i] !== s2[j]) continue;
        s1Matches[i] = true;
        s2Matches[j] = true;
        matches++;
        break;
      }
    }

    if (matches === 0) return 0.0;

    let k = 0;
    for (let i = 0; i < len1; i++) {
      if (!s1Matches[i]) continue;
      while (!s2Matches[k]) k++;
      if (s1[i] !== s2[k]) transpositions++;
      k++;
    }

    const m = matches;
    return (m / len1 + m / len2 + (m - transpositions / 2) / m) / 3;
  };

  const jaroScore = jaro(a, b);
  if (jaroScore < 0.7) return jaroScore;

  let prefix = 0;
  for (let i = 0; i < Math.min(a.length, b.length, 4); i++) {
    if (a[i] === b[i]) prefix++;
    else break;
  }

  return jaroScore + 0.1 * prefix * (1 - jaroScore);
}

export function normalizeName(value: string): string {
  let normalized = value.trim();
  normalized = normalized.replace(/\s+/g, ' ');
  normalized = normalized.replace(/\b(\w)\b/g, '$1.');
  normalized = normalized.charAt(0).toUpperCase() + normalized.slice(1).toLowerCase();
  return normalized;
}

export function getNameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[.\s]/g, '')
    .replace(/[^a-z]/g, '');
}

export function findNameClusters(
  names: string[],
  threshold: number = 0.85
): NameCluster[] {
  const clusters: NameCluster[] = [];
  const processed = new Set<number>();

  for (let i = 0; i < names.length; i++) {
    if (processed.has(i)) continue;

    const currentName = names[i].trim();
    if (!currentName) continue;

    const cluster: NameCluster = {
      canonical: currentName,
      variants: [currentName],
      rowIndices: [i],
    };

    for (let j = i + 1; j < names.length; j++) {
      if (processed.has(j)) continue;

      const otherName = names[j].trim();
      if (!otherName) continue;

      const similarity = calculateNameSimilarity(currentName, otherName);
      if (similarity >= threshold) {
        cluster.variants.push(otherName);
        cluster.rowIndices.push(j);
        processed.add(j);
      }
    }

    if (cluster.variants.length > 1) {
      cluster.canonical = selectCanonicalName(cluster.variants);
    }

    clusters.push(cluster);
    processed.add(i);
  }

  return clusters;
}

function calculateNameSimilarity(name1: string, name2: string): number {
  const n1 = normalizeForComparison(name1);
  const n2 = normalizeForComparison(name2);

  if (n1 === n2) return 1.0;

  const jwScore = jaroWinkler(n1, n2);

  const meta1 = metaphone.process(n1);
  const meta2 = metaphone.process(n2);
  const metaScore = meta1 === meta2 ? 0.9 : 0;

  const tokenScore = calculateTokenOverlap(n1, n2);

  return Math.max(jwScore, metaScore, tokenScore);
}

function normalizeForComparison(name: string): string {
  return name
    .toLowerCase()
    .replace(/[.\s]/g, '')
    .replace(/[^a-z]/g, '');
}

function calculateTokenOverlap(name1: string, name2: string): number {
  const tokens1 = new Set(name1.split(/\s+/).filter(t => t.length > 1));
  const tokens2 = new Set(name2.split(/\s+/).filter(t => t.length > 1));

  if (tokens1.size === 0 && tokens2.size === 0) return 1;
  if (tokens1.size === 0 || tokens2.size === 0) return 0;

  let overlap = 0;
  for (const token of tokens1) {
    if (tokens2.has(token)) overlap++;
  }

  return overlap / Math.max(tokens1.size, tokens2.size);
}

function selectCanonicalName(variants: string[]): string {
  const scored = variants.map(v => ({
    name: v,
    score: v.trim().length + (v.split(' ').length * 2),
  }));

  scored.sort((a, b) => b.score - a.score);
  return scored[0].name;
}

export function applyNameClusterResolution(
  rows: Record<string, string>[],
  columnName: string,
  clusters: NameCluster[],
  resolutions: Map<string, string>
): { rows: Record<string, string>[]; changes: Array<{ rowIndex: number; original: string; resolved: string }> } {
  const changes: Array<{ rowIndex: number; original: string; resolved: string }> = [];
  const newRows = rows.map(row => ({ ...row }));

  for (const cluster of clusters) {
    const canonical = resolutions.get(cluster.canonical) || cluster.canonical;

    for (const rowIndex of cluster.rowIndices) {
      const original = newRows[rowIndex][columnName];
      if (original && original !== canonical) {
        newRows[rowIndex][columnName] = canonical;
        changes.push({ rowIndex, original, resolved: canonical });
      }
    }
  }

  return { rows: newRows, changes };
}