import "@testing-library/jest-dom/vitest";

// jsdom doesn't implement matchMedia, IntersectionObserver, or createImageBitmap —
// several components (ThemeContext, BrowseItems' infinite scroll, image compression)
// call these, so provide minimal working stand-ins for the test environment.

if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}

class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = "";
  readonly thresholds: ReadonlyArray<number> = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}
// @ts-expect-error - simplified mock, sufficient for components that only call observe/disconnect
window.IntersectionObserver = MockIntersectionObserver;
