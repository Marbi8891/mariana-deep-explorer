"""Graba la narración con Kokoro (Apache 2.0). Uso: python record.py lines.json CARPETA_MODELO ../../src/assets/voice"""
import json
import pathlib
import re
import subprocess
import sys

import numpy as np
import sherpa_onnx as so

# speaker: voz de Kokoro. speed: velocidad. deepen: <1 baja el tono y alarga. gap: silencio entre frases, en segundos
VOICES = {
    "capitan": {"speaker": 29, "speed": 0.98, "deepen": 0.88, "gap": 0.75, "tone": "bass=g=3:f=140,treble=g=-2:f=6500,"},
    "dora": {"speaker": 28, "speed": 0.96, "deepen": 1, "gap": 0.3, "tone": ""},
}
# Nombres que el conversor fonético leería mal
SAY = {
    "Hirondellea gigas": "Irondelea jigas", "Benthodytes": "Bentodítes", "Crossota": "Crosóta", "NOAA": "Noa",
}

lines, model, out = json.load(open(sys.argv[1], encoding="utf8")), sys.argv[2], pathlib.Path(sys.argv[3])
kokoro = so.OfflineTtsKokoroModelConfig(model=f"{model}/model.onnx", voices=f"{model}/voices.bin", tokens=f"{model}/tokens.txt", data_dir=f"{model}/espeak-ng-data", lang="es")
tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=kokoro, num_threads=2)))

for voice, v in VOICES.items():
    (out / voice).mkdir(parents=True, exist_ok=True)
    for name, text in lines.items():
        for written, spoken in SAY.items():
            text = text.replace(written, spoken)
        parts = []
        for sentence in re.split(r"(?<=[.?:]) ", text):
            audio = tts.generate(sentence, sid=v["speaker"], speed=v["speed"])
            samples = np.asarray(audio.samples, dtype=np.float32)
            loud = np.flatnonzero(np.abs(samples) > 0.01)
            parts += [samples[max(0, loud[0] - 700):loud[-1] + 2400], np.zeros(int(v["gap"] * v["deepen"] * audio.sample_rate), np.float32)]
        rate = round(audio.sample_rate * v["deepen"])
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-",
                        "-af", f"highpass=f=55,{v['tone']}loudnorm=I=-18:TP=-2:LRA=9", "-ar", "24000", "-b:a", "40k", str(out / voice / f"{name}.mp3")], input=np.concatenate(parts[:-1]).tobytes(), check=True)
