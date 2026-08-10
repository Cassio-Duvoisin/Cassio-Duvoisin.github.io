import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// jsdom lacks ResizeObserver; the knowledge graph observes its container.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (!('ResizeObserver' in globalThis)) {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = ResizeObserverStub;
}

// react-pdf drives pdf.js/canvas, unsupported in jsdom. Stub it so pages that embed PDFs
// can be unit-tested; the real viewer is exercised by Playwright.
vi.mock('react-pdf', () => ({
  Document: ({ children }: { children?: unknown }) => children ?? null,
  Page: () => null,
  pdfjs: { GlobalWorkerOptions: {} },
}));
