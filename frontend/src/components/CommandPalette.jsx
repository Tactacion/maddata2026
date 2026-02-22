import React, { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { AnimatePresence, motion } from 'framer-motion';

const GREEN = '#34d399';
const G = (o) => `rgba(52,211,153,${o})`;

const COMMANDS = [
  { id: 'texas',      label: '50-acre solar site in the Texas Panhandle',     group: 'Quick Searches', icon: 'search'   },
  { id: 'wind',       label: '100 MW wind farm near Pampa Texas',              group: 'Quick Searches', icon: 'search'   },
  { id: 'arizona',    label: 'Solar development in Arizona Sonoran Desert',    group: 'Quick Searches', icon: 'search'   },
  { id: 'ohio',       label: 'Renewable energy site in Ohio Appalachian region',group: 'Quick Searches', icon: 'search'  },
  { id: 'tab-sites',  label: 'Switch to Sites view',                           group: 'Navigation',     icon: 'layout'  },
  { id: 'tab-compare',label: 'Switch to Compare view',                         group: 'Navigation',     icon: 'columns' },
  { id: 'tab-weights',label: 'Switch to Weights view',                         group: 'Navigation',     icon: 'sliders' },
];

const ICONS = {
  search:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  layout:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/></svg>,
  columns: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/></svg>,
  sliders: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/></svg>,
  site:    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="10" r="3"/><path d="M12 2a8 8 0 0 0-8 8c0 5.4 8 14 8 14s8-8.6 8-14a8 8 0 0 0-8-8z"/></svg>,
};

export default function CommandPalette({ onSearch, onTabChange, sites }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(p => !p);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const handleSelect = (id) => {
    setOpen(false);
    const cmd = COMMANDS.find(c => c.id === id);
    if (cmd?.group === 'Quick Searches') { onSearch(cmd.label); return; }
    if (id === 'tab-sites')   { onTabChange('sites');   return; }
    if (id === 'tab-compare') { onTabChange('compare'); return; }
    if (id === 'tab-weights') { onTabChange('weights'); return; }
    // site jump
    if (id.startsWith('site-')) {
      const idx = parseInt(id.replace('site-', ''), 10);
      if (sites?.[idx]) onTabChange('sites');
    }
  };

  const groups = {};
  COMMANDS.forEach(cmd => {
    if (!groups[cmd.group]) groups[cmd.group] = [];
    groups[cmd.group].push(cmd);
  });
  if (sites?.length > 0) {
    groups['Sites'] = sites.slice(0, 5).map((s, i) => ({
      id: `site-${i}`, label: `${s.name} — Score ${s.satellite_score}`,
      group: 'Sites', icon: 'site',
    }));
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            style={{
              position: 'fixed', inset: 0,
              background: 'rgba(0,0,0,0.65)',
              backdropFilter: 'blur(8px)',
              zIndex: 9998,
            }}
            onClick={() => setOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -12 }}
            transition={{ type: 'spring', damping: 28, stiffness: 420 }}
            style={{
              position: 'fixed', top: '20%', left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 9999, width: 560,
            }}
          >
            <Command label="arcline Command Palette">
              <div style={{
                background: '#0D0D12',
                border: `1px solid ${G(0.18)}`,
                borderRadius: 12,
                boxShadow: `0 24px 80px rgba(0,0,0,0.7), 0 0 40px ${G(0.05)}`,
                overflow: 'hidden',
              }}>
                {/* Top glow */}
                <div style={{
                  position: 'absolute', top: 0, left: '15%', right: '15%', height: 1,
                  background: `linear-gradient(90deg, transparent, ${G(0.45)}, transparent)`,
                  pointerEvents: 'none',
                }} />

                <Command.Input
                  placeholder="Search commands or sites…"
                  style={{
                    width: '100%', padding: '15px 18px',
                    background: 'transparent', border: 'none',
                    borderBottom: `1px solid ${G(0.10)}`,
                    color: '#F0F0F0',
                    fontSize: 14, fontFamily: 'var(--font-mono)',
                    outline: 'none', letterSpacing: '0.01em',
                  }}
                />

                <Command.List style={{ maxHeight: 320, overflow: 'auto', padding: 6 }}>
                  <Command.Empty style={{
                    padding: 24, textAlign: 'center',
                    color: 'rgba(255,255,255,0.28)', fontSize: 13,
                    fontFamily: 'var(--font-mono)',
                  }}>
                    No results.
                  </Command.Empty>

                  {Object.entries(groups).map(([groupName, items]) => (
                    <Command.Group key={groupName} heading={groupName}>
                      {items.map(cmd => (
                        <Command.Item
                          key={cmd.id}
                          value={cmd.label}
                          onSelect={() => handleSelect(cmd.id)}
                          style={{
                            padding: '9px 12px',
                            borderRadius: 7,
                            cursor: 'pointer',
                            fontSize: 13,
                            color: 'rgba(255,255,255,0.72)',
                            fontFamily: 'var(--font-sans)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                          }}
                        >
                          <span style={{ opacity: 0.5, flexShrink: 0, color: GREEN }}>
                            {ICONS[cmd.icon]}
                          </span>
                          {cmd.label}
                        </Command.Item>
                      ))}
                    </Command.Group>
                  ))}
                </Command.List>

                <div style={{
                  padding: '8px 16px',
                  borderTop: `1px solid ${G(0.08)}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  fontSize: 10, color: 'rgba(255,255,255,0.22)',
                  fontFamily: 'var(--font-mono)',
                }}>
                  <div style={{ display: 'flex', gap: 14 }}>
                    <span><kbd>↑↓</kbd> navigate</span>
                    <span><kbd>↵</kbd> select</span>
                    <span><kbd>esc</kbd> close</span>
                  </div>
                  <span style={{ color: G(0.45) }}>arcline v5.0</span>
                </div>
              </div>
            </Command>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
