# Narración

Las locuciones están en `src/assets/voice/<expedición>/<voz>/`. Solo hay que regrabarlas si cambia un texto de `tour.js` o un `intro` de `species.js` en `src/expeditions/<expedición>/`.

```bash
pip install "sherpa-onnx<1.13" numpy     # desde la 2.0 no incluye la conversión fonética del español
# Modelo: https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2
node lines.js mar-rojo > lines.json
python record.py lines.json kokoro-multi-lang-v1_0 ../../src/assets/voice/mar-rojo
```

Necesita `ffmpeg`. Voces de Kokoro-82M, con licencia Apache 2.0: Dora (`ef_dora`) y Capitán (`em_alex` con el tono más grave, ritmo lento y pausas largas entre frases). El Capitán es un narrador inventado con aire de documental oceanográfico clásico; no imita la voz de ninguna persona real. Las pronunciaciones especiales están en `SAY`.
