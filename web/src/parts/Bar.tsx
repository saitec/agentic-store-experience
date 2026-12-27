/* The top of a screen: back on the left, talk to Muse and you on the right. */
import { IconButton } from "@astryxdesign/core/IconButton";
import type { Go } from "../App";
import { storeName } from "../model";
import { Back, Person, Talk } from "./icons";

export function Bar({ back, tell, go }: { back?: () => void; tell?: () => void; go?: Go }) {
  return (
    <header className="bar">
      {back ? <IconButton label="Back" variant="ghost" size="sm" icon={<Back />} onClick={back} /> : <span className="bar__name">{storeName()}</span>}
      <span className="bar__gap" />
      {tell && <IconButton label="Ask Muse" variant="ghost" size="sm" icon={<Talk />} onClick={tell} />}
      {go && <IconButton label="You" variant="ghost" size="sm" icon={<Person />} onClick={() => go("you")} />}
    </header>
  );
}
