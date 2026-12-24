/** Marks a mouse event that was passed on from the page around the frame. Somebody did move it, although the browser does not vouch for that here. */
export const RELAYED = 7;

/** Moves the pointer in here to where it is over the frame. The engine listens on the window. */
export function pointAt({ x, y, press }: { x: number; y: number; press?: boolean }) {
  const send = (sign: string) => window.dispatchEvent(new MouseEvent(sign, { clientX: x * innerWidth, clientY: y * innerHeight, detail: RELAYED }));
  send("mousemove");
  if (!press) return;
  send("mousedown");
  send("mouseup");
}
