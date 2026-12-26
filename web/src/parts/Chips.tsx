/* Pick as many as you like. Used for likes, dislikes, and again on You. */
import { ToggleButton } from "@astryxdesign/core/ToggleButton";

export function Chips({ options, value, onChange, on, label }: { options: string[]; value: string[]; onChange: (v: string[]) => void; on: "like" | "drop"; label: string }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {[...options, ...value.filter((v) => !options.includes(v))].map((o) => {
        const is = value.includes(o);
        return <ToggleButton key={o} label={o} size="md" className={`chip chip--${on}`} isPressed={is} data-sound={is ? "undo" : on} onPressedChange={(p) => onChange(p ? [...value, o] : value.filter((x) => x !== o))}>{o}</ToggleButton>;
      })}
    </div>
  );
}
/* pick one */
export function OneOf({ options, value, onChange, label, columns }: { options: string[]; value: string; onChange: (v: string) => void; label: string; columns?: number }) {
  return (
    <div className={columns ? "oneof oneof--grid" : "oneof"} style={columns ? { gridTemplateColumns: `repeat(${columns}, 1fr)` } : undefined} role="radiogroup" aria-label={label}>
      {options.map((o) => <button key={o} type="button" role="radio" aria-checked={value === o} className="oneof__o" onClick={() => onChange(o)}>{o}</button>)}
    </div>
  );
}
