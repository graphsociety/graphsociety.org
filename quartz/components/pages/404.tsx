import { i18n } from "../../i18n"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"

// The Graph Society glyph, as drawn by the landing page's masthead (quartz-graphcraft Glyph).
const Glyph = () => (
  <svg class="gs-404-glyph" viewBox="5 2.5 50 80" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" stroke-width="3.1">
      <path d="M26.03 20.36A22 22 0 0 0 24.53 63.31" />
      <path d="M33.97 63.64A22 22 0 0 0 52 42H30" />
      <path d="M44 9C40 2.5 32 4 31 14L29 70C28 80 20 81.5 16 75" />
    </g>
    <g fill="currentColor">
      <circle cx="44" cy="9" r="4.4" />
      <circle cx="16" cy="75" r="4.4" />
      <circle cx="30" cy="42" r="5.2" />
    </g>
  </svg>
)

// Bundled with the site scripts rather than inlined: when the SPA router swaps the 404 into
// the current page, inline <script>s in it never run, and Go back fell through to its href.
//
// Every page that isn't a 404 records itself as the tab's last valid page (sessionStorage).
// Go back returns there, so it skips over broken links and never leaves the site; with no page
// recorded (the tab opened on the 404), its href goes home. Capture on document runs before the
// router's own click listener on window, which would otherwise navigate to the href instead.
const pageScript = `
var GS_LAST_VALID = "gs-last-valid-page";

document.addEventListener("click", function (e) {
  var back = e.target instanceof Element ? e.target.closest("[data-gs-404-back]") : null;
  if (!back) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  var last = null;
  try {
    last = sessionStorage.getItem(GS_LAST_VALID);
  } catch (err) {}
  if (!last) return;
  var url = new URL(last, window.location.href);
  if (url.origin !== window.location.origin) return;
  e.preventDefault();
  e.stopPropagation();
  if (window.spaNavigate) window.spaNavigate(url, false);
  else window.location.assign(url);
}, true);

document.addEventListener("nav", function () {
  if (!document.querySelector(".gs-404")) {
    try {
      sessionStorage.setItem(GS_LAST_VALID, window.location.href);
    } catch (err) {}
  }
});

document.addEventListener("nav", function () {
  if (!document.querySelector(".gs-404")) return;
  document.querySelectorAll("[data-gs-404-path]").forEach(function (el) {
    el.textContent = decodeURIComponent(window.location.pathname);
  });

  // Sends /Some-Note to /some-note when only the lowercase slug exists.
  if (typeof fetchData === "undefined") return;
  fetchData.then(function (index) {
    var basePath = document.body.dataset.basepath || "";
    if (basePath.length > 1 && basePath.endsWith("/")) {
      basePath = basePath.slice(0, -1);
    }
    var pathname = window.location.pathname;
    var hasBasePrefix = basePath.length > 1 && pathname.startsWith(basePath);
    if (hasBasePrefix) {
      pathname = pathname.slice(basePath.length);
    }
    if (pathname.startsWith("/")) {
      pathname = pathname.slice(1);
    }
    if (pathname.endsWith("/")) {
      pathname = pathname.slice(0, -1);
    }
    if (pathname.endsWith(".html")) {
      pathname = pathname.slice(0, -5);
    }
    if (pathname.endsWith("/index")) {
      pathname = pathname.slice(0, -6);
    }
    var lowered = pathname.toLowerCase();
    if (lowered !== pathname && index[lowered] != null) {
      var prefix = hasBasePrefix ? basePath : "";
      var target = prefix + (prefix.endsWith("/") ? "" : "/") + lowered;
      window.location.replace(target);
    }
  });
});
`

/**
 * The 404 sheet, in the landing page's language: a ledger between two rules, the glyph set in
 * a set-builder line (this path is not in the set), the article serif for the message, and
 * the mono call-to-action links. Styles live in styles/notfound.scss.
 */
const NotFound: QuartzComponent = ({ cfg, ctx }: QuartzComponentProps) => {
  const url = new URL(`https://${cfg.baseUrl ?? "example.com"}`)
  const baseDir = ctx.argv.serve ? "/" : url.pathname
  const strings = i18n(cfg.locale).pages.error

  return (
    <div class="popover-hint gs-404">
      <div class="gs-404-ledger">
        <span>Strange systems department</span>
        <span>Ref GS-0404</span>
        <span>{strings.title}</span>
      </div>

      <main class="gs-404-body">
        <p class="gs-404-formula" aria-label="gamma is not in Graph Society">
          <i class="gs-404-var" aria-hidden="true">
            γ
          </i>
          <span class="gs-404-op" aria-hidden="true">
            ∉
          </span>
          <Glyph />
        </p>
        <span class="gs-404-rule" aria-hidden="true" />
        <p class="gs-404-kicker">Error 404</p>
        <h1 class="gs-404-title">This path doesn’t compute.</h1>
        <p class="gs-404-text">{strings.notFound}</p>
        <p class="gs-404-path">
          <span>Requested</span>
          <code data-gs-404-path></code>
        </p>
        <nav class="gs-404-actions" aria-label="Ways out">
          <a href={baseDir} data-gs-404-back>
            <span aria-hidden="true">←</span> Go back
          </a>
          <a href={baseDir}>
            {strings.home} <span aria-hidden="true">→</span>
          </a>
        </nav>
      </main>

      <footer class="gs-404-footer">
        <span>GS-0404 · graphsociety.org</span>
      </footer>
    </div>
  )
}

NotFound.afterDOMLoaded = pageScript

export default (() => NotFound) satisfies QuartzComponentConstructor
