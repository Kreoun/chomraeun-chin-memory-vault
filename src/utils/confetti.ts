export type ConfettiVariant = 'like' | 'upload';

export interface ConfettiBurstEventDetail {
  variant: ConfettiVariant;
  origin?: { x: number; y: number };
  colors?: string[];
}

const CONFETTI_EVENT_NAME = 'memory-vault:confetti-burst';

export function triggerConfettiBurst(detail: ConfettiBurstEventDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<ConfettiBurstEventDetail>(CONFETTI_EVENT_NAME, { detail }));
}

export function getElementCenterOrigin(el: Element | null | undefined): { x: number; y: number } | undefined {
  if (!el) return undefined;
  const rect = el.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

export function subscribeToConfettiBursts(
  handler: (detail: ConfettiBurstEventDetail) => void
): () => void {
  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<ConfettiBurstEventDetail>;
    if (customEvent.detail) {
      handler(customEvent.detail);
    }
  };
  window.addEventListener(CONFETTI_EVENT_NAME, listener);
  return () => window.removeEventListener(CONFETTI_EVENT_NAME, listener);
}
