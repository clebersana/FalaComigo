#!/usr/bin/env python3
"""
Afina as vogais soltas do Piano das Boquinhas (A, E, I, O, U) geradas pela voz neural (Kokoro).

O problema. A voz neural é boa para sílabas, mas não sustenta uma vogal sozinha. Medindo as vogais
que ela gerava (formantes = os "picos" do som que dizem qual é a vogal):
  - os formantes ficavam "andando" durante a vogal (quase um ditongo);
  - o U saía com a língua para a frente (F2 perto de 1250 Hz; o U do português fica perto de 850 Hz);
  - o I saía frouxo (F2 perto de 2260 Hz; o I do português fica perto de 2700 Hz);
  - um reconhecedor de fala (Whisper) não entendia nenhuma como A, E, I, O, U ("Indoors!", "Anus"...).
Isso soa como outra língua.

A solução. Mantém o que a voz neural faz bem (o tom, o volume, o jeito de dizer "Á!") e troca só o
"trato vocal", o filtro que dá a cor da vogal:
  1. tira o formato do som antigo (filtro LPC quadro a quadro) e fica só com a excitação, a "voz
     crua" que sai das pregas vocais;
  2. calcula a média entre períodos vizinhos do tom, o que tira o chiado e deixa só a parte da voz
     que se repete (a voz fica mais limpa, sem mudar o tom);
  3. passa essa excitação por cinco ressonadores FIXOS (F1 a F5) nos valores medidos em mulheres
     brasileiras;
  4. devolve o mesmo volume ao longo do tempo que o original tinha.

Valores de referência (vogal tônica, mulheres do português brasileiro, F1/F2/F3 em Hz):
  F1 e F2: média de Escudero, Boersma, Rauber e Bion (2009; 10 mulheres) com Rauber (2008; 6 mulheres).
  F3: Rauber (2008).
A letra E se fala "é" (/ɛ/) e a O se fala "ó" (/ɔ/), como a voz do aparelho já falava.

Resultado medido (measure_formants, no miolo da vogal): F2 e F3 dentro de ±3 % da referência e F1
dentro de ±4 % (no I o F1 aparece uns 50 Hz acima porque, com o tom perto de 200 Hz, o pico do
espectro cai na harmônica mais próxima). O reconhecedor de fala (Whisper) entende "A, E, I, O, U"
em todas as ordens e pausas testadas, onde as vogais antigas viravam "Indoors!" e "Anus".
Isso confere o som pelos números; só um ouvido de gente diz se ficou agradável.

Precisa de numpy e scipy (o pyloudnorm do gerador já puxa o scipy). Não precisa do modelo neural: ele
só gera a vogal de partida, que chega aqui como um vetor de amostras.
"""

import math

import numpy as np
from scipy import signal
from scipy.linalg import solve_toeplitz

# vogal → formantes F1..F3 (Hz) e larguras de banda B1..B3 (Hz) do trato vocal de referência
VOWELS = {
    "a": {"F": (900, 1650, 2700), "B": (80, 100, 140)},
    "e": {"F": (625, 2275, 2950), "B": (70, 100, 150)},
    "i": {"F": (305, 2690, 3250), "B": (55, 110, 170)},
    "o": {"F": (655, 1070, 2900), "B": (70, 90, 150)},
    "u": {"F": (330, 845, 2950), "B": (55, 80, 150)},
}
F4, F5 = 4050, 5000  # formantes altos: iguais para todas as vogais
B4, B5 = 180, 260

PRE_EMPHASIS = 0.97
LPC_ORDER = 26  # para 24 kHz: taxa/1000 + 2
FRAME_S, HOP_S = 0.020, 0.005
PERIOD_TAPS = (1, 2, 3, 2, 1)  # média ponderada entre 5 períodos vizinhos do tom
F0_RANGE = (100.0, 350.0)


def target_formants(letter: str) -> tuple[int, int, int]:
    """F1, F2 e F3 de referência da vogal ('a', 'e', 'i', 'o', 'u')."""
    return VOWELS[letter.strip().lower()]["F"]


# ── Análise: resíduo LPC e tom ───────────────────────────────────────────────


def _lpc(frame, order: int):
    r = np.correlate(frame, frame, mode="full")[len(frame) - 1 : len(frame) + order]
    r[0] = r[0] * 1.0001 + 1e-9
    return np.concatenate([[1.0], solve_toeplitz(r[:-1], -r[1:])])


def _residual(x, rate: int):
    """Excitação: o sinal depois de tirar o filtro LPC de cada quadro (janelas de 20 ms, passo de 5 ms)."""
    n, hop = int(rate * FRAME_S), int(rate * HOP_S)
    window = np.hanning(n)
    out = np.zeros(len(x) + n)
    norm = np.zeros(len(x) + n)
    padded = np.concatenate([np.zeros(n // 2), x, np.zeros(n)])
    for start in range(0, len(x), hop):
        frame = padded[start : start + n]
        if len(frame) < n:
            frame = np.pad(frame, (0, n - len(frame)))
        a = _lpc(frame * window, LPC_ORDER)
        out[start : start + n] += signal.lfilter(a, [1.0], frame * window) * window
        norm[start : start + n] += window * window
    return (out / np.maximum(norm, 1e-6))[n // 2 : n // 2 + len(x)]


def _pitch_track(x, rate: int):
    """
    Devolve (F0 em Hz a cada amostra, primeira e última amostra com voz). O F0 vem da autocorrelação
    do som (filtrado até ~900 Hz, onde a voz é mais regular), quadro a quadro, com preferência por um
    tom perto do quadro anterior.
    """
    low = signal.sosfiltfilt(signal.butter(4, 900, btype="low", fs=rate, output="sos"), x)
    hop, win = int(rate * HOP_S), int(rate * 0.050)
    lo, hi = int(rate / F0_RANGE[1]), int(rate / F0_RANGE[0])
    lag_axis = np.arange(lo, hi + 1)
    centers, lags, scores = [], [], []
    previous = None
    for center in range(0, len(low), hop):
        seg = low[max(0, center - win // 2) : center + win // 2]
        centers.append(center)
        if len(seg) < win // 2:
            lags.append(previous or (lo + hi) / 2), scores.append(0.0)
            continue
        seg = seg - seg.mean()
        ac = np.correlate(seg, seg, mode="full")[len(seg) - 1 :]
        if ac[0] <= 1e-12 or len(ac) <= hi + 1:
            lags.append(previous or (lo + hi) / 2), scores.append(0.0)
            continue
        ac = ac / ac[0]
        pick = ac[lo : hi + 1].copy()
        if previous is not None:  # prefere um tom perto do anterior (evita pular de oitava)
            pick = pick - 0.5 * np.abs(np.log(lag_axis / previous))
        best = int(np.argmax(pick)) + lo
        if lo < best < hi:  # interpolação parabólica do pico
            y0, y1, y2 = ac[best - 1], ac[best], ac[best + 1]
            denom = y0 - 2 * y1 + y2
            best_f = best + (max(-1.0, min(1.0, 0.5 * (y0 - y2) / denom)) if denom else 0.0)
        else:
            best_f = float(best)
        lags.append(best_f), scores.append(float(ac[best]))
        previous = best_f
    lags, scores = np.array(lags), np.array(scores)
    good = scores > 0.5  # quadros fracos (silêncio, começo e fim): usa o tom dos vizinhos
    if not good.any():
        raise ValueError("não achei o tom da vogal")
    index = np.arange(len(lags))
    voiced = (centers[int(index[good][0])], centers[int(index[good][-1])])
    lags = signal.medfilt(np.interp(index, index[good], lags[good]), 5)
    return np.interp(np.arange(len(x)), centers, rate / lags), voiced


def _average_periods(e, f0_per_sample, rate: int):
    """Média ponderada entre períodos vizinhos: o que se repete a cada volta da glote fica, o chiado diminui."""
    n = np.arange(len(e), dtype=float)
    period = rate / f0_per_sample
    taps = np.array(PERIOD_TAPS, dtype=float)
    taps /= taps.sum()
    half = len(taps) // 2
    out = np.zeros_like(e)
    for m, weight in zip(range(-half, half + 1), taps):
        out += weight * np.interp(np.clip(n + m * period, 0, len(e) - 1), n, e)
    return out


# ── Trato vocal de referência ────────────────────────────────────────────────


def _vocal_tract(letter: str, rate: int):
    spec = VOWELS[letter]
    poles = np.array([1.0])
    for freq, bandwidth in zip(list(spec["F"]) + [F4, F5], list(spec["B"]) + [B4, B5]):
        r = math.exp(-math.pi * bandwidth / rate)
        poles = np.convolve(poles, [1.0, -2 * r * math.cos(2 * math.pi * freq / rate), r * r])
    return poles


def _envelope(x, rate: int, window_s: float = 0.025):
    k = int(window_s * rate)
    return np.sqrt(np.convolve(x * x, np.ones(k) / k, mode="same") + 1e-12)


def afinar_vogal(letter: str, samples, rate: int):
    """
    Recebe a vogal solta que a voz neural gerou e devolve a mesma vogal (mesmo tom, mesmo volume ao
    longo do tempo) com o trato vocal do português brasileiro. Sem acento: 'a', 'e', 'i', 'o', 'u'.
    """
    key = letter.strip().lower()
    x = np.asarray(samples, dtype="float64")
    if x.ndim > 1:
        x = x.mean(axis=1)

    emphasized = signal.lfilter([1.0, -PRE_EMPHASIS], [1.0], x)
    excitation = _residual(emphasized, rate)
    f0, (voiced_start, voiced_end) = _pitch_track(x, rate)
    excitation = _average_periods(excitation, f0, rate)

    y = signal.lfilter([1.0], _vocal_tract(key, rate), excitation)
    y = signal.lfilter([1.0], [1.0, -PRE_EMPHASIS], y)

    gain = _envelope(x, rate) / _envelope(y, rate)  # o volume ao longo do tempo é o do original
    smooth = signal.butter(2, 25 / (rate / 2))
    y = y * signal.filtfilt(*smooth, gain)

    # a voz neural começa e termina com um sopro sem tom ("há", "ah"); a vogal fica só com a parte com voz
    y = y[max(0, voiced_start - int(0.015 * rate)) : voiced_end + int(0.030 * rate)].copy()
    fade_in, fade_out = int(0.010 * rate), int(0.040 * rate)
    y[:fade_in] *= np.linspace(0.0, 1.0, fade_in)
    y[-fade_out:] *= np.linspace(1.0, 0.0, fade_out)
    return y / (np.abs(y).max() or 1.0) * 0.8


# ── Conferência ──────────────────────────────────────────────────────────────


def check_formants(letter: str, samples, rate: int):
    """
    Mede a vogal e compara com a referência. Devolve (medidos, alvo, avisos). F2 e F3 têm de ficar a
    até 8 %; F1 a até 12 % ou 60 Hz (nas vogais fechadas o pico do F1 cai na harmônica mais próxima).
    """
    measured, target = measure_formants(samples, rate), target_formants(letter)
    warnings = []
    for name, got, want, tolerance in zip(("F1", "F2", "F3"), measured, target, (max(60.0, 0.12 * target[0]), 0.08 * target[1], 0.08 * target[2])):
        if not abs(got - want) <= tolerance:
            warnings.append(f"{name} {got:.0f} Hz (referência {want} Hz)")
    return measured, target, warnings


def measure_formants(samples, rate: int, order: int = 14):
    """
    F1, F2 e F3 (Hz) no miolo da vogal (de 30 % a 70 % dela): mediana dos picos do envelope LPC de
    quadros de 30 ms. Serve para conferir uma vogal, seja ela sintética ou gravada.
    """
    x = np.asarray(samples, dtype="float64")
    if x.ndim > 1:
        x = x.mean(axis=1)
    loud = np.where(_envelope(x, rate, 0.010) > 0.05 * _envelope(x, rate, 0.010).max())[0]
    start, end = loud[0], loud[-1]
    seg = x[int(start + 0.3 * (end - start)) : int(start + 0.7 * (end - start))]
    target_rate = 11025
    seg = signal.resample_poly(seg, target_rate, rate)
    seg = signal.lfilter([1.0, -PRE_EMPHASIS], [1.0], seg)
    n, hop = int(0.030 * target_rate), int(0.010 * target_rate)
    found = []
    for s in range(0, len(seg) - n, hop):
        frame = seg[s : s + n] * np.hamming(n)
        r = np.correlate(frame, frame, mode="full")[n - 1 : n + order]
        r[0] *= 1.0001
        a = np.concatenate([[1.0], solve_toeplitz(r[:-1], -r[1:])])
        freqs, response = signal.freqz(1, a, worN=2048, fs=target_rate)
        peaks, _ = signal.find_peaks(20 * np.log10(np.abs(response) + 1e-9))
        candidates = sorted(f for f in freqs[peaks] if 200 < f < 4200)[:3]
        found.append(candidates + [np.nan] * (3 - len(candidates)))
    return tuple(float(v) for v in np.nanmedian(np.array(found, dtype=float), axis=0))
