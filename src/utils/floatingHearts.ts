export type FloatingHeartVariant = 'like' | 'favorite' | 'bulk-favorite';

export interface FloatingHeartsEventDetail {
  variant: FloatingHeartVariant;
  origin?: { x: number; y: number };
  count?: number;
  colors?: string[];
}

const FLOATING_HEARTS_EVENT_NAME = 'memory-vault:floating-hearts';

export function triggerFloatingHearts(detail: FloatingHeartsEventDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<FloatingHeartsEventDetail>(FLOATING_HEARTS_EVENT_NAME, { detail })
  );
}

export function subscribeToFloatingHearts(
  handler: (detail: FloatingHeartsEventDetail) => void
): () => void {
  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<FloatingHeartsEventDetail>;
    if (customEvent.detail) {
      handler(customEvent.detail);
    }
  };
  window.addEventListener(FLOATING_HEARTS_EVENT_NAME, listener);
  return () => window.removeEventListener(FLOATING_HEARTS_EVENT_NAME, listener);
}
