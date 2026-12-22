#!/usr/bin/env python3
"""
Gera as gravações do Piano das Boquinhas: um áudio para cada vogal e sílaba do jogo.

Por que gravações? A voz do aparelho (TTS) lê sílabas soltas de um jeito imprevisível: "pu" saía
"Pieu", o volume mudava de uma sílaba para a outra e "bô" e "bú" soavam iguais. Com um arquivo por
sílaba o som é sempre o mesmo, com o mesmo volume, em qualquer aparelho. Se um arquivo faltar, o
jogo volta a usar a voz do aparelho só para aquela sílaba.

Três fontes de som (escolha com --voz):
  humana      Gravações de uma pessoa (a melhor opção; veja "Gravações humanas" mais abaixo).
  dora        Kokoro, voz neural brasileira que roda no próprio computador (sem internet depois de
              baixar o modelo). Os fonemas são passados um a um (IPA): "pu" é sempre /pu/ e "bô"
              é sempre /bo/, sem depender de regra de leitura de nenhum aparelho.
  francisca   Microsoft Edge TTS (a mesma voz dos elogios e das instruções). Precisa de internet.
              Aqui o texto é lido pela regra da própria voz, então confira o resultado de ouvido.

Como usar (precisa do ffmpeg no PATH):
  pip install kokoro-onnx soundfile numpy pyloudnorm
  # modelos: github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
  #   kokoro-v1.0.onnx e voices-v1.0.bin
  python generate_boquinhas_sons.py --voz dora --modelo kokoro-v1.0.onnx --vozes voices-v1.0.bin

  pip install edge-tts soundfile numpy pyloudnorm
  python generate_boquinhas_sons.py --voz francisca

Gravações humanas (precisa de: pip install numpy pyloudnorm soundfile, e do ffmpeg no PATH):
  Grave do jeito mais fácil (celular ou computador; serve m4a, wav, mp3, ogg, flac...) e ponha os
  arquivos numa pasta, do jeito que saíram. O NOME do arquivo diz o que ele é:
    pa.m4a  Pó.wav  nha.mp3      um som só: a sílaba, com ou sem acento e maiúsculas
    p.m4a  nh.wav  vogais.m4a    um grupo inteiro: os 5 sons na ordem do jogo (A-E-I-O-U), com
                                 cerca de 1 segundo de pausa entre eles. Nomes dos grupos: vogais,
                                 p, b, m, n, nh, t, d, l, f, v, s, z, ch, j, lh, r_brando (ou r),
                                 rr_forte (ou rr), pr_grupo (ou pr) e br_grupo (ou br)
  python generate_boquinhas_sons.py --voz humana --pasta minhas_gravacoes
  O script acha o som em cada arquivo, tira o silêncio e o ruído das pontas, corta o ronco grave
  do microfone (o "vento" dos P, B, T, D) e iguala o volume. Só os sons que tiverem arquivo são
  trocados; os outros continuam como estão. Para achar o som, a voz precisa ser bem mais alta que o
  barulho de fundo: grave num lugar silencioso e deixe uns 0,3 segundo de silêncio antes e depois
  de cada som. Arquivo com problema (grupo com número de sons diferente de 5, arquivo com mais de um
  som, áudio vazio, barulho demais) não é gravado e aparece no fim da lista; gravação baixa, com
  ruído ou estourada é gravada, mas com aviso.

Vogais soltas (A E I O U) na voz dora: a voz neural não sustenta uma vogal sozinha (sai com cara de
outra língua), então o script mantém o tom e o volume dela e troca o "trato vocal" por um com os
formantes do português brasileiro (afinar_vogais.py explica e confere). Para gerar as vogais do jeito
antigo, sem esse ajuste, use --vogais-cruas.

Nas vozes dora e francisca o script lê as sílabas de data/boquinhasProgression.ts, grava os mp3 em
assets/sounds/boquinhas/ e reescreve components/boquinhasSons.ts (a lista que o app usa). Na voz
humana a lista não muda (as chaves são as mesmas), só os mp3. Depois é só rodar o app.
Todos os arquivos saem com o mesmo volume (-18,5 LUFS, o mesmo das vozes que já estão no app).
"""

import argparse
import asyncio
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parent
PROGRESSION = ROOT / "data" / "boquinhasProgression.ts"
OUT_DIR = ROOT / "assets" / "sounds" / "boquinhas"
MANIFEST = ROOT / "components" / "boquinhasSons.ts"

TARGET_LUFS = -18.5  # mediana das vozes que já estão no app (elogios, instruções, sílabas)
PEAK_LIMIT_DB = -1.5  # pico máximo depois de ajustar o volume
SAMPLE_RATE_OUT = 24000  # igual aos mp3 que já existem em assets/sounds/madrinha

# Consoante (como está escrita na sílaba, sem acento) → fonema (IPA)
ONSET_IPA = {
    "": "",
    "p": "p", "b": "b", "m": "m",
    "n": "n", "nh": "ɲ",
    "t": "t", "d": "d", "l": "l",
    "f": "f", "v": "v", "s": "s", "z": "z",
    "ch": "ʃ", "j": "ʒ", "lh": "ʎ",
    "r": "ɾ",   # R brando (um toque da língua)
    "rr": "x",  # R forte
    "pr": "pɾ", "br": "bɾ",
}

# Vogal da sílaba → fonema. A sílaba "Pó" tem acento no jogo, então a vogal é a aberta.
VOWEL_IPA = {"a": "a", "e": "e", "i": "i", "o": "o", "u": "u", "ê": "e", "ô": "o", "é": "ɛ", "ó": "ɔ"}
# Letras soltas (A E I O U): o nome da letra, como a voz do aparelho já falava (á, é, í, ó, ú)
LONE_VOWEL_IPA = {"a": "a", "e": "ɛ", "i": "i", "o": "ɔ", "u": "u"}

# Mesmo texto que ttsTextFor (components/mouthPoses.ts) manda para a voz do aparelho
STRESSED = {"a": "á", "e": "ê", "i": "í", "o": "ô", "u": "ú"}
LONE_TEXT = {"a": "á", "e": "é", "i": "í", "o": "ó", "u": "ú"}


def fold(text: str) -> str:
    """Minúsculas e sem acento: 'Pó' → 'po'. É o nome do arquivo e a chave que o jogo usa."""
    decomposed = unicodedata.normalize("NFD", text.strip().lower())
    return "".join(c for c in decomposed if not unicodedata.combining(c))


def read_labels() -> list[str]:
    """Todas as sílabas e vogais do jogo, sem repetir, na ordem em que aparecem."""
    source = PROGRESSION.read_text(encoding="utf-8")
    labels: list[str] = []
    for block in re.findall(r"syllables:\s*\[([^\]]*)\]", source):
        for single, double in re.findall(r"'([^']+)'|\"([^\"]+)\"", block):
            label = single or double
            if label not in labels:
                labels.append(label)
    if not labels:
        sys.exit(f"Não achei nenhuma sílaba em {PROGRESSION}")
    keys: dict[str, str] = {}
    for label in labels:
        key = fold(label)
        if key in keys and keys[key] != label:
            sys.exit(f"'{label}' e '{keys[key]}' dariam o mesmo arquivo ({key}.mp3)")
        keys[key] = label
    return labels


def read_families() -> list[tuple[str, list[str]]]:
    """Os grupos de sons na ordem do jogo: [('vogais_base', ['A', 'E', ...]), ('p', ['Pa', 'Pe', ...]), ...]."""
    source = PROGRESSION.read_text(encoding="utf-8")
    families = []
    for family_id, block in re.findall(r"id:\s*['\"](\w+)['\"]\s*,\s*name:.*?syllables:\s*\[([^\]]*)\]", source, re.S):
        families.append((family_id, [a or b for a, b in re.findall(r"'([^']+)'|\"([^\"]+)\"", block)]))
    if not families:
        sys.exit(f"Não achei nenhum grupo de sons em {PROGRESSION}")
    return families


def phonemes_for(label: str) -> str:
    """Fonemas (IPA) da sílaba, com a vogal tônica e um pouco alongada: Bu → 'bˈuː'."""
    lower = label.strip().lower()
    if len(lower) == 1:
        return "ˈ" + LONE_VOWEL_IPA[lower] + "ː"
    onset = fold(lower)[:-1]
    if onset not in ONSET_IPA:
        sys.exit(f"Consoante sem fonema definido: '{onset}' (sílaba {label}). Acrescente em ONSET_IPA.")
    return ONSET_IPA[onset] + "ˈ" + VOWEL_IPA[lower[-1]] + "ː"


def text_for(label: str) -> str:
    """Texto para a voz Francisca (igual ao ttsTextFor do app): Pu → 'pú'."""
    lower = label.strip().lower()
    if len(lower) == 1:
        return LONE_TEXT[lower]
    return lower[:-1] + STRESSED.get(lower[-1], lower[-1])


# ── Vozes ────────────────────────────────────────────────────────────────────


def make_dora(model: str, voices: str, speed: float, tune_vowels: bool = True):
    from kokoro_onnx import Kokoro

    kokoro = Kokoro(model, voices)

    def synth(label: str):
        samples, rate = kokoro.create(
            phonemes_for(label), voice="pf_dora", speed=speed, lang="pt-br", is_phonemes=True, trim=True
        )
        if tune_vowels and len(label.strip()) == 1:
            # Vogal solta: a voz neural sai com os formantes andando e o U/I fora do lugar (soa como outra
            # língua). Mantém o tom e o volume dela e troca só o trato vocal (afinar_vogais.py).
            from afinar_vogais import afinar_vogal

            samples = afinar_vogal(label, samples, rate)
        return samples, rate

    return synth


def make_francisca():
    import edge_tts
    import soundfile

    def synth(label: str):
        with tempfile.TemporaryDirectory() as tmp:
            mp3, wav = pathlib.Path(tmp) / "voz.mp3", pathlib.Path(tmp) / "voz.wav"
            asyncio.run(edge_tts.Communicate(text_for(label), "pt-BR-FranciscaNeural", rate="-25%").save(str(mp3)))
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3), "-ac", "1", str(wav)], check=True)
            samples, rate = soundfile.read(str(wav), dtype="float32")
        return samples, rate

    return synth


# ── Acabamento: pontas, volume, mp3 ──────────────────────────────────────────


def finish(samples, rate):
    """Tira o silêncio das pontas, suaviza o começo e o fim e ajusta o volume."""
    import numpy as np
    import pyloudnorm

    x = np.asarray(samples, dtype="float64")
    if x.ndim > 1:
        x = x.mean(axis=1)

    # silêncio das pontas (abaixo de -45 dB do pico): 15 ms antes do som e 60 ms depois dele.
    # O fim do áudio gerado pode parar de repente, então o som termina num fade-out (sem estalo)
    # e o silêncio vem depois.
    loud = np.where(np.abs(x) > np.abs(x).max() * 10 ** (-45 / 20))[0]
    start = max(0, loud[0] - int(0.015 * rate))
    x = x[start:loud[-1] + 1].copy()
    fade_in, fade_out = int(0.004 * rate), int(0.050 * rate)
    x[:fade_in] *= np.linspace(0, 1, fade_in)
    x[-fade_out:] *= np.linspace(1, 0, fade_out)
    x = np.concatenate([x, np.zeros(int(0.060 * rate))])

    # o medidor de volume precisa de pelo menos 0,4 s: completa com silêncio (não conta na medida)
    padded = np.concatenate([x, np.zeros(max(0, int(0.6 * rate) - len(x)))])
    measured = pyloudnorm.Meter(rate).integrated_loudness(padded)
    x = x * 10 ** ((TARGET_LUFS - measured) / 20)

    # se algum pico passar do limite, segura com uma curva suave em vez de cortar seco
    ceiling = 10 ** (PEAK_LIMIT_DB / 20)
    peak = np.abs(x).max()
    if peak > ceiling:
        x = ceiling * np.tanh(x / ceiling)
    return x, measured


def write_mp3(samples, rate, path: pathlib.Path):
    import soundfile

    with tempfile.TemporaryDirectory() as tmp:
        wav = pathlib.Path(tmp) / "voz.wav"
        soundfile.write(str(wav), samples, rate, subtype="PCM_16")
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error", "-i", str(wav),
                "-ac", "1", "-ar", str(SAMPLE_RATE_OUT), "-codec:a", "libmp3lame", "-b:a", "64k", str(path),
            ],
            check=True,
        )


def write_manifest(keys: list[str]):
    lines = [
        "// GERADO por generate_boquinhas_sons.py. Não edite à mão: rode o script de novo.",
        "//",
        "// Uma gravação por vogal/sílaba do Piano das Boquinhas. A chave é a sílaba sem acento e em",
        "// minúsculas ('Pó' → 'po'), a mesma que o jogo usa para procurar o som (soundKeyFor).",
        "",
        "export const BOQUINHAS_SONS: Record<string, any> = {",
    ]
    lines += [f"  '{key}': require('../assets/sounds/boquinhas/{key}.mp3')," for key in keys]
    lines += ["};", ""]
    MANIFEST.write_text("\n".join(lines), encoding="utf-8")


# ── Gravações humanas ────────────────────────────────────────────────────────
#
# Quem grava entrega os arquivos como saíram do celular ou do computador. Aqui o script acha o som
# dentro de cada arquivo, tira o silêncio e o ruído das pontas e iguala o volume com o resto do
# app. O timbre e o jeito de falar ficam como a pessoa gravou.

AUDIO_EXTENSIONS = {
    ".wav", ".mp3", ".m4a", ".aac", ".ogg", ".oga", ".opus", ".flac", ".aif", ".aiff", ".caf",
    ".wma", ".3gp", ".amr", ".webm", ".mp4",
}
HIGHPASS_HZ = 70  # corta o ronco e o "vento" do microfone nos P, B, T, D (abaixo da voz)
MIN_SOUND_S = 0.12  # trecho mais curto que isso é estalo ou respiração, não é um som
GAP_SINGLE_S = 0.15  # num arquivo de um som, pausa maior que isso separa um trecho do outro
GAP_GROUP_S = 0.30  # num take de grupo, os sons precisam de pausa maior que isso entre eles
MARGIN_SINGLE_DB = 12  # arquivo de um som: só conta o que está até 12 dB abaixo do pico do arquivo
MARGIN_GROUP_DB = 20  # take de grupo: um som pode sair mais baixo que o outro, então a margem é maior
# Nomes de grupo mais curtos que o id do grupo no jogo (os outros ids valem como estão: p, b, nh...)
GROUP_ALIASES = {
    "vogais": "vogais_base", "aeiou": "vogais_base", "r": "r_brando", "rr": "rr_forte",
    "pr": "pr_grupo", "br": "br_grupo", "rbrando": "r_brando", "rrforte": "rr_forte",
}


def scan_folder(folder: pathlib.Path) -> list[pathlib.Path]:
    """Arquivos de áudio da pasta e das subpastas, sem os arquivos escondidos que o Mac põe nos .zip."""
    found = []
    for path in sorted(folder.rglob("*")):
        parts = path.relative_to(folder).parts
        hidden = any(part.startswith(".") or part == "__MACOSX" for part in parts)
        if path.is_file() and not hidden and path.suffix.lower() in AUDIO_EXTENSIONS:
            found.append(path)
    return found


def name_key(path: pathlib.Path) -> str:
    """Nome do arquivo → chave: 'Pó.m4a' → 'po'; 'Família do NH.wav' → 'nh'."""
    name = re.sub(r"[\s\-]+", "_", fold(path.stem))
    return re.sub(r"^(familia_do_|familia_da_|familia_|encontro_)", "", name)


def load_audio(path: pathlib.Path):
    """Lê qualquer áudio (pelo ffmpeg) como mono, 24 kHz, já sem o ronco grave."""
    import numpy as np

    done = subprocess.run(
        [
            "ffmpeg", "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", str(SAMPLE_RATE_OUT),
            "-af", f"highpass=f={HIGHPASS_HZ}", "-f", "f32le", "-",
        ],
        capture_output=True,
    )
    if done.returncode != 0 or len(done.stdout) < 4 * SAMPLE_RATE_OUT // 10:
        detail = done.stderr.decode(errors="replace").strip().splitlines()
        raise ValueError("não consegui ler o áudio" + (f" ({detail[-1]})" if detail else " (vazio ou curto demais)"))
    return np.frombuffer(done.stdout, dtype="<f4").astype("float64")


def envelope_db(x, rate, window_s=0.020, hop_s=0.005):
    """Volume ao longo do tempo: um valor (em dB) a cada 5 ms, medido numa janela de 20 ms."""
    import numpy as np

    win, hop = int(window_s * rate), int(hop_s * rate)
    if len(x) < win:
        x = np.concatenate([x, np.zeros(win - len(x))])
    cumulative = np.concatenate([[0.0], np.cumsum(x * x)])
    starts = np.arange(0, len(x) - win + 1, hop)
    return 10 * np.log10((cumulative[starts + win] - cumulative[starts]) / win + 1e-12), hop, win


def find_sounds(x, rate, gap_s, margin_db):
    """
    Acha os sons dentro do áudio: devolve ([(início, fim, pico em dB, energia)], qualidade), com
    início e fim em amostras. O que conta como "tem som" acompanha o ruído da própria gravação:
    margin_db é até quantos dB abaixo do som mais forte do arquivo um som ainda conta.
    """
    import numpy as np

    env, hop, win = envelope_db(x, rate)
    peak, floor = float(env.max()), float(np.percentile(env, 10))
    if peak < -60:
        raise ValueError("quase só silêncio (gravação baixa demais)")
    if peak - floor < margin_db + 4:
        raise ValueError(
            f"não achei onde o som começa e termina: ruído de fundo alto demais (som/ruído {peak - floor:.0f} dB, "
            f"o mínimo aqui é {margin_db + 4} dB) ou sem silêncio antes e depois do som. Grave num lugar mais "
            "silencioso e deixe uns 0,3 segundo de silêncio nas pontas"
        )
    high = min(max(floor + 14, peak - 26), peak - margin_db)  # acima disso é um som
    low = min(max(floor + 8, peak - 45), high - 4)  # até aqui o som se estende (começo e fim suaves)
    quality = {"snr": peak - floor, "peak_db": peak, "clipped": int((np.abs(x) >= 0.99).sum()) >= 4}

    frame_s = hop / rate
    above = np.concatenate([[False], env > high, [False]])
    edges = np.flatnonzero(above[1:] != above[:-1])
    runs: list[list[int]] = []
    for a, b in zip(edges[::2], edges[1::2]):
        if runs and (a - runs[-1][1]) * frame_s <= gap_s:
            runs[-1][1] = int(b)
        else:
            runs.append([int(a), int(b)])
    runs = [r for r in runs if (r[1] - r[0]) * frame_s >= MIN_SOUND_S]

    power = 10 ** (env / 10)
    spans = []
    for i, (a, b) in enumerate(runs):
        left = (runs[i - 1][1] + a) // 2 if i else 0
        right = (b + runs[i + 1][0]) // 2 if i + 1 < len(runs) else len(env)
        core_a, core_b = a, b
        while a > max(left, core_a - int(0.10 / frame_s)) and env[a - 1] > low:
            a -= 1
        while b < min(right, core_b + int(0.15 / frame_s)) and env[b] > low:
            b += 1
        start = max(0, a * hop - int(0.010 * rate))
        end = min(len(x), (b - 1) * hop + win + int(0.040 * rate))
        spans.append((start, end, float(env[core_a:core_b].max()), float(power[core_a:core_b].sum())))
    return spans, quality


def pick_single(spans):
    """Num arquivo de um som só vale o trecho mais forte; se houver outro parecido, não dá para saber qual."""
    if not spans:
        raise ValueError("não achei nenhum som (muito baixo, muito curto ou só ruído)")
    main = max(spans, key=lambda s: s[3])
    twins = [s for s in spans if s is not main and s[2] >= main[2] - 15]
    if twins:
        raise ValueError(
            f"tem {len(twins) + 1} sons neste arquivo, e cada arquivo vale por uma sílaba. Corte o som certo "
            "ou use o nome do grupo (ex.: p.m4a) para um take com os 5 sons"
        )
    return main


def quality_warnings(quality: dict) -> list[str]:
    warnings = []
    if quality["clipped"]:
        warnings.append("o volume estourou na gravação (som distorcido): grave de novo, mais longe do microfone")
    if quality["snr"] < 22:
        warnings.append(f"muito ruído de fundo (som/ruído {quality['snr']:.0f} dB): grave num lugar mais silencioso")
    if quality["peak_db"] < -40:
        warnings.append("gravação muito baixa: chegue mais perto do microfone")
    return warnings


def analyze(path: pathlib.Path, gap_s: float, margin_db: float):
    audio = load_audio(path)
    spans, quality = find_sounds(audio, SAMPLE_RATE_OUT, gap_s, margin_db)
    return audio, spans, quality


def run_human(folder: pathlib.Path, only: list[str] | None) -> int:
    """Troca os mp3 pelos sons gravados na pasta. Devolve 0 se tudo deu certo e 1 se algum arquivo deu problema."""
    if not folder.is_dir():
        sys.exit(f"Pasta não encontrada: {folder}")
    if not shutil.which("ffmpeg"):
        sys.exit("Não achei o ffmpeg. Instale e deixe no PATH: é ele que lê e grava os áudios.")
    labels = read_labels()
    families = read_families()
    if {fold(l) for l in labels} != {fold(l) for _, group in families for l in group}:
        sys.exit("Os grupos de data/boquinhasProgression.ts não batem com a lista de sílabas. Confira o arquivo.")
    label_of = {fold(l): l for l in labels}
    group_keys = {gid: [fold(l) for l in group] for gid, group in families}
    group_of = {fold(gid): gid for gid in group_keys}
    group_of.update({alias: gid for alias, gid in GROUP_ALIASES.items() if gid in group_keys})
    wanted = {fold(s) for s in only} if only else None

    singles: dict[str, pathlib.Path] = {}
    groups: dict[str, pathlib.Path] = {}
    unknown: list[pathlib.Path] = []
    for path in scan_folder(folder):
        name = name_key(path)
        if name in label_of:
            bucket, target = singles, name
        elif name in group_of:
            bucket, target = groups, group_of[name]
        else:
            unknown.append(path)
            continue
        if target in bucket:
            sys.exit(f"Tem dois arquivos para '{name}': {bucket[target].name} e {path.name}. Deixe só um.")
        bucket[target] = path

    problems: list[str] = []
    ready: dict[str, tuple] = {}  # chave → (trecho do áudio, de qual arquivo, qualidade)

    for key, path in singles.items():
        if wanted and key not in wanted:
            continue
        try:
            audio, spans, quality = analyze(path, GAP_SINGLE_S, MARGIN_SINGLE_DB)
            start, end, *_ = pick_single(spans)
        except ValueError as err:
            problems.append(f"{path.name}: {err}")
            continue
        ready[key] = (audio[start:end], path.name, quality)

    for gid, path in groups.items():
        keys = group_keys[gid]
        if wanted and not wanted & set(keys):
            continue
        try:
            audio, spans, quality = analyze(path, GAP_GROUP_S, MARGIN_GROUP_DB)
        except ValueError as err:
            problems.append(f"{path.name}: {err}")
            continue
        if len(spans) != len(keys):
            lengths = ", ".join(f"{(end - start) / SAMPLE_RATE_OUT:.1f} s" for start, end, *_ in spans) or "nenhum"
            problems.append(
                f"{path.name}: achei {len(spans)} sons e eram esperados {len(keys)} ({' '.join(keys)}). "
                f"Duração dos trechos: {lengths}. Deixe cerca de 1 segundo de pausa entre os sons, "
                "ou mande um arquivo por som."
            )
            continue
        for number, (key, (start, end, *_)) in enumerate(zip(keys, spans), 1):
            if key not in ready and not (wanted and key not in wanted):
                ready[key] = (audio[start:end], f"{path.name} ({number}º)", quality)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"Gravações humanas de {folder}:")
    for label in labels:
        key = fold(label)
        if key not in ready:
            continue
        clip, source, quality = ready[key]
        samples, measured = finish(clip, SAMPLE_RATE_OUT)
        write_mp3(samples, SAMPLE_RATE_OUT, OUT_DIR / f"{key}.mp3")
        print(
            f"  {label:<4} ← {source:<22} {len(samples) / SAMPLE_RATE_OUT:4.2f} s · "
            f"volume {measured:5.1f} → {TARGET_LUFS} LUFS · som/ruído {quality['snr']:.0f} dB"
        )
        for warning in quality_warnings(quality):
            print(f"       ⚠ {warning}")

    print(f"\nTrocados: {len(ready)} de {len(labels)} sons.")
    left = [label for label in labels if fold(label) not in ready]
    if left and not wanted:
        print(f"Sem gravação nesta pasta (continuam como estão): {' '.join(left)}")
    if unknown:
        print("Arquivos que não reconheci (o nome precisa ser a sílaba ou o grupo): " + ", ".join(p.name for p in unknown))
    for problem in problems:
        print(f"✗ {problem}")
    return 1 if problems or unknown else 0


def main():
    parser = argparse.ArgumentParser(description="Gera as gravações do Piano das Boquinhas.")
    parser.add_argument("--voz", choices=["humana", "dora", "francisca"], required=True)
    parser.add_argument("--pasta", help="pasta com os arquivos gravados (só para --voz humana)")
    parser.add_argument("--modelo", default="kokoro-v1.0.onnx", help="arquivo do modelo Kokoro (só para --voz dora)")
    parser.add_argument("--vozes", default="voices-v1.0.bin", help="arquivo de vozes do Kokoro (só para --voz dora)")
    parser.add_argument("--velocidade", type=float, default=0.75, help="velocidade da voz Dora (menor = mais devagar)")
    parser.add_argument("--so", nargs="*", help="gera só estas sílabas (ex.: --so Bu Pu); o resto fica como está")
    parser.add_argument("--vogais-cruas", action="store_true", help="voz dora: não afina as vogais soltas (A E I O U)")
    args = parser.parse_args()

    if args.voz == "humana":
        if not args.pasta:
            parser.error("--voz humana precisa de --pasta com os arquivos gravados")
        sys.exit(run_human(pathlib.Path(args.pasta).expanduser(), args.so))

    labels = read_labels()
    todo = [l for l in labels if not args.so or fold(l) in {fold(s) for s in args.so}]
    synth = (
        make_dora(args.modelo, args.vozes, args.velocidade, tune_vowels=not args.vogais_cruas)
        if args.voz == "dora"
        else make_francisca()
    )

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"Gerando {len(todo)} de {len(labels)} sons com a voz {args.voz}...")
    for label in todo:
        samples, rate = synth(label)
        samples, measured = finish(samples, rate)
        write_mp3(samples, rate, OUT_DIR / f"{fold(label)}.mp3")
        print(f"  {label:<4} → {fold(label)}.mp3  (volume original {measured:5.1f} LUFS, agora {TARGET_LUFS})")
        if args.voz == "dora" and len(label.strip()) == 1 and not args.vogais_cruas:
            from afinar_vogais import check_formants

            got, want, warnings = check_formants(label, samples, rate)
            print(f"       formantes F1/F2/F3: {got[0]:.0f}/{got[1]:.0f}/{got[2]:.0f} Hz (referência {want[0]}/{want[1]}/{want[2]})")
            for warning in warnings:
                print(f"       ATENÇÃO: {warning}")

    keys = [fold(l) for l in labels]
    missing = [k for k in keys if not (OUT_DIR / f"{k}.mp3").exists()]
    if missing:
        sys.exit(f"Faltam arquivos para: {', '.join(missing)}. Rode sem --so para gerar todos.")
    write_manifest(keys)
    print(f"Pronto: {len(keys)} gravações em {OUT_DIR.relative_to(ROOT)} e lista em {MANIFEST.relative_to(ROOT)}.")


if __name__ == "__main__":
    main()
