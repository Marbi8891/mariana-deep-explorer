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

export default defineConfig(({ mode }) => {
  const standalone = mode === 'standalone';
  return {
    base: './',
    plugins: standalone ? [inlineEverything()] : [],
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
