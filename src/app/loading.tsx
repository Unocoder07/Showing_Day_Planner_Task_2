export default function Loading() {
  return (
    <main className="w-full px-4 pb-10 sm:px-6 lg:px-8 2xl:px-12" aria-busy="true" aria-live="polite">
      <p className="text-muted">Loading the forecast…</p>
      <div className="neu mt-4 h-28 w-full" />
      <div className="neu mt-6 h-40 w-full" />
    </main>
  );
}
