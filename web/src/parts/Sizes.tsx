import { SIZES } from "../themes.js";
import type { Profile } from "../store";
import { OneOf } from "./Chips";

export function Sizes({ value, onChange }: { value: Profile["sizes"]; onChange: (s: Profile["sizes"]) => void }) {
  return (
    <div className="sizes">
      {([["top", "Tops"], ["waist", "Waist"], ["shoes", "Shoes"]] as const).map(([k, l]) => (
        <section key={k}><h3 className="h3">{l}</h3><OneOf label={l} columns={k === "shoes" ? 5 : SIZES[k].length} options={SIZES[k]} value={value[k]} onChange={(v) => onChange({ ...value, [k]: v })} /></section>
      ))}
    </div>
  );
}
export const sizesFrom = (rows: { label: string; value: string }[] = []) => {
  const of = (l: string) => rows.find((r) => r.label.toLowerCase() === l)?.value ?? "";
  return { top: of("tops"), waist: of("waist"), shoes: of("shoes") };
};
export const chipsFor = (list: unknown[][], who: string | null) => list.filter((x) => (x[1] as string[]).includes(who ?? "both")).map((x) => x[0] as string);
