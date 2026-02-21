import React, { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { AnimatePresence, motion } from 'framer-motion';

const COMMANDS = [
  { id: 'texas', label: '50-acre solar site in the Texas Panhandle', group: 'Quick Searches', icon: 'search' },
  { id: 'wind', label: '100 MW wind farm near Pampa Texas', group: 'Quick Searches', icon: 'search' },
  { id: 'arizona', label: 'Solar development in Arizona Sonoran Desert', group: 'Quick Searches', icon: 'search' },
  { id: 'ohio', label: 'Renewable energy site in Ohio Appalachian region', group: 'Quick Searches', icon: 'search' },
  { id: 'tab-sites', label: 'Switch to Sites view', group: 'Navigation', icon: 'layout' },
  { id: 'tab-compare', label: 'Switch to Compare view', group: 'Navigation', icon: 'columns' },
  { id: 'tab-weights', label: 'Switch to Weights view', group: 'Navigation', icon: 'sliders' },
  { id: 'export', label: 'Export PDF report', group: 'Actions', icon: 'download' },
];

const ICONS = {
  search: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  layout: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/></svg>,
  columns: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/></svg>,
  sliders: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/></svg>,
  download: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
};

export default function CommandPalette({ onSearch, onTabChange, sites }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(prev => !prev);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const handleSelect = (id) => {
    setOpen(false);
    const cmd = COMMANDS.find(c => c.id === id);
    if (!cmd) return;

    if (cmd.group === 'Quick Searches') {
      onSearch(cmd.label);
    } else if (id === 'tab-sites') {
      onTabChange('map');
    } else if (id === 'tab-compare') {
      onTabChange('compare');
    } else if (id === 'tab-weights') {
      onTabChange('weights');
    }
  };

  // Group commands
  const groups = {};
  COMMANDS.forEach(cmd => {
    if (!groups[cmd.group]) groups[cmd.group] = [];
    groups[cmd.group].push(cmd);
  });

  // Add dynamic site commands
  if (sites?.length > 0) {
    groups['Sites'] = sites.map((s, i) => ({
      id: `site-${i}`,
      label: `${s.name} — Score ${s.satellite_score}`,
      group: 'Sites',
      icon: 'search',
    }));
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.6)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              zIndex: 9998,
            }}
            onClick={() => setOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: 'spring', damping: 25, stiffness: 400 }}
            style={{
              position: 'fixed',
              top: '20%',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 9999,
              width: 560,
            }}
          >
            <Command label="SolarisQ Command Palette">
              <div style={{
                background: 'rgba(8, 14, 12, 0.94)',
                backdropFilter: 'blur(24px) saturate(1.5)',
                WebkitBackdropFilter: 'blur(24px) saturate(1.5)',
                border: '1px solid rgba(52, 211, 153, 0.15)',
                borderRadius: 16,
                boxShadow: '0 24px 80px rgba(0,0,0,0.6), 0 0 60px rgba(52,211,153,0.06), inset 0 1px 0 rgba(255,255,255,0.04)',
                overflow: 'hidden',
              }}>
                {/* Top glow line */}
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: '15%',
                  right: '15%',
                  height: 1,
                  background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.4), transparent)',
                }} />

                <Command.Input
                  placeholder="Search commands, sites, or run a query..."
                  style={{
                    width: '100%',
                    padding: '16px 20px',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: '1px solid rgba(52,211,153,0.1)',
                    color: '#f0fdf4',
                    fontSize: 15,
                    fontFamily: "'Inter', -apple-system, sans-serif",
                    outline: 'none',
                    letterSpacing: '-0.01em',
                  }}
                />

                <Command.List style={{ maxHeight: 320, overflow: 'auto', padding: 8 }}>
                  <Command.Empty style={{
                    padding: 24,
                    textAlign: 'center',
                    color: '#6b7280',
                    fontSize: 13,
                  }}>
                    No results found.
                  </Command.Empty>

                  {Object.entries(groups).map(([groupName, items]) => (
                    <Command.Group key={groupName} heading={groupName}>
                      {items.map(cmd => (
                        <Command.Item
                          key={cmd.id}
                          value={cmd.label}
                          onSelect={() => handleSelect(cmd.id)}
                          style={{
                            padding: '10px 14px',
                            borderRadius: 10,
                            cursor: 'pointer',
                            fontSize: 13,
                            color: '#86efac',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                          }}
                        >
                          <span style={{ opacity: 0.5, flexShrink: 0 }}>
                            {ICONS[cmd.icon]}
                          </span>
                          <span>{cmd.label}</span>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  ))}
                </Command.List>

                {/* Footer */}
                <div style={{
                  padding: '8px 16px',
                  borderTop: '1px solid rgba(52,211,153,0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 10,
                  color: 'rgba(107,114,128,0.6)',
                }}>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <span><kbd>↑↓</kbd> navigate</span>
                    <span><kbd>↵</kbd> select</span>
                    <span><kbd>esc</kbd> close</span>
                  </div>
                  <span style={{ fontFamily: "'JetBrains Mono', monospace", color: 'rgba(52,211,153,0.5)' }}>
                    SolarisQ v4.0
                  </span>
                </div>
              </div>
            </Command>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
