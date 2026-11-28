import { useState } from "react";
import { OpticBench } from "@/components/optic-bench";
import { OpticLab } from "@/components/optic-lab";

const VIEWS = [
  ["bench", "Components"],
  ["scale", "Scale"],
] as const;

export function OpticShell() {
  const [view, setView] = useState<(typeof VIEWS)[number][0]>("bench");

  return (
    <div>
      <div className="mx-auto flex max-w-3xl gap-2 px-5 pt-5 sm:px-8">
        {VIEWS.map(([id, label]) => {
          const selected = view === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              onClick={() => setView(id)}
              className={
                "min-h-11 rounded-full border px-4 text-sm " +
                (selected ? "border-brass bg-brass text-brass-ink" : "border-line bg-transparent text-ink")
              }
            >
              {label}
            </button>
          );
        })}
      </div>
      {view === "bench" ? <OpticBench /> : <OpticLab />}
    </div>
  );
}