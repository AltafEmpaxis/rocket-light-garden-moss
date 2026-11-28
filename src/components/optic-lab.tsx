import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import * as Slider from "@radix-ui/react-slider";
import { Check, Copy } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  DEVICES,
  applyDistance,
  combinedFactor,
  companionHeight,
  laneFactor,
  legacyFactor,
  ratioFromViewport,
} from "@/lib/optic/model";
import { responsive } from "@/lib/optic/responsive";
import cssSource from "@/lib/optic/optic.css?raw";
import modelSource from "@/lib/optic/model.ts?raw";
import engineSource from "@/lib/optic/responsive.ts?raw";

type Stage = {
  id: string;
  label: string;
  detail: string;
  width: number | null;
  height: number | null;
};

const STAGES: readonly Stage[] = [
  { id: "live", label: "This screen", detail: "Live viewport", width: null, height: null },
  { id: "watch", label: "Watch", detail: "184 × 224", width: 184, height: 224 },
  { id: "phone", label: "Phone", detail: "390 × 844", width: 390, height: 844 },
  { id: "desk", label: "Desk", detail: "1440 × 900", width: 1440, height: 900 },
  { id: "wall", label: "Wall", detail: "5120 × 2160", width: 5120, height: 2160 },
];

const USAGE = `import { responsive } from "./optic/responsive";

// canonical pixels. 1rem tracks the user's font size.
fontSize: responsive(16)
padding:  responsive("12px", "20px")
border:   responsive("1px solid currentColor")  // ≤2px stays sharp
hero:     responsive.display(64)
fixed:    responsive.lock(16)

// inside an element with .optic-fit, under .optic-box
pad:      responsive.container(18)

/* optic.css — once, globally */
:root { --optic-distance: 1; } /* 0 flattens, 1.4 pushes a far wall */`;

type Meter = {
  ratio: number;
  ui: number;
  display: number;
  bodyPx: number;
  heroPx: number;
  legacyPx: number;
  agrees: boolean;
};

function readNumber(el: Element, name: string): number | null {
  const raw = getComputedStyle(el).getPropertyValue(name).trim();
  if (!raw || /[a-z(/]/i.test(raw)) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function formatPx(value: number): string {
  return value.toFixed(1).replace(/\.0$/, "");
}

function download(filename: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

const curve = Array.from({ length: 34 }, (_, index) => {
  const width = 240 + index * 160;
  const ratio = ratioFromViewport(width, companionHeight(width));
  return {
    width,
    optic: Math.round(combinedFactor(16, ratio) * 16 * 10) / 10,
    legacy: Math.round(legacyFactor(ratio) * 16 * 10) / 10,
  };
});

type TipRow = { name?: string; value?: number; color?: string };

function CurveTip({
  active,
  label,
  payload,
}: {
  active?: boolean;
  label?: number;
  payload?: readonly TipRow[];
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="border border-line bg-raised px-3 py-2 font-mono text-xs text-ink">
      <p className="mb-1 text-muted">{label}px wide</p>
      {payload.map((row) => (
        <p key={row.name} style={{ color: row.color }}>
          {row.name} {row.value}px
        </p>
      ))}
    </div>
  );
}

export function OpticLab() {
  const [distance, setDistance] = useState(1);
  const [stageId, setStageId] = useState("live");
  const [meter, setMeter] = useState<Meter | null>(null);
  const [copied, setCopied] = useState(false);
  const scopeRef = useRef<HTMLDivElement>(null);
  const bodyProbe = useRef<HTMLSpanElement>(null);
  const heroProbe = useRef<HTMLSpanElement>(null);

  const stage = STAGES.find((item) => item.id === stageId) ?? STAGES[0]!;

  useEffect(() => {
    document.documentElement.style.setProperty("--optic-distance", String(distance));
  }, [distance]);

  useEffect(() => {
    const scope = scopeRef.current;
    const body = bodyProbe.current;
    const hero = heroProbe.current;
    if (!scope || !body || !hero) return;

    const read = () => {
      const ratio = readNumber(scope, "--optic-r");
      const ui = readNumber(scope, "--optic-ui");
      const display = readNumber(scope, "--optic-display");
      const rootPx = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      const bodyPx = Number.parseFloat(getComputedStyle(body).fontSize);
      const heroPx = Number.parseFloat(getComputedStyle(hero).fontSize);
      if (
        ratio === null ||
        ui === null ||
        display === null ||
        !Number.isFinite(rootPx) ||
        !Number.isFinite(bodyPx)
      ) {
        setMeter(null);
        return;
      }
      const expected = (16 / 16) * rootPx * applyDistance(laneFactor(ratio, "ui"), distance);
      setMeter({
        ratio,
        ui,
        display,
        bodyPx,
        heroPx,
        legacyPx: 16 * legacyFactor(ratio) * (rootPx / 16),
        agrees: Math.abs(bodyPx - expected) < 0.75 && Math.abs(ui - laneFactor(ratio, "ui")) < 0.02,
      });
    };

    read();
    const observer = new ResizeObserver(read);
    observer.observe(document.documentElement);
    return () => observer.disconnect();
  }, [distance, stageId]);

  const overrideStyle =
    stage.width && stage.height
      ? ({
          "--optic-r-override": ratioFromViewport(stage.width, stage.height).toFixed(6),
        } as CSSProperties)
      : undefined;

  const samples = useMemo(() => {
    return DEVICES.map((device) => {
      const ratio = ratioFromViewport(device.width, device.height);
      return {
        ...device,
        body: 16 * laneFactor(ratio, "ui"),
        hero: 72 * laneFactor(ratio, "display"),
        legacy: 16 * legacyFactor(ratio),
      };
    });
  }, []);

  return (
    <main className="mx-auto max-w-3xl overflow-x-clip px-5 pt-4 pb-24 sm:px-8">
      <header className="border-t-2 border-brass pt-5">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-mono text-xs tracking-[0.22em] text-brass uppercase">Optic</p>
          <p className="font-mono text-xs text-muted" data-optic-status={meter ? (meter.agrees ? "live" : "drift") : "wait"}>
            {meter ? (meter.agrees ? "CSS matches the formula" : "CSS drift — check the meter") : "Measuring"}
          </p>
        </div>
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Preview a viewport">
          {STAGES.map((item) => {
            const selected = item.id === stage.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setStageId(item.id)}
                className={
                  "min-h-11 rounded-full border px-4 text-sm transition-colors " +
                  (selected
                    ? "border-brass bg-brass text-brass-ink"
                    : "border-line bg-transparent text-ink hover:border-muted")
                }
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="mt-5">
          <div className="mb-1 flex items-baseline justify-between font-mono text-xs text-muted">
            <span>Viewing distance</span>
            <span className="text-ink">{distance.toFixed(2)}</span>
          </div>
          <Slider.Root
            className="relative flex h-11 w-full touch-none items-center select-none"
            min={0}
            max={1.8}
            step={0.01}
            value={[distance]}
            onValueChange={(next) => {
              const value = next[0];
              if (value !== undefined) setDistance(value);
            }}
            aria-label="Viewing distance gain"
          >
            <Slider.Track className="relative h-px grow bg-line">
              <Slider.Range className="absolute h-full bg-brass" />
            </Slider.Track>
            <Slider.Thumb className="optic-thumb" />
          </Slider.Root>
          <div className="flex justify-between font-mono text-xs text-faint">
            <span>Flat</span>
            <span>As designed</span>
            <span>Far field</span>
          </div>
        </div>
      </header>

      <div ref={scopeRef} className="optic-scope relative mt-10" style={overrideStyle}>
        <span ref={bodyProbe} className="absolute h-px w-px overflow-hidden opacity-0" style={{ fontSize: responsive(16) }}>
          probe
        </span>
        <span
          ref={heroProbe}
          className="absolute h-px w-px overflow-hidden opacity-0"
          style={{ fontSize: responsive.display(72) }}
        >
          probe
        </span>

        <h1
          className="font-serif font-medium text-balance"
          style={{ fontSize: responsive.display(56), lineHeight: 0.98, letterSpacing: "-0.03em" }}
        >
          The size of the <em className="text-brass italic">room</em>.
        </h1>
        <p
          className="mt-5 max-w-xl text-pretty text-muted"
          style={{ fontSize: responsive(18), lineHeight: 1.5 }}
        >
          One token, from a watch face to a display wall. The scale follows the geometric mean of the
          screen — area, not width — and damps it so type stays readable instead of exploding.
        </p>

        <article
          className="mt-8 border border-line bg-raised"
          style={{
            padding: responsive(24),
            borderRadius: responsive(20),
          }}
        >
          <p className="font-mono text-xs tracking-[0.18em] text-faint uppercase">Specimen · {stage.detail}</p>
          <h2
            className="mt-4 max-w-lg font-serif font-medium text-balance"
            style={{ fontSize: responsive.display(40), lineHeight: 1.05 }}
          >
            Arm’s length, or the back row.
          </h2>
          <p className="mt-4 max-w-lg text-pretty text-muted" style={{ fontSize: responsive(16), lineHeight: 1.55 }}>
            Body text on a phone stays within a hair of the token you wrote. On a wall it grows, then the
            tanh ceiling holds it. Borders of one pixel never soften.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setStageId("live");
                setDistance(1);
              }}
              className="min-h-11 bg-brass text-brass-ink"
              style={{
                fontSize: responsive(15),
                paddingInline: responsive(18),
                paddingBlock: responsive(12),
                borderRadius: responsive(999),
              }}
            >
              Adopt the scale
            </button>
            <button
              type="button"
              onClick={() => setDistance(0)}
              className="min-h-11 border border-line text-ink"
              style={{
                fontSize: responsive(15),
                paddingInline: responsive(18),
                paddingBlock: responsive(12),
                borderRadius: responsive(999),
              }}
            >
              Flatten
            </button>
          </div>
          <dl className="mt-8 grid grid-cols-3 gap-3 border-t border-line pt-5">
            <div>
              <dt className="font-mono text-xs text-faint">16px body</dt>
              <dd className="mt-1 font-serif" style={{ fontSize: responsive.display(28) }}>
                {meter ? formatPx(meter.bodyPx) : "—"}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-faint">72px hero</dt>
              <dd className="mt-1 font-serif" style={{ fontSize: responsive.display(28) }}>
                {meter ? formatPx(meter.heroPx) : "—"}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-faint">Old engine</dt>
              <dd className="mt-1 font-serif text-faint" style={{ fontSize: responsive.display(28) }}>
                {meter ? formatPx(meter.legacyPx) : "—"}
              </dd>
            </div>
          </dl>
        </article>

        {meter && (
          <p className="mt-4 font-mono text-xs text-faint">
            r {meter.ratio.toFixed(3)} · ui {meter.ui.toFixed(3)} · display {meter.display.toFixed(3)} · distance{" "}
            {distance.toFixed(2)}
          </p>
        )}
      </div>

      <section className="mt-16">
        <h2 className="font-serif text-3xl font-medium">A 16px token, across the room</h2>
        <p className="mt-3 max-w-xl text-sm text-pretty text-muted">
          Brass is OPTIC. The dashed line is the previous power curve, which pulled phone body text down to
          about 14px. Height is inferred: tall phones, then a 16:10 desk.
        </p>
        <div className="mt-6 h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={curve} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid stroke="var(--color-line)" vertical={false} />
              <XAxis
                dataKey="width"
                tickFormatter={(value: number) => (value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(value))}
                minTickGap={32}
                stroke="var(--color-faint)"
                tick={{ fill: "var(--color-muted)", fontSize: 11, fontFamily: "IBM Plex Mono, monospace" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[12, 26]}
                width={32}
                stroke="var(--color-faint)"
                tick={{ fill: "var(--color-muted)", fontSize: 11, fontFamily: "IBM Plex Mono, monospace" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CurveTip />} />
              <Line
                type="monotone"
                dataKey="optic"
                name="OPTIC"
                stroke="var(--color-brass)"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="legacy"
                name="Previous"
                stroke="var(--color-faint)"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="mt-14">
        <h2 className="font-serif text-3xl font-medium">Same token, eight rooms</h2>
        <div className="mt-5 divide-y divide-line border-y border-line">
          <div className="grid grid-cols-[1.2fr_1fr_1fr_1fr] gap-2 py-2 font-mono text-xs text-faint">
            <span>Room</span>
            <span className="text-right">16 body</span>
            <span className="text-right">72 hero</span>
            <span className="text-right">old 16</span>
          </div>
          {samples.map((device) => (
            <div key={device.id} className="grid grid-cols-[1.2fr_1fr_1fr_1fr] items-baseline gap-2 py-3">
              <div>
                <p className="text-sm text-ink">{device.label}</p>
                <p className="font-mono text-xs text-faint">{device.detail}</p>
              </div>
              <p className="text-right font-mono text-sm text-ink">{formatPx(device.body)}</p>
              <p className="text-right font-mono text-sm text-ink">{formatPx(device.hero)}</p>
              <p className="text-right font-mono text-sm text-faint">{formatPx(device.legacy)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <h2 className="font-serif text-3xl font-medium">What was wrong</h2>
        <ol className="mt-6 space-y-5">
          {ERRATA.map((item, index) => (
            <li key={item.title} className="grid grid-cols-[2.5rem_1fr] gap-3">
              <span className="font-mono text-sm text-brass">0{index + 1}</span>
              <div>
                <p className="text-ink">{item.title}</p>
                <p className="mt-1 text-sm text-pretty text-muted">{item.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-16">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-3xl font-medium">Use it anywhere</h2>
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-2 text-sm text-brass"
            onClick={() => {
              void navigator.clipboard.writeText(USAGE).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1600);
              });
            }}
          >
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <pre className="mt-5 overflow-x-auto border border-line bg-raised p-4 font-mono text-xs leading-relaxed text-ink">
          {USAGE}
        </pre>
        <div className="mt-4 flex flex-wrap gap-2">
          <DownloadButton label="responsive.ts" filename="responsive.ts" contents={engineSource} />
          <DownloadButton label="model.ts" filename="model.ts" contents={modelSource} />
          <DownloadButton label="optic.css" filename="optic.css" contents={cssSource} />
        </div>
        <p className="mt-4 max-w-xl text-sm text-pretty text-muted">
          Don’t pass structural widths through it — a 1200px layout column is not an optical token. Use it
          for type, space, radius, icon size, and blur. <code className="font-mono text-ink">em</code> is left
          alone on purpose.
        </p>
      </section>
    </main>
  );
}

function DownloadButton({
  label,
  filename,
  contents,
}: {
  label: string;
  filename: string;
  contents: string;
}) {
  return (
    <button
      type="button"
      onClick={() => download(filename, contents)}
      className="min-h-11 border border-line px-4 text-sm text-ink hover:border-brass hover:text-brass"
    >
      {label}
    </button>
  );
}

const ERRATA: readonly { title: string; body: string }[] = [
  {
    title: "The old expression was invalid CSS.",
    body: "sqrt() only accepts a unitless number, and 1vw × 1svh is an area. Browsers drop the whole declaration. OPTIC divides by 1px first — typed arithmetic, Baseline as of late 2026 — and falls back to the authored size where that division doesn’t exist.",
  },
  {
    title: "It was a geometric mean, not a diagonal.",
    body: "The diagonal is hypot(). The mean is the better signal: it tracks area, so turning a phone doesn’t change the scale, and a 5000×200 strip doesn’t pretend to be a cinema screen. The axes are now the stable average of small and large logical viewport edges, so mobile browser chrome doesn’t jump the type.",
  },
  {
    title: "Phone body text fell to 13.8px.",
    body: "Identity sits on a 1440×900 frame, and the curve is asymmetric. Below that frame the amplitude is tiny, so a 16px token stays about 15px on a phone. Above it, growth is real — then tanh flattens it, so an extreme canvas cannot run away.",
  },
  {
    title: "Hairlines, body, and heroes were one curve.",
    body: "Anything at or under 2px stays a device pixel. Up to 28px uses the UI lane. From 72px up uses the display lane. Between them, a smoothstep. End to end, both lanes stay inside the 2.5× WCAG zoom heuristic.",
  },
  {
    title: "em was treated as root em.",
    body: "It isn’t — em belongs to the parent. It’s no longer rewritten. rem stays root-relative and is multiplied by the factor, so a reader who sets a larger default font size still gets it, on top of the optical scale.",
  },
  {
    title: "The same pow() was pasted onto every property.",
    body: "The ratio and both lanes are registered numeric custom properties, computed once. Each value is a short calc() against them. There is still no resize listener. --optic-distance scales only the delta from 1, for a far-field wall or a locked layout.",
  },
];
