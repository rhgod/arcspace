// Tarayıcı konsolunda çalışır (geliştirme modu). Oyun döngüsünü durdurur; bitince sayfayı yenile.
await (async () => {
  const { renderer, scene, view, picture, lights } = window.arcspace;
  const gl = renderer.getContext();
  document.querySelector('#start').click();
  await new Promise((done) => setTimeout(done, 1500));
  renderer.setAnimationLoop(null);
  renderer.info.autoReset = false;
  picture.resize(1600, 900, 1, { scale: 1, samples: 4 }); // kalite kademesinden bağımsız

  const pixel = new Uint8Array(4);
  const median = (withShadows, count = 31) => {
    const times = Array.from({ length: count }, () => {
      if (withShadows) lights.refresh();
      renderer.info.reset();
      const start = performance.now();
      picture.render(scene, view.camera);
      // Piksel okumak ekran kartının işi bitirmesini bekletir.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return performance.now() - start;
    });
    return +times.sort((a, b) => a - b)[count >> 1].toFixed(1);
  };
  median(true, 5); // ilk kareler gölgelendirici derler

  const frameMs = median(false);
  const { calls, triangles } = renderer.info.render;
  const byKind = {};
  const geometries = new Set();
  scene.traverse(({ isMesh, geometry, userData }) => {
    if (!isMesh) return;
    const corners = geometry.index?.count ?? geometry.attributes.position.count;
    const kind = userData.kind ?? 'diğer';
    byKind[kind] = (byKind[kind] ?? 0) + corners / 3;
    geometries.add(geometry);
  });
  const bytes = [...geometries]
    .flatMap(({ attributes, index }) => [...Object.values(attributes), ...(index ? [index] : [])])
    .reduce((sum, { array }) => sum + array.byteLength, 0);
  return {
    frameMs,
    shadowFrameMs: median(true),
    calls,
    triangles,
    geometryMB: +(bytes / 1e6).toFixed(1),
    topTriangles: Object.entries(byKind).sort((a, b) => b[1] - a[1]).slice(0, 6),
  };
})();
