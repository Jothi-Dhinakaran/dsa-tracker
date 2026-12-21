// Runs before first paint so the page never flashes the wrong theme.
(() => {
  const dark = matchMedia('(prefers-color-scheme: dark)');
  window.applyTheme = (choice) => {
    if (choice) localStorage.setItem('theme', choice);
    const want = localStorage.getItem('theme') || 'system';
    const mode = want === 'system' ? (dark.matches ? 'dark' : 'light') : want;
    if (document.documentElement.dataset.theme === mode) return;
    document.documentElement.dataset.theme = mode;
    window.dispatchEvent(new Event('themechange'));
  };
  dark.addEventListener('change', () => window.applyTheme());
  window.applyTheme();
})();
