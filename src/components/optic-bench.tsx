import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GitCommitHorizontal,
  MessageSquare,
  Tag,
} from "lucide-react";
import { cornerGap, innerRadius, shareCenter } from "@/lib/optic/align";
import alignSource from "@/lib/optic/align.ts?raw";
import alignCss from "@/lib/optic/align.css?raw";

type Live = {
  cap: number;
  lh: number;
  half: number;
  capEdge: number;
  labelSide: number;
  iconTop: number | null;
  iconLeft: number | null;
  iconEnd: number | null;
  iconGap: number | null;
  edge: number;
};

type Corner = {
  outer: number;
  inner: number;
  gap: number;
  flat: number;
  corner: number;
};

const SIZES = [16, 24, 32] as const;
const LEADINGS = [1.3, 1.5, 2] as const;
const TABS = ["Overview", "Activity", "Members", "Billing", "Security", "API"] as const;

function fmt(n: number): string {
  if (!Number.isFinite(n)) return "—";
  const rounded = Math.round(n * 10) / 10;
  return rounded.toFixed(1);
}

function close(a: number, b: number): boolean {
  return Math.abs(a - b) < 0.8;
}

function vars(record: Record<string, string>): CSSProperties {
  return record as CSSProperties;
}

function download(filename: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function useLive(ref: RefObject<HTMLElement | null>, watch: unknown): Live | null {
  const [live, setLive] = useState<Live | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const cs = getComputedStyle(el);
      const cap = el.querySelector<HTMLElement>("[data-cap]")?.getBoundingClientRect().height ?? 0;
      const lh = Number.parseFloat(cs.lineHeight);
      const padTop = Number.parseFloat(cs.paddingTop);
      const borderL = Number.parseFloat(cs.borderLeftWidth) || 0;
      const borderR = Number.parseFloat(cs.borderRightWidth) || 0;
      const borderT = Number.parseFloat(cs.borderTopWidth) || 0;
      const half = Number.isFinite(lh) && cap > 0 ? (lh - cap) / 2 : 0;
      const host = el.getBoundingClientRect();
      const label = el.querySelector<HTMLElement>(".o-label");
      const icon = el.querySelector<HTMLElement>(".o-icon");
      const padLeft = Number.parseFloat(cs.paddingLeft);
      const labelSide = label ? label.getBoundingClientRect().left - host.left - borderL : padLeft;
      let iconTop: number | null = null;
      let iconLeft: number | null = null;
      let iconEnd: number | null = null;
      let iconGap: number | null = null;
      if (icon) {
        const ir = icon.getBoundingClientRect();
        iconTop = ir.top - host.top - borderT;
        iconLeft = ir.left - host.left - borderL;
        iconEnd = host.right - ir.right - borderR;
        if (label) iconGap = Math.abs(label.getBoundingClientRect().left - ir.right);
        if (label && ir.left > label.getBoundingClientRect().left) {
          iconGap = ir.left - label.getBoundingClientRect().right;
        }
      }
      const edge = el.querySelector<HTMLElement>("[data-edge]")?.getBoundingClientRect().width ?? 0;
      setLive({
        cap,
        lh,
        half,
        capEdge: padTop + half,
        labelSide,
        iconTop,
        iconLeft,
        iconEnd,
        iconGap,
        edge,
      });
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    void document.fonts?.ready.then(read);
    return () => observer.disconnect();
  }, [ref, watch]);
  return live;
}

function useCorner(ref: RefObject<HTMLElement | null>, watch: unknown): Corner | null {
  const [corner, setCorner] = useState<Corner | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const cs = getComputedStyle(el);
      const outer = Number.parseFloat(cs.borderTopLeftRadius);
      const pad = Number.parseFloat(cs.paddingTop);
      const border = Number.parseFloat(cs.borderTopWidth) || 0;
      const gap = pad + border;
      const item = el.querySelector<HTMLElement>(".o-item");
      const inner = item ? Number.parseFloat(getComputedStyle(item).borderBottomLeftRadius) : 0;
      setCorner({
        outer,
        inner,
        gap,
        flat: gap,
        corner: cornerGap(outer, inner, gap),
      });
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, watch]);
  return corner;
}

function useLineDelta(ref: RefObject<HTMLElement | null>, watch: unknown): number | null {
  const [delta, setDelta] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const icon = el.querySelector<HTMLElement>(".o-icon");
      const label = el.querySelector<HTMLElement>(".o-label");
      if (!icon || !label) return;
      const lh = Number.parseFloat(getComputedStyle(label).lineHeight);
      const ir = icon.getBoundingClientRect();
      const lr = label.getBoundingClientRect();
      setDelta(ir.top + ir.height / 2 - (lr.top + lh / 2));
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    void document.fonts?.ready.then(read);
    return () => observer.disconnect();
  }, [ref, watch]);
  return delta;
}

function Eq({ a, b, label }: { a: number; b: number; label: string }) {
  const same = close(a, b);
  return (
    <p className={"font-mono text-sm " + (same ? "text-brass" : "text-muted")} data-eq={same ? "yes" : "no"}>
      {label} {fmt(a)} {same ? "=" : "≠"} {fmt(b)}
    </p>
  );
}

function RulerPair({ a, b }: { a: number; b: number }) {
  const same = close(a, b);
  return (
    <div className="mb-2 space-y-1" aria-hidden="true">
      <div className="h-px bg-brass" style={{ width: Math.max(a, 1) }} />
      <div className={"h-px " + (same ? "bg-brass" : "bg-muted")} style={{ width: Math.max(b, 1) }} />
    </div>
  );
}

function Loupe({
  outer,
  inner,
  gap,
  title,
  verdict,
}: {
  outer: number;
  inner: number;
  gap: number;
  title: string;
  verdict?: string;
}) {
  const crop = Math.max(56, outer + 18);
  const k = 1 - 1 / Math.SQRT2;
  const x1 = outer * k;
  const x2 = gap + Math.max(inner, 0) * k;
  const flat = gap;
  const bend = cornerGap(outer, inner, gap);
  const same = close(flat, bend);
  return (
    <figure className="w-36">
      <svg viewBox={`0 0 ${crop} ${crop}`} className="h-36 w-36" role="img" aria-label={verdict ? `${title}: ${verdict}` : `${title}: flat ${fmt(flat)} pixels, corner ${fmt(bend)} pixels`}>
        <rect width={crop * 2} height={crop * 2} rx={Math.max(outer, 0)} fill="var(--color-raised)" stroke="var(--color-line)" />
        <rect
          x={gap}
          y={gap}
          width={crop * 2}
          height={crop * 2}
          rx={Math.max(inner, 0)}
          fill="var(--color-bg)"
        />
        <line x1="1" y1={Math.min(outer + 8, crop - 4)} x2={Math.max(gap, 1)} y2={Math.min(outer + 8, crop - 4)} stroke="var(--color-brass)" strokeWidth="1.4" />
        <line x1={x1} y1={x1} x2={x2} y2={x2} stroke="var(--color-brass)" strokeWidth="1.4" />
      </svg>
      <figcaption className="mt-2">
        <p className="text-xs text-muted">{title}</p>
        <p className={"font-mono text-sm " + (verdict || !same ? "text-muted" : "text-brass")}>
          {verdict ?? `${fmt(flat)} ${same ? "=" : "≠"} ${fmt(bend)}`}
        </p>
        {!verdict && <p className="font-mono text-[10px] text-faint">flat · corner</p>}
      </figcaption>
    </figure>
  );
}

function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={
        "min-h-11 rounded-full border px-3 text-sm " +
        (pressed ? "border-brass bg-brass text-brass-ink" : "border-line bg-transparent text-ink")
      }
    >
      {children}
    </button>
  );
}

function endClass(index: number, count: number): string {
  return [index === 0 ? "o-end-start" : "", index === count - 1 ? "o-end-end" : ""].filter(Boolean).join(" ");
}

function Glyph({ children, className }: { children: ReactNode; className: string }) {
  return (
    <span className={className} aria-hidden="true">
      {children}
    </span>
  );
}

export function OpticBench() {
  const [size, setSize] = useState<(typeof SIZES)[number]>(16);
  const [leading, setLeading] = useState<(typeof LEADINGS)[number]>(1.5);
  const type = { fontSize: `${size}px`, lineHeight: String(leading) } as CSSProperties;

  return (
    <main className="mx-auto max-w-3xl overflow-x-clip px-5 pt-6 pb-24 sm:px-8">
      <header className="border-t-2 border-brass pt-5">
        <p className="font-mono text-xs tracking-[0.22em] text-brass uppercase">Optic bench</p>
        <h1 className="mt-4 max-w-xl font-serif text-4xl font-medium text-balance">
          The box can be equal and still look wrong.
        </h1>
        <p className="mt-4 max-w-xl text-sm text-pretty text-muted">
          Every number under a component is measured from the live box — cap height, the round end, the
          corner. Brass means the eye and the ruler agree.
        </p>
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Font size">
          {SIZES.map((value) => (
            <Chip key={value} pressed={size === value} onClick={() => setSize(value)}>
              {value}px
            </Chip>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Line height">
          {LEADINGS.map((value) => (
            <Chip key={value} pressed={leading === value} onClick={() => setLeading(value)}>
              {value.toFixed(1)} leading
            </Chip>
          ))}
        </div>
      </header>

      <ButtonSection type={type} watch={`${size}-${leading}`} />
      <PillSection type={type} watch={`${size}-${leading}`} />
      <ToastSection type={type} watch={`${size}-${leading}`} />
      <CardSection />
      <PopoverSection />
      <DialogSection />
      <TabsSection />
      <TimelineSection />
      <ApiSection />
    </main>
  );
}

function ButtonSection({ type, watch }: { type: CSSProperties; watch: string }) {
  const naive = useRef<HTMLButtonElement>(null);
  const fixed = useRef<HTMLButtonElement>(null);
  const naiveLive = useLive(naive, watch);
  const fixedLive = useLive(fixed, watch);

  return (
    <section className="mt-14">
      <h2 className="font-serif text-3xl font-medium">Next</h2>
      <p className="mt-2 font-mono text-xs text-faint">px = py + (1lh − 1cap) / 2</p>
      <p className="mt-3 max-w-xl text-sm text-pretty text-muted">
        8px over 16px is not what you see. The line box is taller than the caps, so the top gap is the
        padding plus half that leftover. The inline side has to carry the same leftover.
      </p>
      <div className="mt-6 grid gap-8 sm:grid-cols-2" style={type}>
        <div>
          <p className="mb-3 font-mono text-xs text-faint">Written 8 / 16</p>
          {naiveLive && <RulerPair a={naiveLive.capEdge} b={naiveLive.labelSide} />}
          <button
            ref={naive}
            type="button"
            className="relative inline-flex items-center border-0 bg-brass text-brass-ink"
            style={{ padding: "8px 16px", gap: 8, borderRadius: 8, font: "inherit", lineHeight: "inherit" }}
          >
            <span className="o-cap" data-cap aria-hidden="true" />
            <span className="o-label">Next</span>
            <span className="o-icon" style={{ width: "1lh", height: "1lh" }}>
              <ArrowRight strokeWidth={2} />
            </span>
          </button>
          {naiveLive && (
            <div className="mt-3 space-y-1">
              <Eq label="cap / side" a={naiveLive.capEdge} b={naiveLive.labelSide} />
              <p className="font-mono text-[10px] text-faint">
                half-leading {fmt(naiveLive.half)} · cap {fmt(naiveLive.cap)} · line {fmt(naiveLive.lh)}
              </p>
            </div>
          )}
        </div>
        <div>
          <p className="mb-3 font-mono text-xs text-faint">Optical</p>
          {fixedLive && <RulerPair a={fixedLive.capEdge} b={fixedLive.labelSide} />}
          <button
            ref={fixed}
            type="button"
            className="o-btn"
            style={vars({ "--o-py": "8px", "--o-r": "8px", "--o-icon": "1lh" })}
          >
            <span className="o-cap" data-cap aria-hidden="true" />
            <span className="o-edge-probe" data-edge aria-hidden="true" />
            <span className="o-label">Next</span>
            <Glyph className="o-icon">
              <ArrowRight strokeWidth={2} />
            </Glyph>
          </button>
          {fixedLive && (
            <div className="mt-3 space-y-1">
              <Eq label="cap / side" a={fixedLive.capEdge} b={fixedLive.labelSide} />
              {fixedLive.iconTop !== null && fixedLive.iconEnd !== null && (
                <Eq label="icon top / end" a={fixedLive.iconTop} b={fixedLive.iconEnd} />
              )}
              <p className="font-mono text-[10px] text-faint">
                py 8 + half {fmt(fixedLive.half)} = px {fmt(8 + fixedLive.half)}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function PillFace({
  label,
  icon,
  watch,
  ghost,
}: {
  label?: string;
  icon?: "start" | "end" | "only";
  watch: string;
  ghost?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const live = useLive(ref, watch + (label ?? "") + (icon ?? ""));
  const parts: Array<"icon" | "label"> = [];
  if (icon === "start" || icon === "only") parts.push("icon");
  if (label && icon !== "only") parts.push("label");
  if (icon === "end") parts.push("icon");
  const labelFirst = parts[0] === "label";
  const iconFirst = parts[0] === "icon";
  const opticalText = live ? live.labelSide - live.edge : 0;
  const opticalIcon = live
    ? (iconFirst ? (live.iconLeft ?? 0) : (live.iconEnd ?? 0)) - live.edge
    : 0;

  return (
    <div>
      {live && labelFirst && <RulerPair a={live.capEdge} b={opticalText} />}
      {live && !labelFirst && live.iconTop !== null && <RulerPair a={live.iconTop} b={opticalIcon} />}
      <button
        ref={ref}
        type="button"
        className="o-btn"
        data-shape="pill"
        data-variant={ghost ? "ghost" : undefined}
        style={vars({ "--o-py": "8px", "--o-icon": "1lh" })}
      >
        <span className="o-cap" data-cap aria-hidden="true" />
        <span className="o-edge-probe" data-edge aria-hidden="true" />
        {parts.map((part, index) =>
          part === "icon" ? (
            <Glyph key={`${part}-${index}`} className={"o-icon " + endClass(index, parts.length)}>
              <Check strokeWidth={2} />
            </Glyph>
          ) : (
            <span key={`${part}-${index}`} className={"o-label " + endClass(index, parts.length)}>
              {label}
            </span>
          ),
        )}
      </button>
      {live && (
        <div className="mt-3 space-y-1">
          {labelFirst && <Eq label="cap / optical side" a={live.capEdge} b={opticalText} />}
          {live.iconTop !== null && (icon === "start" || icon === "end" || icon === "only") && (
            <Eq label="icon top / side" a={live.iconTop} b={opticalIcon} />
          )}
          {live.iconGap !== null && live.iconTop !== null && label && (
            <Eq label="icon / text" a={live.iconTop} b={live.iconGap} />
          )}
          <p className="font-mono text-[10px] text-faint">curve returns {fmt(live.edge)}</p>
        </div>
      )}
    </div>
  );
}

function PillSection({ type, watch }: { type: CSSProperties; watch: string }) {
  return (
    <section className="mt-14">
      <h2 className="font-serif text-3xl font-medium">Approve</h2>
      <p className="mt-2 font-mono text-xs text-faint">edge = r² (1 − π/4) / pill</p>
      <p className="mt-3 max-w-xl text-sm text-pretty text-muted">
        A round end is missing the corners of the square it sits in. That area, spread across the pill, is
        the extra the first and last children put back. The icon is a full line tall, so its own inset is
        the block padding, not the text’s.
      </p>
      <div className="mt-6 grid gap-8 sm:grid-cols-2" style={type}>
        <PillFace label="Approve" icon="start" watch={watch} />
        <PillFace label="Approve" icon="end" watch={watch} ghost />
        <PillFace label="Approve" watch={watch} ghost />
        <PillFace icon="only" watch={watch} />
      </div>
    </section>
  );
}

function ToastRow({
  size,
  bad,
  text,
  watch,
}: {
  size: number;
  bad?: boolean;
  text: string;
  watch: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const delta = useLineDelta(ref, watch + size + (bad ? "b" : "g"));
  const locked = delta !== null && Math.abs(delta) < 0.8;
  return (
    <div>
      <div
        ref={ref}
        className={bad ? "flex items-center gap-2 border border-line bg-raised" : "o-line border border-line"}
        style={
          bad
            ? { padding: 8, borderRadius: 12, maxWidth: 220 }
            : { ...vars({ "--o-py": "8px", "--o-icon": `${size}px` }), maxWidth: 220 }
        }
      >
        <span className="o-cap" data-cap aria-hidden="true" />
        <span className="o-icon" style={bad ? { width: size, height: size, flex: "none" } : undefined}>
          <Check strokeWidth={2} />
        </span>
        <span className="o-label text-pretty">{text}</span>
      </div>
      <p className={"mt-2 font-mono text-sm " + (locked ? "text-brass" : "text-muted")}>
        {bad ? "centered on the box" : `${size}px icon`} · Δ {delta === null ? "—" : fmt(delta)}
      </p>
    </div>
  );
}

function ToastSection({ type, watch }: { type: CSSProperties; watch: string }) {
  return (
    <section className="mt-14">
      <h2 className="font-serif text-3xl font-medium">Toast</h2>
      <p className="mt-2 font-mono text-xs text-faint">margin-block = (1lh − size) / 2</p>
      <p className="mt-3 max-w-xl text-sm text-pretty text-muted">
        The icon belongs to the first line. Centering it on the whole toast lifts it off that line as soon
        as the sentence wraps. The offset is half the difference between the line and the icon, at every
        size.
      </p>
      <div className="mt-6 space-y-5" style={type}>
        <ToastRow bad size={16} watch={watch} text="Your changes are saved as a draft. Both copies stayed." />
        <ToastRow size={16} watch={watch} text="Your changes are saved as a draft. Both copies stayed." />
        <ToastRow size={20} watch={watch} text="Maya shared a file with the review thread." />
        <ToastRow size={24} watch={watch} text="Synced just now." />
      </div>
    </section>
  );
}

function CardSection() {
  const [radius, setRadius] = useState(24);
  const [pad, setPad] = useState(8);
  const [border, setBorder] = useState(0);
  const gap = pad + border;
  const shared = shareCenter(radius, gap);
  const goodInner = innerRadius(radius, border, pad, 8);
  const bad = cornerGap(radius, radius, gap);
  const good = cornerGap(radius, goodInner, gap);

  return (
    <section className="mt-14">
      <h2 className="font-serif text-3xl font-medium">Card</h2>
      <p className="mt-2 font-mono text-xs text-faint">inner = outer − border − padding</p>
      <p className="mt-3 max-w-xl text-sm text-pretty text-muted">
        Copy the outer radius inward and the flat gap stays put while the corner opens up — 8 becomes{" "}
        {fmt(bad)}. One shared center keeps the gap equal the whole way around. At 16px of gap the inner
        radius would collapse, so the control keeps a radius of its own.
      </p>
      <div className="mt-5 space-y-3">
        <label className="block">
          <span className="flex items-baseline justify-between font-mono text-xs text-muted">
            Outer radius <span className="text-ink">{radius}px</span>
          </span>
          <input
            className="mt-1 h-11 w-full accent-[var(--color-brass)]"
            type="range"
            min={12}
            max={40}
            value={radius}
            onChange={(event) => setRadius(Number(event.target.value))}
            aria-label="Outer radius"
          />
        </label>
        <label className="block">
          <span className="flex items-baseline justify-between font-mono text-xs text-muted">
            Padding <span className="text-ink">{pad}px</span>
          </span>
          <input
            className="mt-1 h-11 w-full accent-[var(--color-brass)]"
            type="range"
            min={2}
            max={28}
            value={pad}
            onChange={(event) => setPad(Number(event.target.value))}
            aria-label="Padding"
          />
        </label>
        <div className="flex gap-2">
          <Chip pressed={border === 0} onClick={() => setBorder(0)}>
            No border
          </Chip>
          <Chip pressed={border === 1} onClick={() => setBorder(1)}>
            1px border
          </Chip>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-8">
        <Loupe outer={radius} inner={radius} gap={gap} title="Same radius" />
        <Loupe outer={radius} inner={goodInner} gap={gap} title={shared ? "Shared center" : "Own radius"} />
      </div>
      <p className="mt-4 font-mono text-xs text-faint">
        {shared
          ? `${radius} − ${border} − ${pad} = ${goodInner} · corner ${fmt(good)}`
          : `gap ${gap}px ≥ 16 · released, inner stays 8 · corner ${fmt(good)}`}
      </p>
      <div
        className="o-nest mt-5 max-w-sm"
        data-share={shared ? "1" : "0"}
        style={vars({
          "--o-outer": `${radius}px`,
          "--o-pad": `${pad}px`,
          "--o-border": `${border}px`,
          "--o-own": "8px",
        })}
      >
        <div className="o-item bg-bg px-3 py-3 text-sm text-muted">
          {shared ? "The inner corner uses the same center." : "Too far apart. This panel keeps 8px."}
        </div>
      </div>
    </section>
  );
}

function PopoverSection() {
  const ref = useRef<HTMLDivElement>(null);
  const live = useCorner(ref, "pop");
  return (
    <section className="mt-14">
      <h2 className="font-serif text-3xl font-medium">Popover</h2>
      <p className="mt-2 font-mono text-xs text-faint">7 = 12 − 1 − 4</p>
      <p className="mt-3 max-w-xl text-sm text-pretty text-muted">
        Tight chrome. The border is part of the distance, so the item is not simply radius minus padding.
      </p>
      <div className="mt-6 flex flex-wrap items-start gap-8">
        <div
          ref={ref}
          className="o-nest flex w-52 flex-col gap-1"
          data-share="1"
          style={vars({ "--o-outer": "12px", "--o-pad": "4px", "--o-border": "1px", "--o-own": "8px" })}
        >
          {["Rename", "Duplicate", "Move to…"].map((item) => (
            <div key={item} className="o-item bg-bg px-3 py-2 text-sm text-ink">
              {item}
            </div>
          ))}
        </div>
        <Loupe outer={live?.outer ?? 12} inner={live?.inner ?? 7} gap={live?.gap ?? 5} title="Item corner" />
      </div>
      {live && (
        <p className="mt-4 font-mono text-xs text-faint">
          rendered outer {fmt(live.outer)} · inner {fmt(live.inner)} · flat {fmt(live.flat)} · corner {fmt(live.corner)}
        </p>
      )}
    </section>
  );
}

function DialogSection() {
  return (
    <section className="mt-14">
      <h2 className="font-serif text-3xl font-medium">Dialog</h2>
      <p className="mt-2 font-mono text-xs text-faint">gap ≥ 16 → stop</p>
      <p className="mt-3 max-w-xl text-sm text-pretty text-muted">
        Padding of 16 against a radius of 16 leaves nothing. Forcing the formula squares the field. The
        input keeps 8 and the button keeps 6.
      </p>
      <div className="mt-6 flex flex-wrap items-start gap-8">
        <div
          className="o-nest w-full max-w-sm"
          data-share="0"
          style={vars({ "--o-outer": "16px", "--o-pad": "16px", "--o-border": "1px", "--o-own": "8px" })}
        >
          <p className="text-sm text-ink">Pull the retry logic out</p>
          <label className="mt-4 block font-mono text-xs text-faint" htmlFor="optic-title">
            Hook name
          </label>
          <input
            id="optic-title"
            className="o-field mt-1 w-full bg-bg px-3 text-sm text-ink"
            style={{ borderRadius: 8, minHeight: 44, border: "1px solid var(--color-line)" }}
            defaultValue="useRetry"
          />
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              className="min-h-11 bg-brass px-4 text-sm text-brass-ink"
              style={{ borderRadius: 6 }}
            >
              Extract
            </button>
          </div>
        </div>
        <Loupe outer={16} inner={0} gap={17} title="If the formula is forced" verdict="inner 0px" />
      </div>
      <p className="mt-4 font-mono text-xs text-faint">16 − 1 − 16 = 0 · released · input 8 · button 6</p>
    </section>
  );
}

function TabsSection() {
  const [current, setCurrent] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ x: 0, w: 0 });
  const [edges, setEdges] = useState({ left: false, right: true });
  const live = useCorner(shell, current);

  useEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    const read = () => {
      const el = sc.querySelector<HTMLElement>(`[data-index="${current}"]`);
      if (el) setBox({ x: el.offsetLeft, w: el.offsetWidth });
      setEdges({
        left: sc.scrollLeft > 2,
        right: sc.scrollLeft + sc.clientWidth < sc.scrollWidth - 2,
      });
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(sc);
    sc.addEventListener("scroll", read, { passive: true });
    return () => {
      observer.disconnect();
      sc.removeEventListener("scroll", read);
    };
  }, [current]);

  const scrollBy = (dir: number) => {
    scroller.current?.scrollBy({ left: dir * 140, behavior: "smooth" });
  };

  return (
    <section className="mt-14">
      <h2 className="font-serif text-3xl font-medium">Tabs</h2>
      <p className="mt-2 font-mono text-xs text-faint">inner = outer − padding − edge · glide 200ms · arrow 272ms</p>
      <p className="mt-3 max-w-xl text-sm text-pretty text-muted">
        The selected folder slides. The first tab is indented so its curve and the shell’s curve each have
        a center. When the row overflows, the arrow grows into the faded tab instead of popping.
      </p>
      <div
        ref={shell}
        className="o-nest mt-6"
        data-share="1"
        style={vars({ "--o-outer": "16px", "--o-pad": "6px", "--o-border": "1px", "--o-own": "8px" })}
      >
        <div className="flex items-stretch">
          <button
            type="button"
            className="o-arrow grid shrink-0 place-items-center overflow-hidden text-ink"
            style={{ width: edges.left ? 36 : 0, opacity: edges.left ? 1 : 0 }}
            aria-label="Scroll tabs back"
            tabIndex={edges.left ? 0 : -1}
            onClick={() => scrollBy(-1)}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <div
            ref={scroller}
            className="o-tabs relative flex min-w-0 flex-1 items-end overflow-x-auto"
            role="tablist"
            aria-label="Project"
            style={{ paddingInlineStart: "var(--o-inner)", scrollBehavior: "smooth" }}
          >
            <div
              className="o-glide pointer-events-none absolute top-0 left-0 bg-bg"
              style={{
                transform: `translateX(${box.x}px)`,
                width: box.w,
                height: "100%",
                borderRadius: "var(--o-inner) var(--o-inner) 0 0",
              }}
            />
            {TABS.map((tab, index) => {
              const selected = index === current;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  id={`optic-tab-${index}`}
                  className="o-tab relative z-10 shrink-0 px-3 py-2 text-sm"
                  style={{ color: selected ? "var(--color-ink)" : "var(--color-muted)", minHeight: 44 }}
                  data-index={index}
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setCurrent(index)}
                >
                  {tab}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="o-arrow grid shrink-0 place-items-center overflow-hidden text-ink"
            style={{ width: edges.right ? 36 : 0, opacity: edges.right ? 1 : 0 }}
            aria-label="Scroll tabs forward"
            tabIndex={edges.right ? 0 : -1}
            onClick={() => scrollBy(1)}
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div
          role="tabpanel"
          aria-labelledby={`optic-tab-${current}`}
          className="o-item mt-0 bg-bg px-4 py-4 text-sm text-pretty text-muted"
          style={{ borderTopLeftRadius: 0, borderTopRightRadius: 0 }}
        >
          {TABS[current]} keeps the panel’s lower corners on the shell’s center. The top edge is straight
          so the folder can sit on it.
        </div>
      </div>
      {live && (
        <p className="mt-4 font-mono text-xs text-faint">
          {fmt(live.outer)} − {fmt(live.gap)} = {fmt(live.inner)} · flat {fmt(live.flat)} · corner {fmt(live.corner)}
        </p>
      )}
    </section>
  );
}

const EVENTS: ReadonlyArray<{
  id: string;
  title: string;
  meta: string;
  icon: typeof Check;
  chip?: string;
  body?: string;
}> = [
  { id: "push", title: "marisol pushed 2 commits", meta: "3 days ago", icon: GitCommitHorizontal },
  { id: "review", title: "marisol requested review", meta: "3 days ago", icon: Check },
  { id: "label", title: "marisol added label", meta: "2 days ago", icon: Tag, chip: "feature" },
  {
    id: "comment",
    title: "tobias commented",
    meta: "2 days ago",
    icon: MessageSquare,
    body: "Nice work. Could we pull the retry logic into its own hook before merging?",
  },
  { id: "approve", title: "tobias approved", meta: "2 days ago", icon: Check },
];

function TimelineSection() {
  const [open, setOpen] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [accent, setAccent] = useState<"brass" | "steel">("brass");
  const comment = useRef<HTMLButtonElement>(null);
  const delta = useLineDelta(comment, open);

  return (
    <section className="mt-14">
      <h2 className="font-serif text-3xl font-medium">Timeline</h2>
      <p className="mt-2 font-mono text-xs text-faint">same inset · 300ms · name, role, description</p>
      <p className="mt-3 max-w-xl text-sm text-pretty text-muted">
        The comment icon stays on the first line while the note opens. The row is a button with a name and
        a description, so it still makes sense when you can’t see it. Color lives in three variables.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Chip pressed={theme === "light"} onClick={() => setTheme("light")}>
          Light
        </Chip>
        <Chip pressed={theme === "dark"} onClick={() => setTheme("dark")}>
          Dark
        </Chip>
        <Chip pressed={accent === "steel"} onClick={() => setAccent(accent === "steel" ? "brass" : "steel")}>
          {accent === "steel" ? "Steel" : "Brass"}
        </Chip>
        <Chip pressed={false} onClick={() => setOpen((value) => !value)}>
          {open ? "Close note" : "Open note"}
        </Chip>
      </div>
      <div className="o-tl mt-5 border border-line" data-theme={theme} data-accent={accent} style={{ borderColor: "var(--tl-line)" }}>
        <div
          className="o-line"
          style={vars({ "--o-py": "10px", "--o-icon": "1lh" })}
        >
          <span className="text-sm">Activity</span>
          <Glyph className="o-icon ml-auto">
            <ChevronDown strokeWidth={2} />
          </Glyph>
        </div>
        <ol style={{ borderTop: "1px solid var(--tl-line)" }}>
          {EVENTS.map((event) => {
            const Icon = event.icon;
            const row = (
              <>
                <Glyph className="o-icon">
                  <Icon strokeWidth={2} />
                </Glyph>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-2">
                    <span className="o-label">{event.title}</span>
                    {event.chip && (
                      <span
                        className="rounded-full px-2 py-0.5 font-mono text-[10px]"
                        style={{ background: "var(--tl-accent)", color: "var(--tl-accent-ink)" }}
                      >
                        {event.chip}
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block font-mono text-[10px]" style={{ color: "var(--tl-faint)" }}>
                    {event.meta}
                  </span>
                  {event.body && (
                    <span className="o-disclose" data-open={open ? "1" : "0"}>
                      <span className="o-disclose-clip">
                        <span className="block pt-3 text-sm text-pretty" style={{ color: "var(--tl-muted)" }}>
                          {event.body}
                        </span>
                      </span>
                    </span>
                  )}
                </span>
              </>
            );
            const rowStyle = {
              ...vars({ "--o-py": "8px", "--o-icon": "16px" }),
              fontSize: "15px",
              lineHeight: 1.45,
            };
            return (
              <li key={event.id} style={{ borderTop: "1px solid var(--tl-line)" }}>
                {event.body ? (
                  <button
                    ref={comment}
                    type="button"
                    className="o-line w-full text-left"
                    style={rowStyle}
                    aria-expanded={open}
                    aria-label="tobias commented"
                    aria-description="2 days ago"
                    onClick={() => setOpen((value) => !value)}
                  >
                    {row}
                  </button>
                ) : (
                  <div className="o-line" style={rowStyle}>
                    {row}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <p className={"mt-3 font-mono text-sm " + (delta !== null && Math.abs(delta) < 0.8 ? "text-brass" : "text-muted")}>
        comment icon vs first line · Δ {delta === null ? "—" : fmt(delta)}
      </p>
    </section>
  );
}

function ApiSection() {
  return (
    <section className="mt-16">
      <h2 className="font-serif text-3xl font-medium">Drop it in</h2>
      <pre className="mt-5 overflow-x-auto border border-line bg-raised p-4 font-mono text-xs leading-relaxed text-ink">{`import { optical, nest } from "./optic/align";

<button className="o-btn" data-shape="pill" style={optical({ py: 8, shape: "pill" })}>
  <span className="o-icon o-end-start">…</span>
  <span className="o-label o-end-end">Approve</span>
</button>

<div className="o-nest" data-share={nest({ radius: 12, pad: 4, border: 1 })["--o-share"]}>
  <div className="o-item" />
</div>`}</pre>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="min-h-11 border border-line px-4 text-sm text-ink"
          onClick={() => download("align.ts", alignSource)}
        >
          align.ts
        </button>
        <button
          type="button"
          className="min-h-11 border border-line px-4 text-sm text-ink"
          onClick={() => download("align.css", alignCss)}
        >
          align.css
        </button>
      </div>
      <p className="mt-4 max-w-xl text-sm text-pretty text-muted">
        Lengths you author go through the viewport scale. The relationships — line against cap, π against
        the pill, outer against padding — stay in CSS, so they follow the real font instead of a guess.
      </p>
    </section>
  );
}
