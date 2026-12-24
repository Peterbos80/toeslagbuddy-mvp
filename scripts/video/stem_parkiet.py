"""Menselijke Nederlandse stem met Parkiet (github.com/pevers/parkiet).

Parkiet is een open model van 1,6 miljard parameters dat op gesproken Nederlands is
getraind. Modellicentie: RAIL-M. Die vraagt naamsvermelding (staat in /colofon/), verbiedt
het nadoen van bestaande personen en verbiedt doen alsof er een echt mens praat. Daarom:
- de vaste stem is door het model zelf verzonnen, nooit een opname van een persoon;
- bij elke video staat dat het een computerstem is.

  python stem_parkiet.py referentie --uit kandidaten --zaden 11,12,13
  python stem_parkiet.py kies --map kandidaten --naar data/video/stem
  python stem_parkiet.py spreek --teksten teksten.json --stem data/video/stem [--deel 1/4]

Elk fragment wordt teruggeluisterd (Whisper: staan alle woorden er?) en gemeten (UTMOS:
1 = robot, 5 = mens). Alleen een fragment dat woord voor woord klopt, wordt bewaard.
"""
import argparse
import difflib
import glob
import hashlib
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stem_natuurlijk import mos, mos_model, uitspraak  # noqa: E402

MODEL = 'pevers/parkiet'
SR = 44100
BEELDEN = 86  # audiobeeldjes per seconde
REFERENTIE = ('hoi, ik leg je rustig uit hoe het werkt. je hoeft niks voor te bereiden. '
              'we kijken samen waar je recht op hebt, en wat je daarna het beste kunt doen.')
MAX_WER = 0.08


def spreektekst(tekst):
    """Zoals het model het gewend is: kleine letters, cijfers als woorden."""
    t = re.sub(r'\bCAK\b', 'C A K', uitspraak(tekst).replace('’', "'"))
    t = re.sub(r'\bpunt n l\b', 'punt en el', t, flags=re.I)
    t = t.replace('zet zet pee', 'zzp')
    return re.sub(r'\s+', ' ', t).strip().lower()


def hash_van(tekst):
    return hashlib.sha256(spreektekst(tekst).encode()).hexdigest()[:12]


def woorden(t):
    t = uitspraak(t.lower().replace('’', "'"))
    t = t.replace('punt nl', 'punt en el').replace('.nl', ' punt en el').replace('/', ' schuine streep ')
    return re.findall(r"[a-zà-ÿ']+", t)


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


class Stem:
    def __init__(self):
        import torch
        from transformers import AutoProcessor, DiaForConditionalGeneration
        torch.set_num_threads(os.cpu_count() or 4)
        self.torch = torch
        self.proc = AutoProcessor.from_pretrained(MODEL)
        self.model = DiaForConditionalGeneration.from_pretrained(MODEL, torch_dtype=torch.float32).eval()

    def maak(self, tekst, uit, zaad, voorbeeld=None, temperatuur=1.3):
        """voorbeeld = (tekst, wav): spreek met dezelfde stem verder."""
        import librosa
        t = self.torch
        t.manual_seed(zaad)
        prompt = f"[S1] {voorbeeld[0] + ' ' if voorbeeld else ''}{spreektekst(tekst)}"
        extra = {}
        if voorbeeld:
            extra = {'audio': [librosa.load(voorbeeld[1], sr=SR)[0]], 'sampling_rate': SR}
        inv = self.proc(text=[prompt], padding=True, return_tensors='pt', **extra)
        lang = int((len(spreektekst(tekst)) / 11 + 2) * BEELDEN)
        with t.no_grad():
            r = self.model.generate(**inv, max_new_tokens=lang, guidance_scale=3.0, temperature=temperatuur, top_p=0.9, top_k=45)
        weg = {'audio_prompt_len': self.proc.get_audio_prompt_len(inv['decoder_attention_mask'])} if voorbeeld else {}
        ruw = uit + '.ruw.wav'
        self.proc.save_audio(self.proc.batch_decode(r, **weg), ruw)
        # Stilte aan begin en eind weg, zachte overgang, vast volume
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', ruw, '-af',
                        'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,'
                        'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse,'
                        'highpass=f=70,loudnorm=I=-17:TP=-1.5:LRA=9', '-ar', '48000', '-ac', '1', uit], check=True)
        os.remove(ruw)


def referentie(a):
    os.makedirs(a.uit, exist_ok=True)
    stem, meter, gelukt = Stem(), Meter(), 0
    for zaad in [int(z) for z in a.zaden.split(',')]:
        pad = os.path.join(a.uit, f'stem-{zaad}.wav')
        try:
            stem.maak(REFERENTIE, pad, zaad)
            m = meter.meet(pad, spreektekst(REFERENTIE))
        except Exception as e:  # één mislukte poging mag de rest niet stoppen
            print(f'zaad {zaad} mislukt: {e}', flush=True)
            continue
        json.dump({'zaad': zaad, **m, 'score': round(score(m), 2)}, open(pad + '.json', 'w'))
        print(json.dumps({'zaad': zaad, **m, 'score': round(score(m), 2)}, ensure_ascii=False), flush=True)
        gelukt += 1
    if not gelukt:
        sys.exit('Geen enkele kandidaat gelukt')


def kies(a):
    alle = sorted((json.load(open(p)) | {'pad': p[:-5]} for p in glob.glob(os.path.join(a.map, '**', '*.wav.json'), recursive=True)), key=lambda m: -m['score'])
    for m in alle:
        print(m['score'], 'mos', m['mos'], 'wer', m['wer'], 'tempo', m['tempo'], 'toon', m['toonhoogte'], 'melodie', m['melodie'], 'ruis', m['ruis_db'], m['pad'])
    goed = [m for m in alle if m['wer'] <= 0.05]
    if not goed:
        sys.exit('Geen enkele stem was goed te verstaan')
    os.makedirs(a.naar, exist_ok=True)
    beste = goed[0]
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', beste['pad'], os.path.join(a.naar, 'referentie.flac')], check=True)
    json.dump({'tekst': REFERENTIE, 'model': MODEL, **{k: beste[k] for k in ('zaad', 'mos', 'wer', 'toonhoogte')}}, open(os.path.join(a.naar, 'referentie.json'), 'w'), indent=1)


def spreek(a):
    teksten = json.load(open(a.teksten, encoding='utf-8'))
    ref = json.load(open(os.path.join(a.stem, 'referentie.json')))
    voorbeeld = (ref['tekst'], os.path.join(a.stem, 'referentie.flac'))
    deel, van = map(int, a.deel.split('/'))
    werk = []
    for i, (naam, tekst) in enumerate(sorted(teksten.items())):
        info = os.path.join(a.stem, naam + '.json')
        if i % van != deel - 1 or (os.path.exists(info) and json.load(open(info)).get('hash') == hash_van(tekst)):
            continue
        werk.append((naam, tekst))
    print(f'{len(werk)} fragmenten te maken', flush=True)
    if not werk:
        return
    stem, meter = Stem(), Meter()
    for naam, tekst in werk:
        beste = None
        for poging in range(a.pogingen):
            pad = os.path.join(a.stem, f'{naam}.{poging}.wav')
            try:
                stem.maak(tekst, pad, 100 + poging, voorbeeld, temperatuur=[1.2, 1.3, 1.1, 1.4, 1.0][poging % 5])
                m = meter.meet(pad, spreektekst(tekst))
            except Exception as e:
                print(f'{naam} poging {poging + 1} mislukt: {e}', flush=True)
                continue
            print(naam, poging + 1, json.dumps({**m, 'score': round(score(m), 2)}, ensure_ascii=False), flush=True)
            if m['wer'] <= MAX_WER and (beste is None or score(m) > score(beste[1])):
                beste = (pad, m)
            if beste and (beste[1]['mos'] or 0) >= 4.0 and beste[1]['wer'] <= 0.03:
                break
        if beste:
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', beste[0], os.path.join(a.stem, naam + '.flac')], check=True)
            json.dump({'hash': hash_van(tekst), **{k: beste[1][k] for k in ('mos', 'wer', 'duur', 'tempo')}}, open(os.path.join(a.stem, naam + '.json'), 'w'))
        for p in glob.glob(os.path.join(a.stem, f'{naam}.*.wav')):
            os.remove(p)


def klaar(a):
    """Zet de fragmenten die bij de huidige teksten horen klaar voor uitleg.js; fout als er een ontbreekt."""
    teksten = json.load(open(a.teksten, encoding='utf-8'))
    os.makedirs(a.uit, exist_ok=True)
    mist = []
    for naam, tekst in teksten.items():
        info, geluid = (os.path.join(a.stem, naam + e) for e in ('.json', '.flac'))
        if os.path.exists(geluid) and os.path.exists(info) and json.load(open(info))['hash'] == hash_van(tekst):
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', geluid, os.path.join(a.uit, naam + '.wav')], check=True)
        else:
            mist.append(naam)
    print(f'{len(teksten) - len(mist)} van {len(teksten)} fragmenten met de menselijke stem', *mist)
    if mist:
        sys.exit(1)
    zaad = json.load(open(os.path.join(a.stem, 'referentie.json')))['zaad']
    json.dump({'stem': f'parkiet-{zaad}'}, open(os.path.join(a.uit, 'stem.json'), 'w'))


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='wat', required=True)
    r = sub.add_parser('referentie'); r.add_argument('--uit', required=True); r.add_argument('--zaden', required=True); r.set_defaults(doe=referentie)
    k = sub.add_parser('kies'); k.add_argument('--map', required=True); k.add_argument('--naar', required=True); k.set_defaults(doe=kies)
    s = sub.add_parser('spreek'); s.add_argument('--teksten', required=True); s.add_argument('--stem', required=True); s.add_argument('--deel', default='1/1'); s.add_argument('--pogingen', type=int, default=4); s.set_defaults(doe=spreek)
    n = sub.add_parser('klaar'); n.add_argument('--teksten', required=True); n.add_argument('--stem', required=True); n.add_argument('--uit', required=True); n.set_defaults(doe=klaar)
    a = ap.parse_args()
    a.doe(a)


if __name__ == '__main__':
    main()
