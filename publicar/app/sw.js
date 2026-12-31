/* VERBUM web: permite abrir sem internet depois da primeira visita.
   Páginas: rede primeiro. Arquivos com código no nome (nunca mudam): guardados na primeira vez. */
const CACHE = 'verbum-327ade519e60';
const ARQUIVOS = ["/app/_expo/static/js/web/%5Bbook%5D-f1a31016baf5e1647ee912d80ea22219.js","/app/_expo/static/js/web/%5Bchapter%5D-39952a73351b9204c5dfe0e3e630a9f2.js","/app/_expo/static/js/web/%5Bdate%5D-b5ebb960784baaa979e2f7ba233ac14a.js","/app/_expo/static/js/web/%5Bday%5D-51aa30f27d39ed2e53c722471281a0d1.js","/app/_expo/static/js/web/%5Bid%5D-4857c37177c66fde93f6b1619f26b4ac.js","/app/_expo/static/js/web/%5Bid%5D-64c973caf50e64a8b70d9d0ef57ba97c.js","/app/_expo/static/js/web/%5Bid%5D-84bdce74a370ca89b3c47ef1c6e13881.js","/app/_expo/static/js/web/%5Bid%5D-c989a97d59088854ef68508e89443c6c.js","/app/_expo/static/js/web/%5Bslug%5D-ac06b3ad0642a252a500e4c1c56551f2.js","/app/_expo/static/js/web/%5Bstep%5D-f60afeb52d6eb823de97ee0d3a864966.js","/app/_expo/static/js/web/+not-found-6e23bca35a9d172acd4d5bc6fbfa14a7.js","/app/_expo/static/js/web/__common-74c43c8e6b326e7ec5701d4d5a81ecf7.js","/app/_expo/static/js/web/__expo-metro-runtime-b6df207378fad70f7d5676de945fdb11.js","/app/_expo/static/js/web/_layout-c9d36b147348667c66a906acb1f96583.js","/app/_expo/static/js/web/_layout-df01368d7acf88508b1c63c93e16ab78.js","/app/_expo/static/js/web/_layout-e2b4cdf400c397acf9bae19517b63378.js","/app/_expo/static/js/web/anotacoes-3dedf7dffa54a5f93c7860461e79e6bb.js","/app/_expo/static/js/web/aparencia-819f1b057b15a352b7411cf6ce04ea4a.js","/app/_expo/static/js/web/biblia-d8d5492cb41e26aa20c62cee1523625a.js","/app/_expo/static/js/web/busca-4a7c2e565db8efeb8ea8ea32b53a7a06.js","/app/_expo/static/js/web/caminhada-7f02a570d4165c9e522ff098c52037d7.js","/app/_expo/static/js/web/caminhada-biblia-0a0f0b938274700ae878eb93ebc5b28f.js","/app/_expo/static/js/web/caminhada-historico-e22697c2c3da92a8be9eac70cea1ef3b.js","/app/_expo/static/js/web/diario-906bddfb5402630aba7d8eb75488d642.js","/app/_expo/static/js/web/editar-13b026724c0674911d52123f03ddde69.js","/app/_expo/static/js/web/entrar-c49d60d6897588cbe25467c9cbbc0bc7.js","/app/_expo/static/js/web/entry-6f616fca35006900685a12714056e427.js","/app/_expo/static/js/web/explorar-93ebc228c74a63c4f22883dee03f9fec.js","/app/_expo/static/js/web/favoritos-f1edd8cfa71b250858aae57cda034a1c.js","/app/_expo/static/js/web/grifos-3f9c621fa9ab9eb04b20ebccff5ae119.js","/app/_expo/static/js/web/index-0fad97e3f213a814d0fea3d742fb776f.js","/app/_expo/static/js/web/index-729de3c19e3283d79e1315a8682f6e90.js","/app/_expo/static/js/web/leitura-37bb08f31646625e55838bb7a11c3464.js","/app/_expo/static/js/web/lumi-0c6679fcfd3263a82efce27bc26a2716.js","/app/_expo/static/js/web/notificacoes-782331859868519a4b7f039122ea42df.js","/app/_expo/static/js/web/notificacoes-e87e6260c1bc19f94ce71d4a2c58dfdc.js","/app/_expo/static/js/web/novo-882c05cb62683f84e8072fd3a05b925b.js","/app/_expo/static/js/web/perfil-f455f21e5c884d9f95529eb953ecc095.js","/app/_expo/static/js/web/salvos-d9b69caf06659e84d544c9c655876d3c.js","/app/_expo/static/js/web/sobre-2234b424adc3428d552cd34b9576bfbf.js","/app/_expo/static/js/web/worker-3d5e473bff6497013efc60bc946bfec6.js","/app/assets/assets/db/bible-blivre-2018.ecb7fa759fdaa26223783fc658ee838e.db","/app/assets/assets/images/capas/aves.2580960bbb57f3ccfc6403acc589708d.webp","/app/assets/assets/images/capas/caminho.c2b657ae27c777bc509eab4b4fa22047.webp","/app/assets/assets/images/capas/emaus.3f659057b2d42c147f43ad3753a83b51.webp","/app/assets/assets/images/capas/lamparina.e3c53215a83157557de35bffe110c420.webp","/app/assets/assets/images/capas/livro.3e77a2028d10501042b23fb5642903af.webp","/app/assets/assets/images/capas/oliveira.560404d111868a962cdd974ea2998a63.webp","/app/assets/assets/images/capas/ovelhas.7841c587b83b24f3b47624b028147ff7.webp","/app/assets/assets/images/capas/porta.edcffc5713e264e7319ee8bdf732312e.webp","/app/assets/assets/images/capas/sepulcro.6cd35efc6f49a6ab5d0ad830df16dc2c.webp","/app/assets/assets/images/capas/trigo.b493c40e9d2d07c84c1b2135e75a9639.webp","/app/assets/assets/images/capas/videira.ee60a6b149f5c19e833ac1aa40ef2f0b.webp","/app/assets/assets/images/lumi/lumi-anotacoes.eb321ed937724a98ba41794711c3261e.png","/app/assets/assets/images/lumi/lumi-diario.e7159cd493edd06c858b01b20887dc24.png","/app/assets/assets/images/lumi/lumi-favoritos.cd060be6b2b2a4ef9333d8a1ea5d854d.png","/app/assets/assets/images/lumi/lumi-grifos.c1676291d327edd103d9d449ee1c9544.png","/app/assets/node_modules/@expo-google-fonts/source-serif-4/400Regular/SourceSerif4_400Regular.51bcc32f12d9376297dfa81f0c5b132c.ttf","/app/assets/node_modules/@expo-google-fonts/source-serif-4/400Regular_Italic/SourceSerif4_400Regular_Italic.70a887a4d03b3efa0f22cfcd454bc0d8.ttf","/app/assets/node_modules/@expo-google-fonts/source-serif-4/600SemiBold/SourceSerif4_600SemiBold.9e94ac7021cb903bce97849bf7d15de2.ttf","/app/assets/node_modules/@expo-google-fonts/source-serif-4/700Bold/SourceSerif4_700Bold.f8e4f660480af96f48eea1860bdfcc50.ttf","/app/assets/node_modules/expo-router/assets/arrow_down.017bc6ba3fc25503e5eb5e53826d48a8.png","/app/assets/node_modules/expo-router/assets/error.d1ea1496f9057eb392d5bbf3732a61b7.png","/app/assets/node_modules/expo-router/assets/file.19eeb73b9593a38f8e9f418337fc7d10.png","/app/assets/node_modules/expo-router/assets/forward.d8b800c443b8972542883e0b9de2bdc6.png","/app/assets/node_modules/expo-router/assets/pkg.ab19f4cbc543357183a20571f68380a3.png","/app/assets/node_modules/expo-router/assets/react-navigation/elements/back-icon-mask.0a328cd9c1afd0afe8e3b1ec5165b1b4.png","/app/assets/node_modules/expo-router/assets/react-navigation/elements/back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png","/app/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55.png","/app/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@2x.png","/app/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@3x.png","/app/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@4x.png","/app/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7.png","/app/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@2x.png","/app/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@3x.png","/app/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@4x.png","/app/assets/node_modules/expo-router/assets/react-navigation/elements/search-icon.286d67d3f74808a60a78d3ebf1a5fb57.png","/app/assets/node_modules/expo-router/assets/sitemap.412dd9275b6b48ad28f5e3d81bb1f626.png","/app/assets/node_modules/expo-router/assets/unmatched.20e71bdf79e3a97bf55fd9e164041578.png","/app/assets/node_modules/expo-sqlite/web/wa-sqlite/wa-sqlite.5e61fe84c4a4f49e0b1a33661b45c791.wasm"];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(['/app/', ...ARQUIVOS]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('verbum-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname === '/app/retorno.html') return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('/app/')));
    return;
  }
  if (!url.pathname.startsWith('/app/_expo/') && !url.pathname.startsWith('/app/assets/')) return;
  e.respondWith(
    caches.match(e.request).then(
      (hit) =>
        hit ||
        fetch(e.request).then((r) => {
          if (r.ok) {
            const copia = r.clone();
            e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copia)));
          }
          return r;
        }),
    ),
  );
});
