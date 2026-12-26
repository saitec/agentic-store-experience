/* No edition, or nothing in it that can be bought. Say so, and offer the one useful thing. */
import { Button } from "@astryxdesign/core/Button";
import type { Go } from "../App";
import { Bar } from "../parts/Bar";
import { Jolly } from "../parts/Jolly";
export function Empty({ first, go, tell }: { first: boolean; go: Go; tell: () => void }) {
  return (
    <main className="empty"><Bar go={go} />
      <div className="done__stage done__stage--yellow"><Jolly pose={first ? "shop" : "shrug"} /></div>
      <h1 className="h0">{first ? "I'm packing yours." : "Still packing."}</h1><p className="lead">{first ? "I know what you wear now. Your first three boxes come with my next run." : "No boxes yet today. Tell me what you need and it goes in the next ones."}</p>
      <div className="foot"><Button label="Ask for something" size="lg" variant="primary" width="100%" onClick={tell} /></div>
    </main>
  );
}
