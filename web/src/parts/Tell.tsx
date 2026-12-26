/* Ask for anything, by voice or by typing. Muse already has the profile, so "a shirt for
   Friday" is enough. It lands in the day's notes and leads the next boxes. */
import { useEffect, useState } from "react";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { TextArea } from "@astryxdesign/core/TextArea";
import { day } from "../store";
import { Hold } from "./Hold";
import { Jolly } from "./Jolly";

export function Tell({ isOpen, onClose, screen, city }: { isOpen: boolean; onClose: () => void; screen: string; city: string }) {
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  useEffect(() => { if (isOpen) setSent(false); }, [isOpen]);
  const save = (t: string) => { day.set({ notes: [...day.get().notes, { at: new Date().toISOString(), screen, text: t, city }] }); setText(""); setSent(true); };
  return (
    <BottomSheet isOpen={isOpen} onOpenChange={(o) => { if (!o) onClose(); }} label="Ask Muse" height="hug" padding={0}>
      <div className="tell">
        {sent ? (
          <>
            <Jolly pose="hi" className="tell__jolly" />
            <h2 className="h2">On my list.</h2>
            <p className="lead">I have your sizes and what you like. It leads your next boxes.</p>
            <Button label="Close" size="lg" variant="secondary" width="100%" data-sound="none" onClick={onClose} />
          </>
        ) : (
          <>
            <h2 className="h2">What do you want?</h2>
            <Hold size="small" onWords={(t) => setText((x) => (x ? `${x} ${t}` : t))} onRecorded={() => save("(voice note, listen to it)")} />
            <TextArea label="What do you want?" isLabelHidden rows={2} value={text} onChange={setText} placeholder="A shirt for Friday. More navy." width="100%" />
            <Button label="Send to Muse" size="lg" variant="primary" width="100%" isDisabled={!text.trim()} data-sound="send" onClick={() => save(text.trim())} />
          </>
        )}
      </div>
    </BottomSheet>
  );
}
