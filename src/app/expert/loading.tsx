/** Shown instantly while a tab loads, so every tap feels immediate. */
export default function Loading() {
  return (
    <div className="mx-auto flex max-w-3xl animate-pulse flex-col gap-4" aria-busy="true" aria-label="Loading">
      <div className="h-6 w-40 rounded-lg bg-line" />
      <div className="h-36 rounded-2xl bg-canvas" />
      <div className="h-28 rounded-2xl bg-canvas" />
      <div className="h-28 rounded-2xl bg-canvas" />
    </div>
  );
}
