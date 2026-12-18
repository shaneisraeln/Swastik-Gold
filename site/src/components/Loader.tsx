import LoaderController from "./LoaderController";

/**
 * Inline script that runs before first paint. It switches the loader on only when:
 *  - JavaScript is running (no-JS visitors see the page directly),
 *  - reduced motion is not requested,
 *  - this is the first page view of the session.
 * It also carries a fail-safe so the loader can never trap the page if the app bundle fails.
 */
export const loaderBootScript = `(function(){try{var d=document.documentElement;if(location.pathname.indexOf('/admin')===0||sessionStorage.getItem('sg_seen')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;sessionStorage.setItem('sg_seen','1');d.classList.add('sg-loading');setTimeout(function(){d.classList.remove('sg-loading','sg-loader-exit')},4500)}catch(e){}})();`;

const WORDS = ["Swastik", "Gold"];
const STEP_MS = 95; // ~1.2s for all letters, left to right

/** Full-screen brand loader (PRD §6). Rendered on the server, hidden unless the boot script enables it. */
export default function Loader() {
  let index = 0;
  return (
    <div
      className="sg-loader fixed inset-0 z-[100] cursor-pointer"
      aria-hidden
      data-loader
    >
      <div className="sg-loader-panel surface-dark absolute inset-0 flex items-center justify-center overflow-hidden">
        {/* Mobile: two lines, ~55–60% of screen height. Desktop: one line.
            Each line's box is sized to its stretched height so lines never overlap. */}
        <div className="sg-loader-word flex flex-col items-center [--s:3.2] [font-size:min(15vw,11svh)] md:flex-row md:gap-[0.3em] md:[--s:2.2] md:[font-size:min(11vw,19svh)]">
          {WORDS.map((word) => (
            <span key={word} className="flex h-[calc(1em*var(--s))] items-center">
              <span className="font-display block origin-center leading-none text-gold [transform:scaleY(var(--s))]">
                {word.split("").map((ch) => {
                  const delay = index++ * STEP_MS;
                  return (
                    <span key={`${word}-${delay}`} className="sg-loader-letter" style={{ animationDelay: `${delay}ms` }}>
                      {ch}
                    </span>
                  );
                })}
              </span>
            </span>
          ))}
        </div>
        <span className="label-caps absolute bottom-8 left-0 right-0 text-center text-[0.62rem] text-parchment/40">
          Tap to enter
        </span>
      </div>
      <LoaderController />
    </div>
  );
}
