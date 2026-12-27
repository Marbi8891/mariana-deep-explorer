import { defineConfig } from 'vite';

/** `--mode standalone` incrusta todo en un único HTML que se abre con doble clic, sin servidor. */
const inlineEverything = () => ({
  name: 'inline-everything',
  enforce: 'post',
  generateBundle(_, bundle) {
    const html = bundle['index.html'];
    for (const [name, file] of Object.entries(bundle)) {
      if (name.endsWith('.js')) html.source = html.source.replace(new RegExp(`<script[^>]*src="[^"]*${name}"[^>]*></script>`), '').replace('</body>', () => `<script type="module">${file.code.replace(/__VITE_PRELOAD__\w*/g, 'void 0').replaceAll('</script', '<\\/script')}</script>\n</body>`);
      else if (name.endsWith('.css')) html.source = html.source.replace(new RegExp(`<link[^>]*href="[^"]*${name}"[^>]*>`), () => `<style>${file.source}</style>`);
      else continue;
      delete bundle[name];
    }
  },
});

/** Solo se admite código propio; de fuera, la API y las imágenes de Wikipedia. Los estilos en línea los usan GSAP y el HUD. */
export const CSP = "default-src 'none'; script-src 'self'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob: https://upload.wikimedia.org; media-src 'self'; connect-src 'self' https://*.wikipedia.org; base-uri 'none'; form-action 'none'";
const securityPolicy = () => ({ name: 'security-policy', apply: 'build', transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }] });

export default defineConfig(({ mode }) => {
  const standalone = mode === 'standalone';
  return {
    base: './',
    plugins: standalone ? [inlineEverything()] : [securityPolicy()],
    build: {
      outDir: standalone ? 'dist-standalone' : 'dist',
      target: 'es2022',
      assetsInlineLimit: standalone ? 1e8 : 4096,
      cssCodeSplit: !standalone,
      chunkSizeWarningLimit: 950,
      modulePreload: standalone ? false : undefined,
      rolldownOptions: standalone ? { output: { codeSplitting: false } } : {},
    },
  };
});
