"""Echt klinkende Nederlandse stem met VoxCPM2 (github.com/OpenBMB/VoxCPM, Apache 2.0).

VoxCPM2 is een open model met 2 miljard parameters dat Nederlands spreekt en een stem kan
verzinnen op basis van een omschrijving. We gebruiken nooit een opname van een persoon: de
vaste stem bestaat alleen in het model. Bij elke video staat dat het een computerstem is.

  python stem_vox.py proef --stem vrouw-rustig --teksten teksten.json --uit proef

De proef laat één verzonnen stem de startpaginavideo inspreken. Elk fragment wordt
teruggeluisterd (Whisper) en gemeten (UTMOS: 1 = robot, 5 = mens), net als in stem_parkiet.py.
"""
import argparse
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stem_natuurlijk import uitspraak  # noqa: E402
from stem_parkiet import Meter, score  # noqa: E402

MODEL = 'openbmb/VoxCPM2'
REFERENTIE = ('Hoi! Ik leg je rustig uit hoe het werkt. Je hoeft niks voor te bereiden. '
              'We kijken samen waar je recht op hebt, en wat je daarna het beste kunt doen.')
# Verzonnen stemmen: leeftijd, klank en toon, nooit de naam van een bestaand persoon
STEMMEN = {
    'vrouw-rustig': 'A Dutch woman in her late thirties, warm and calm voice, natural conversational tone, native Dutch from the Netherlands',
    'vrouw-vlot': 'A young Dutch woman around thirty, friendly and lively, speaks like she explains something to a friend, native Dutch from the Netherlands',
    'vrouw-rijp': 'A Dutch woman in her fifties, kind and reassuring, slightly low voice, relaxed pace, native Dutch from the Netherlands',
    'vrouw-radio': 'A Dutch female radio presenter, natural and trustworthy, soft smile in her voice, native Dutch from the Netherlands',
    'man-rustig': 'A Dutch man in his forties, warm and calm voice, natural conversational tone, native Dutch from the Netherlands',
    'man-vlot': 'A young Dutch man around thirty, friendly and relaxed, speaks like he explains something to a friend, native Dutch from the Netherlands',
    'man-rijp': 'A Dutch man in his late fifties, kind and reassuring, deep voice, unhurried, native Dutch from the Netherlands',
    'man-radio': 'A Dutch male documentary narrator, natural and trustworthy, close to the microphone, native Dutch from the Netherlands',
}


def spreektekst(tekst):
    """Cijfers en afkortingen als woorden; hoofdletters en leestekens blijven, die sturen de melodie."""
    t = re.sub(r'\bCAK\b', 'C.A.K.', uitspraak(tekst).replace('’', "'"))
    t = re.sub(r'\bpunt n l\b', 'punt en el', t, flags=re.I)
    return re.sub(r'\s+', ' ', t).strip()


class Vox:
    def __init__(self):
        import torch
        from voxcpm import VoxCPM
        torch.set_num_threads(os.cpu_count() or 4)
        self.torch = torch
        self.model = VoxCPM.from_pretrained(MODEL, load_denoiser=False, optimize=False, device='cpu')
        self.sr = self.model.tts_model.sample_rate

    def maak(self, tekst, uit, zaad, omschrijving=None, voorbeeld=None, stappen=12):
        """omschrijving = een nieuwe stem verzinnen; voorbeeld = (tekst, wav): met die stem verder."""
        import soundfile as sf
        extra = {}
        if voorbeeld:
            extra = {'prompt_text': voorbeeld[0], 'prompt_wav_path': voorbeeld[1], 'reference_wav_path': voorbeeld[1]}
        zin = f'({omschrijving}){spreektekst(tekst)}' if omschrijving else spreektekst(tekst)
        self.torch.manual_seed(zaad)  # versie 2.0.3 kent geen eigen instelling voor het zaad
        wav = self.model.generate(text=zin, cfg_value=2.0, inference_timesteps=stappen, **extra)
        ruw = uit + '.ruw.wav'
        sf.write(ruw, wav, self.sr)
        # Stilte aan begin en eind weg en vast volume; verder niets, zodat de stem natuurlijk blijft
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', ruw, '-af',
                        'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.06,areverse,'
                        'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.15,areverse,'
                        'loudnorm=I=-17:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '1', uit], check=True)
        os.remove(ruw)


def beste_van(vox, meter, tekst, pad, zaden, **hoe):
    beste = None
    for z in zaden:
        p = f'{pad}.{z}.wav'
        try:
            vox.maak(tekst, p, z, **hoe)
            m = {'zaad': z, **meter.meet(p, spreektekst(tekst))}
        except Exception as e:  # één mislukte poging mag de rest niet stoppen
            print(f'{pad} zaad {z} mislukt: {e}', flush=True)
            continue
        m['score'] = round(score(m), 2)
        print(os.path.basename(pad), json.dumps(m, ensure_ascii=False), flush=True)
        if beste is None or m['score'] > beste[1]['score']:
            beste = (p, m)
    return beste


def proef(a):
    os.makedirs(a.uit, exist_ok=True)
    vox, meter = Vox(), Meter()
    ref = beste_van(vox, meter, REFERENTIE, os.path.join(a.uit, 'ref'), [1, 2, 3], omschrijving=STEMMEN[a.stem])
    if not ref:
        sys.exit('Geen stem gelukt')
    teksten = {k: v for k, v in json.load(open(a.teksten, encoding='utf-8')).items() if k.startswith(a.video + '-')}
    delen, meting = [], {'stem': a.stem, 'referentie': ref[1], 'fragmenten': {}}
    for naam, tekst in sorted(teksten.items()):
        b = beste_van(vox, meter, tekst, os.path.join(a.uit, naam), [11, 12], voorbeeld=(spreektekst(REFERENTIE), ref[0]))
        if b:
            delen.append(b[0])
            meting['fragmenten'][naam] = b[1]
    f = list(meting['fragmenten'].values())
    meting['mos'] = round(sum(x['mos'] or 0 for x in f) / max(len(f), 1), 2)
    meting['wer'] = round(sum(x['wer'] for x in f) / max(len(f), 1), 3)
    meting['score'] = round(sum(x['score'] for x in f) / max(len(f), 1), 2)
    print('UITSLAG', a.stem, 'mos', meting['mos'], 'wer', meting['wer'], 'score', meting['score'], 'fragmenten', len(f), flush=True)
    eind = os.path.join(a.uit, 'eind')
    os.makedirs(eind, exist_ok=True)
    # De hele video achter elkaar, met een korte adempauze tussen de zinnen
    invoer = sum((['-i', p] for p in delen), [])
    keten = ''.join(f'[{i}:a]apad=pad_dur=0.35[a{i}];' for i in range(len(delen))) + ''.join(f'[a{i}]' for i in range(len(delen)))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *invoer, '-filter_complex', f'{keten}concat=n={len(delen)}:v=0:a=1', '-b:a', '160k', os.path.join(eind, f'{a.stem}.mp3')], check=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', ref[0], os.path.join(eind, f'{a.stem}-referentie.flac')], check=True)
    json.dump(meting, open(os.path.join(eind, f'{a.stem}.json'), 'w'), indent=1, ensure_ascii=False)


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='wat', required=True)
    p = sub.add_parser('proef')
    p.add_argument('--stem', required=True, choices=list(STEMMEN))
    p.add_argument('--teksten', required=True)
    p.add_argument('--uit', required=True)
    p.add_argument('--video', default='toeslagen')
    p.set_defaults(doe=proef)
    a = ap.parse_args()
    a.doe(a)


if __name__ == '__main__':
    main()
