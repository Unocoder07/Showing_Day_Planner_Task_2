"use client";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-[70vh] w-full items-center px-4 sm:px-6 lg:px-8 2xl:px-12">
      <div className="neu w-full max-w-xl p-6">
        <h1 className="font-heading text-2xl font-bold tracking-tight">Something went wrong</h1>
        <p className="mt-2 text-muted">This page hit a problem. Try again. Saved showings stay in the database.</p>
        <button type="button" className="btn-primary mt-6 w-fit" onClick={() => reset()}>
          Try again
        </button>
      </div>
    </main>
  );
}
