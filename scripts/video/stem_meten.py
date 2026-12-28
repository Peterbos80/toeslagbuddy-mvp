"""Meet een ingesproken fragment: staan alle woorden erin (Whisper) en hoe natuurlijk klinkt het (UTMOS)?"""
import difflib
import os
import re
import unicodedata
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stem_natuurlijk import mos, mos_model, uitspraak  # noqa: E402


def woorden(t):
    t = uitspraak(t.lower().replace('’', "'").replace('%', ' procent'))  # de spraakherkenner schrijft 50% voor 'vijftig procent'
    t = t.replace('punt nl', 'punt en el').replace('.nl', ' punt en el').replace('/', ' schuine streep ')
    # Accenten tellen niet mee: de spraakherkenner schrijft 'voor' voor 'vóór' en 'een' voor 'één'
    t = ''.join(c for c in unicodedata.normalize('NFD', t) if not unicodedata.combining(c))
    return re.findall(r"[a-z']+", t)


def wer(gewenst, gehoord):
    """Aandeel tekens dat anders is; los of aaneen schrijven telt zo niet als fout."""
    a, b = ''.join(woorden(gewenst)), ''.join(woorden(gehoord))
    gelijk = sum(m.size for m in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks())
    return round(1 - gelijk / max(len(a), len(b), 1), 3)


class Meter:
    def __init__(self):
        from faster_whisper import WhisperModel
        self.oor = WhisperModel('medium', device='cpu', compute_type='int8')
        self.mos = mos_model()

    def meet(self, pad, tekst):
        import librosa
        import numpy as np
        # Zelf inlezen: faster-whisper opent bestanden via PyAV, en nieuwe versies daarvan breken dat
        y, sr = librosa.load(pad, sr=16000)
        delen, _ = self.oor.transcribe(y.astype('float32'), language='nl', beam_size=5)
        gehoord = ' '.join(d.text for d in delen).strip()
        duur = len(y) / sr
        f0 = librosa.yin(y, fmin=65, fmax=400, sr=sr)
        rms = librosa.feature.rms(y=y)[0]
        stem = f0[:len(rms)][rms[:len(f0)] > np.percentile(rms, 50)]
        return {
            'wer': wer(tekst, gehoord), 'mos': mos(self.mos, pad), 'duur': round(duur, 2),
            'tempo': round(len(tekst) / max(duur, .1), 1),
            'toonhoogte': int(np.median(stem)), 'melodie': round(float(12 * np.std(np.log2(stem / np.median(stem)))), 2),
            'ruis_db': round(float(20 * np.log10((np.percentile(rms, 5) + 1e-6) / (np.percentile(rms, 95) + 1e-6))), 1),
            'gehoord': gehoord,
        }


def score(m):
    """Hoger is beter: eerst verstaanbaar, dan natuurlijk, rustig tempo en weinig ruis."""
    return (m['mos'] or 3) - 12 * m['wer'] - 0.12 * abs(m['tempo'] - 14) - max(0, m['ruis_db'] + 35) * 0.04
