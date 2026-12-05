import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ compact = false }) {
  const { theme, setTheme } = useTheme();

  const optionStyle = (active) => ({
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    padding: compact ? '0.38rem 0.65rem' : '0.45rem 0.75rem',
    fontSize: '0.68rem',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    fontWeight: active ? 600 : 500,
    backgroundColor: active ? 'var(--aura-btn-bg)' : 'var(--aura-bg)',
    color: active ? 'var(--aura-btn-text)' : 'var(--aura-text-muted)',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  });

  return (
    <div
      role="group"
      aria-label="Color Theme"
      onClick={(e) => e.stopPropagation()}
      style={{
        display: 'inline-flex',
        border: '1px solid var(--aura-border-dark)',
        backgroundColor: 'var(--aura-bg)',
        width: compact ? 'auto' : '100%',
      }}
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-pressed={theme === 'light'}
        style={optionStyle(theme === 'light')}
      >
        <Sun size={12} />
        <span>LIGHT</span>
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-pressed={theme === 'dark'}
        style={optionStyle(theme === 'dark')}
      >
        <Moon size={12} />
        <span>DARK</span>
      </button>
    </div>
  );
}
