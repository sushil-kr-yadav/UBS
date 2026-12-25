/**
 * Triggers a clean browser print dialog targeting the page's `@media print` styles
 * so users can save a crisp PDF report or print directly.
 */
export function triggerPrintPdf(reportTitle: string): void {
  const previousTitle = document.title;
  document.title = reportTitle;

  const restore = () => {
    document.title = previousTitle;
    window.removeEventListener('afterprint', restore);
  };

  window.addEventListener('afterprint', restore);
  window.print();

  // Fallback restore in case afterprint does not fire in some browsers
  window.setTimeout(restore, 1000);
}
