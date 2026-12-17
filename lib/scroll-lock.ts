/** Pin the page while a mobile overlay is open, then restore the same scroll offset. */
export function lockPageScroll() {
  const y = window.scrollY;
  const body = document.body;
  const prev = {
    position: body.style.position,
    top: body.style.top,
    left: body.style.left,
    right: body.style.right,
    width: body.style.width,
  };
  body.style.position = "fixed";
  body.style.top = `-${y}px`;
  body.style.left = "0";
  body.style.right = "0";
  body.style.width = "100%";
  let done = false;
  return (skipRestore = false) => {
    if (done) return;
    done = true;
    body.style.position = prev.position;
    body.style.top = prev.top;
    body.style.left = prev.left;
    body.style.right = prev.right;
    body.style.width = prev.width;
    if (!skipRestore) window.scrollTo(0, y);
  };
}
