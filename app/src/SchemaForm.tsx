import { useState } from "react";
import { Button, inputClass } from "./ui";
import { label } from "./words";

export type Schema = { type?: string; enum?: unknown[]; required?: string[]; properties?: Record<string, Schema>; additionalProperties?: Schema; items?: Schema; anyOf?: Schema[] };
type Props = { schema: Schema; value: unknown; onChange: (v: unknown) => void; name?: string; main?: string[]; hide?: string[] };
type Obj = Record<string, unknown>;

const fits = (s: Schema, v: unknown): boolean =>
  s.anyOf ? s.anyOf.some((a) => fits(a, v))
  : s.enum ? s.enum.includes(v)
  : Array.isArray(v) ? s.type === "array"
  : typeof v === "object" ? s.type === "object" || !!s.properties || !!s.additionalProperties
  : typeof v === s.type || (s.type === "integer" && typeof v === "number");
const kind = (s: Schema) => (s.enum ? s.enum.join(" / ") : s.properties?.type?.enum ? String(s.properties.type.enum[0]) : s.type === "object" ? "detailed" : (s.type ?? "other"));

/** Anything without its own fields is typed as JSON and sent as what it says, not as a piece of text. */
function JsonBox({ name, value, onChange }: { name: string; value: unknown; onChange: (v: unknown) => void }) {
  const [typed, setTyped] = useState(() => (value === undefined ? "" : typeof value === "string" ? value : JSON.stringify(value, null, 2)));
  const take = (t: string) => { setTyped(t); try { onChange(JSON.parse(t)); } catch { onChange(t || undefined); } };
  return <textarea aria-label={label(name)} rows={3} placeholder="JSON" className={inputClass} value={typed} onChange={(e) => take(e.target.value)} />;
}

/** A form for any setting or request body, so new fields show up without new screens. */
export function SchemaForm({ schema: s, value, onChange, name = "value", main, hide }: Props) {
  const [pick, setPick] = useState(() => Math.max(0, s.anyOf?.findIndex((a) => value !== undefined && fits(a, value)) ?? 0));
  const [key, setKey] = useState("");
  const text = (value as string) ?? "";
  // Next to its own fields, "anyOf" only says which of them must be filled: show the fields.
  if (s.anyOf && !s.properties) {
    const choices = s.anyOf.every((a) => a.enum) ? [...new Set(s.anyOf.flatMap((a) => a.enum!))] : null;
    if (choices) return <SchemaForm schema={{ enum: choices }} value={value} onChange={onChange} name={name} />;
    return (
      <div className="grid gap-2">
        <select aria-label={`${label(name)}: kind`} className={inputClass} value={pick} onChange={(e) => { setPick(+e.target.value); onChange(undefined); }}>
          {s.anyOf.map((a, i) => <option key={i} value={i}>{kind(a)}</option>)}
        </select>
        <SchemaForm key={pick} schema={s.anyOf[pick]} value={value} onChange={onChange} name={name} />
      </div>
    );
  }
  if (s.enum || s.type === "boolean") {
    const options = s.enum ?? [true, false];
    return (
      <select aria-label={label(name)} className={inputClass} value={value === undefined ? "" : String(value)} onChange={(e) => onChange(options.find((o) => String(o) === e.target.value))}>
        <option value="">Not set</option>
        {options.map((o) => <option key={String(o)} value={String(o)}>{o === true ? "Yes" : o === false ? "No" : String(o)}</option>)}
      </select>
    );
  }
  if (s.type === "number" || s.type === "integer")
    return <input aria-label={label(name)} type="number" className={inputClass} value={(value as number) ?? ""} onChange={(e) => onChange(e.target.value === "" ? undefined : +e.target.value)} />;
  if (s.type === "string")
    return ["prompt", "template", "text", "content", "cmd", "command", "patch", "detail"].includes(name)
      ? <textarea aria-label={label(name)} rows={3} className={inputClass} value={text} onChange={(e) => onChange(e.target.value)} />
      : <input aria-label={label(name)} type={name === "key" ? "password" : "text"} autoComplete="off" className={inputClass} value={text} onChange={(e) => onChange(e.target.value)} />;
  if (s.type === "array" && (!s.items || s.items.type === "string" || s.items.anyOf?.some((a) => a.type === "string")) && ((value as unknown[]) ?? []).every((v) => typeof v === "string"))
    return <textarea aria-label={label(name)} rows={3} placeholder="One per line" className={inputClass} value={((value as string[]) ?? []).join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} />;
  const obj = (value ?? {}) as Obj;
  // A needed field with only one possible value is filled in, so nobody has to pick it.
  const fixed = Object.fromEntries(Object.entries(s.properties ?? {}).filter(([k, c]) => s.required?.includes(k) && c.enum?.length === 1).map(([k, c]) => [k, c.enum![0]]));
  const set = (k: string, v: unknown) => onChange({ ...fixed, ...obj, [k]: v });
  if (s.properties) {
    const entries = Object.entries(s.properties).filter(([k]) => !hide?.includes(k));
    const one = ([k, child]: [string, Schema]) => {
      const caption = <>{label(k)}{s.required?.includes(k) && <span className="text-warn"> (needed)</span>}</>;
      const field = <SchemaForm schema={child} value={obj[k] ?? fixed[k]} onChange={(v) => set(k, v)} name={k} />;
      return child.properties || child.additionalProperties || child.anyOf
        ? <details key={k} className="rounded-lg border border-line px-3"><summary className="min-h-11 cursor-pointer py-3 text-sm">{caption}</summary><div className="pb-3">{field}</div></details>
        : <label key={k} className="block text-sm">{caption}{field}</label>;
    };
    if (!main) return <div className="grid gap-1">{entries.map(one)}</div>;
    const first = main.flatMap((k) => entries.filter(([n]) => n === k));
    const rest = entries.filter(([k]) => !main.includes(k));
    return (
      <div className="grid gap-1">
        {first.map(one)}
        {!!rest.length && <details className="rounded-lg border border-line px-3"><summary className="min-h-11 cursor-pointer py-3 text-sm">More options</summary><div className="grid gap-1 pb-3">{rest.map(one)}</div></details>}
      </div>
    );
  }
  if (s.additionalProperties)
    return (
      <div className="grid gap-2">
        {Object.keys(obj).map((k) => (
          <div key={k} className="rounded-lg border border-line p-2">
            <div className="mb-1 flex items-center justify-between text-sm"><b>{k}</b><button className="min-h-11 px-2 text-bad" onClick={() => { const rest = { ...obj }; delete rest[k]; onChange(rest); }}>Remove</button></div>
            <SchemaForm schema={s.additionalProperties!} value={obj[k]} onChange={(v) => set(k, v)} name={k} />
          </div>
        ))}
        <div className="flex gap-2">
          <input aria-label={`${label(name)}: new name`} className={inputClass} placeholder="New name" value={key} onChange={(e) => setKey(e.target.value)} />
          <Button disabled={!key} onClick={() => { set(key, undefined); setKey(""); }}>Add</Button>
        </div>
      </div>
    );
  return <JsonBox name={name} value={value} onChange={onChange} />;
}
