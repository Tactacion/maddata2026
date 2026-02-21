import React from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(10, 18, 16, 0.9)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      border: '1px solid rgba(52, 211, 153, 0.2)',
      borderRadius: 10,
      padding: '8px 12px',
      fontSize: 11,
      color: '#f0fdf4',
      boxShadow: '0 8px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(52,211,153,0.06)',
    }}>
      <div style={{ color: '#6b7280', fontSize: 10, marginBottom: 3 }}>Year {label}</div>
      <div style={{
        color: '#34d399',
        fontWeight: 700,
        fontSize: 14,
        fontFamily: "'JetBrains Mono', monospace",
        textShadow: '0 0 8px rgba(52,211,153,0.3)',
      }}>
        {Number(payload[0]?.value).toLocaleString()} MWh/MW
      </div>
    </div>
  );
};

export default function YieldChart({ data, p50, p90 }) {
  if (!data || data.length === 0) return null;

  const avg = data.reduce((s, d) => s + d.yield_mwh_per_mw, 0) / data.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      style={{ height: 170, marginTop: 4 }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <defs>
            {/* Rich gradient fill */}
            <linearGradient id="yieldGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity={0.35} />
              <stop offset="30%" stopColor="#34d399" stopOpacity={0.12} />
              <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
            </linearGradient>

            {/* SVG glow filter for the line */}
            <filter id="lineGlow" height="300%" width="300%" x="-100%" y="-100%">
              <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="blur" />
              <feFlood floodColor="#34d399" floodOpacity="0.35" result="color" />
              <feComposite in="color" in2="blur" operator="in" result="glow" />
              <feMerge>
                <feMergeNode in="glow" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(26,122,58,0.06)"
            vertical={false}
          />

          <XAxis
            dataKey="year"
            tick={{ fill: '#4b5563', fontSize: 9, fontFamily: "'JetBrains Mono', monospace" }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(26,122,58,0.08)' }}
            tickFormatter={v => `Y${v}`}
          />

          <YAxis
            tick={{ fill: '#4b5563', fontSize: 9, fontFamily: "'JetBrains Mono', monospace" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={v => `${(v / 1000).toFixed(1)}k`}
          />

          <Tooltip
            content={<CustomTooltip />}
            cursor={{
              stroke: 'rgba(52, 211, 153, 0.15)',
              strokeWidth: 1,
              strokeDasharray: '4 4'
            }}
          />

          <ReferenceLine
            y={avg}
            stroke="#34d399"
            strokeDasharray="4 4"
            strokeWidth={1}
            label={{
              value: 'P50',
              position: 'right',
              fill: '#34d399',
              fontSize: 9,
              fontWeight: 600,
              fontFamily: "'JetBrains Mono', monospace",
            }}
          />
          <ReferenceLine
            y={avg * 0.88}
            stroke="#60a5fa"
            strokeDasharray="4 4"
            strokeWidth={1}
            label={{
              value: 'P90',
              position: 'right',
              fill: '#60a5fa',
              fontSize: 9,
              fontWeight: 600,
              fontFamily: "'JetBrains Mono', monospace",
            }}
          />

          <Area
            type="monotone"
            dataKey="yield_mwh_per_mw"
            stroke="#34d399"
            strokeWidth={2}
            fill="url(#yieldGrad)"
            filter="url(#lineGlow)"
            dot={false}
            isAnimationActive={true}
            animationDuration={1500}
            animationEasing="ease-out"
            activeDot={{
              r: 5,
              fill: '#34d399',
              stroke: '#121e15',
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  );
}
