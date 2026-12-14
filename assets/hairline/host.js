/* Hairline host for the hero: mounts the one figure into #hlStage, plays its tour once, then leaves it to the visitor's pointer. */
window.hairline = (fig) => {
  const stage = document.getElementById('hlStage');
  if (!stage || !window.HL) return;
  HL.inject(document);
  stage.setAttribute('data-hairline', fig.name);
  const svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
  const read = { textContent: '' };
  fig.mount({ stage, svg, read }, fig.range[1]);
  if (!fig.tour) return;
  let lap = null;
  const seen = new IntersectionObserver((es) => {
    if (!es[0].isIntersecting) return;
    seen.disconnect();
    setTimeout(() => { lap = HL.tour(stage, fig.tour, (i) => { if (fig.tour[i] === null && lap) { lap.stop(); lap = null; } }); }, 1200);
  });
  seen.observe(stage);
};
