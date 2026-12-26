/* Jolly, Muse's mascot, one pose per moment. Decoration: the words say it all without it. */
import hi from "../jolly/hi.webp";
import listen from "../jolly/listen.webp";
import carry from "../jolly/carry.webp";
import shop from "../jolly/shop.webp";
import joy from "../jolly/joy.webp";
import pay from "../jolly/pay.webp";
import shrug from "../jolly/shrug.webp";
import you from "../jolly/you.webp";
const POSES = { hi, listen, carry, shop, joy, pay, shrug, you };
export const Jolly = ({ pose, className = "" }: { pose: keyof typeof POSES; className?: string }) => <img key={pose} className={`jolly jolly--${pose} ${className}`} src={POSES[pose]} alt="" draggable={false} />;
