import { useState } from 'react';

/** Open/folded state of a Game Day section, remembered on this device. */
export function useFold(key: string, initial = true) {
  const [open, setOpen] = useState(() => {
    try {
      const v = localStorage.getItem(key);
      return v === null ? initial : v !== '0';
    } catch {
      return initial;
    }
  });
  const toggle = () => {
    try {
      localStorage.setItem(key, open ? '0' : '1');
    } catch {
      /* ignore */
    }
    setOpen(!open);
  };
  return [open, toggle] as const;
}
