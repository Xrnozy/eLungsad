/** Start runtime-env fetch before ES modules load (classic script). */
window.__elunsadEnvFetch = fetch("/shared/js/runtime-env.js", { cache: "no-store" }).then(async (res) => {
  if (res.ok) {
    window.__elunsadRuntimeEnvText = await res.text();
  }
  return res;
});
