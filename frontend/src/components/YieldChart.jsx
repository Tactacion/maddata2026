import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: '#141f17',
        border: '1px solid rgba(26,122,58,0.3)',
        borderRadius: 6,
        padding: '6px 10px',
        fontSize: 11,
        color: '#f0fdf4',
      }}>
        <div style={{ color: '#6b7280', marginBottom: 2 }}>Year {label}</div>
        <div style={{ color: '#34d399', fontWeight: 600 }}>
          {Number(payload[0]?.value).toLocaleString()} MWh/MW
        </div>
      </div>
    );
  }
  return null;
};

export default function YieldChart({ data, p50, p90 }) {
  if (!data || data.length === 0) return null;

  const avg = data.reduce((s, d) => s + d.yield_mwh_per_mw, 0) / data.length;

  return (
    <div style={{ height: 160, marginTop: 4 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="yieldGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#34d399" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,122,58,0.1)" />
          <XAxis
            dataKey="year"
            tick={{ fill: '#4b5563', fontSize: 9 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={v => `Y${v}`}
          />
          <YAxis
            tick={{ fill: '#4b5563', fontSize: 9 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={v => `${Math.round(v / 100) / 10}k`}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine
            y={avg}
            stroke="#34d399"
            strokeDasharray="4 4"
            label={{ value: 'P50', position: 'right', fill: '#34d399', fontSize: 9 }}
          />
          <ReferenceLine
            y={avg * 0.88}
            stroke="#60a5fa"
            strokeDasharray="4 4"
            label={{ value: 'P90', position: 'right', fill: '#60a5fa', fontSize: 9 }}
          />
          <Area
            type="monotone"
            dataKey="yield_mwh_per_mw"
            stroke="#34d399"
            strokeWidth={1.5}
            fill="url(#yieldGrad)"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
