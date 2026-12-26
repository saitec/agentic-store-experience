/* The box itself: shut, wiggling, or open. Rendered with Muse Image 2, one per colour. */
import blueShut from "../parcels/blue-shut.webp";
import blueOpen from "../parcels/blue-open.webp";
import lilacShut from "../parcels/lilac-shut.webp";
import lilacOpen from "../parcels/lilac-open.webp";
import yellowShut from "../parcels/yellow-shut.webp";
import yellowOpen from "../parcels/yellow-open.webp";
import type { Box } from "../model";

const ART = { blue: [blueShut, blueOpen], lilac: [lilacShut, lilacOpen], yellow: [yellowShut, yellowOpen] };
export function Parcel({ colour, open = false, className = "" }: { colour: Box["colour"]; open?: boolean; className?: string }) {
  const [shut, wide] = ART[colour];
  return (
    <span className={`parcel ${open ? "is-open" : ""} ${className}`} aria-hidden="true">
      <img className="parcel__shut" src={shut} alt="" draggable={false} />
      <img className="parcel__open" src={wide} alt="" draggable={false} />
    </span>
  );
}
