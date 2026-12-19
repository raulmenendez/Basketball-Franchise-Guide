import { useState } from 'react';

/** Phone or tablet (finger as pointer): the photo buttons open the camera straight away. */
export function useTouch() {
  const [touch] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)').matches));
  return touch;
}
