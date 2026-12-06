/** Shown instantly while a screen loads: grey shapes where the content will appear. */
export default function Loading() {
  return (
    <div className="mx-auto flex max-w-3xl animate-pulse flex-col gap-4" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col gap-2 pt-1">
        <div className="h-4 w-28 rounded-full bg-line" />
        <div className="h-7 w-48 rounded-full bg-line" />
      </div>
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="surface flex h-[104px] flex-col gap-2 p-4">
            <div className="h-7 w-10 rounded-lg bg-line" />
            <div className="h-3 w-20 rounded-full bg-canvas" />
          </div>
        ))}
      </div>
      {[0, 1].map((k) => (
        <div key={k} className="surface flex flex-col gap-4 p-5">
          <div className="h-5 w-32 rounded-full bg-line" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="size-11 shrink-0 rounded-full bg-canvas" />
              <div className="flex flex-1 flex-col gap-2">
                <div className="h-3.5 w-4/5 rounded-full bg-canvas" />
                <div className="h-3 w-1/3 rounded-full bg-canvas" />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
