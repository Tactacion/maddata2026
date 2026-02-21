// Vite uses import.meta.env; with proxy enabled in vite.config.js /api routes are proxied automatically
export const API_BASE = import.meta.env.VITE_API_URL || '/api';
export const SSE_BASE = import.meta.env.VITE_SSE_URL || '/api/stream';

export const formatMs = (ms) => {
  if (ms < 1000) return `${ms}ms`;
  const s = (ms / 1000).toFixed(1);
  return `${s}s`;
};

export const formatCurrency = (val) => {
  if (!val) return 'N/A';
  return val;
};

export const getRiskColor = (level) => {
  const map = { low: '#34d399', medium: '#fbbf24', high: '#f87171' };
  return map[level?.toLowerCase()] || '#6b7280';
};

export const getScoreColor = (score) => {
  if (score >= 90) return '#34d399';
  if (score >= 75) return '#60a5fa';
  if (score >= 60) return '#fbbf24';
  return '#f87171';
};

export const getScoreLabel = (score) => {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Good';
  if (score >= 60) return 'Fair';
  return 'Poor';
};
