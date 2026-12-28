"""Echt klinkende Nederlandse stem met VoxCPM2 (github.com/OpenBMB/VoxCPM, Apache 2.0).

VoxCPM2 is een open model met 2 miljard parameters dat Nederlands spreekt en een stem kan
verzinnen op basis van een omschrijving. We gebruiken nooit een opname van een persoon: de
vaste stem bestaat alleen in het model. Bij elke video staat dat het een computerstem is.

  python stem_vox.py proef --stem vrouw-rustig --teksten teksten.json --uit proef

De proef laat één verzonnen stem de startpaginavideo inspreken. Elk fragment wordt
teruggeluisterd (Whisper) en gemeten (UTMOS: 1 = robot, 5 = mens).

  python stem_vox.py kies --proef <map> --stem vrouw-rustig        (eenmalig: de vaste stem)
  python stem_vox.py spreek --teksten teksten.json [--deel 1/4]    (alleen nieuwe of gewijzigde teksten)
  python stem_vox.py klaar --teksten teksten.json --uit /tmp/stem  (voor scripts/video/uitleg.js)
  python stem_vox.py site --teksten zinnen.json --uit public/stem  (vaste zinnen op de site)
"""
import argparse
import glob
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stem_natuurlijk import uitspraak  # noqa: E402
from stem_meten import Meter, score  # noqa: E402  (laadt de modellen pas bij gebruik)

MODEL = 'openbmb/VoxCPM2'
MAX_WER = 0.05
MP3 = ['-ac', '1', '-ar', '44100', '-b:a', '64k']
MIN_MOS = 3.4  # hoger dan het beste gemiddelde van de vorige stem (3,2)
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
    t = re.sub(r'\s*\(GJ\)', '', uitspraak(tekst).replace('’', "'")).replace('%', ' procent')
    # Tekst tussen haakjes slikt het model in of mompelt het: maak er een gewone bijzin van
    t = re.sub(r'\b(de|het|een) \(([^)]+)\) ', r'\1 \2 ', t)
    t = re.sub(r'\s*\(([^)]+)\)(?=[.,?!:;])', r', \1', t)
    t = re.sub(r'\s*\(([^)]+)\)', r', \1,', t)
    for kort in ('CAK', 'CJIB', 'OZB', 'ACM', 'BSN', 'Wmo', 'Wlz'):  # letter voor letter; WOZ spreek je uit als woord
        t = re.sub(rf'\b{kort}\b', '.'.join(kort.upper()) + '.', t)
    t = re.sub(r'\bpunt n l\b', 'punt en el', t, flags=re.I)
    return re.sub(r'\.\.(?=\s|$)', '.', re.sub(r'\s+', ' ', t).strip())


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


def hash_van(tekst, stem):
    """Andere tekst of andere stem = opnieuw inspreken."""
    return hashlib.sha256(f'{stem}|{spreektekst(tekst)}'.encode()).hexdigest()[:12]


def vaste_stem(map_):
    ref = json.load(open(os.path.join(map_, 'referentie.json'), encoding='utf-8'))
    if not ref.get('stem', '').startswith('voxcpm2-'):
        sys.exit('Er is nog geen vaste stem: kies er eerst een uit de proef (stem_vox.py kies)')
    return ref


def kies(a):
    """Maakt van één stem uit de proef de vaste stem voor de hele site."""
    m = json.load(open(os.path.join(a.proef, f'{a.stem}.json'), encoding='utf-8'))
    os.makedirs(a.naar, exist_ok=True)
    for p in glob.glob(os.path.join(a.naar, '*')):
        os.remove(p)
    shutil.copy(os.path.join(a.proef, f'{a.stem}-referentie.flac'), os.path.join(a.naar, 'referentie.flac'))
    r = m['referentie']
    json.dump({'stem': f'voxcpm2-{a.stem}', 'model': MODEL, 'tekst': REFERENTIE, 'omschrijving': STEMMEN[a.stem],
               'zaad': r['zaad'], 'mos': r['mos'], 'proef': {k: m[k] for k in ('mos', 'wer', 'score')}},
              open(os.path.join(a.naar, 'referentie.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)


def spreek(a):
    teksten = json.load(open(a.teksten, encoding='utf-8'))
    ref = vaste_stem(a.stem)
    voorbeeld = (spreektekst(ref['tekst']), os.path.join(a.stem, 'referentie.flac'))
    deel, van = map(int, a.deel.split('/'))
    werk = []
    for i, (naam, tekst) in enumerate(sorted(teksten.items())):
        info = os.path.join(a.stem, naam + '.json')
        if i % van == deel - 1 and not (os.path.exists(info) and json.load(open(info)).get('hash') == hash_van(tekst, ref['stem'])):
            werk.append((naam, tekst))
    print(f'{len(werk)} fragmenten te maken', flush=True)
    if not werk:
        return
    vox, meter = Vox(), Meter()
    eis_meter(meter)
    for naam, tekst in werk:
        pad, beste = os.path.join(a.stem, naam), None
        for ronde in range(a.rondes):
            b = beste_van(vox, meter, tekst, pad, [101 + 2 * ronde, 102 + 2 * ronde], voorbeeld=voorbeeld)
            if b and (beste is None or b[1]['score'] > beste[1]['score']):
                beste = b
            if beste and goed(beste[1]):
                break
        # Niet goed genoeg? Dan bewaren we niets: de vorige video of de tekst zonder geluid blijft staan
        if beste and goed(beste[1]):
            als = MP3 if eind(naam) == '.mp3' else []
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', beste[0], *als, pad + eind(naam)], check=True)
            json.dump({'hash': hash_van(tekst, ref['stem']), **{k: beste[1][k] for k in ('mos', 'wer', 'duur', 'tempo')}}, open(pad + '.json', 'w'))
        else:
            print(f'{naam}: niet goed genoeg, niet bewaard', flush=True)
        for p in glob.glob(pad + '.*.wav'):
            os.remove(p)


def eis_meter(meter):
    """Zonder meter wordt alles afgekeurd. Dan liever meteen stoppen dan uren voor niets rekenen."""
    if meter.mos is None:
        sys.exit('De meter voor natuurlijkheid (UTMOS) laadt niet. Er is niets ingesproken; start deze taak opnieuw.')


def goed(m):
    """De lat voor alles wat online komt: elk woord klopt en het klinkt als een mens."""
    return m['wer'] <= MAX_WER and (m['mos'] or 0) >= MIN_MOS


def eind(naam):
    """Zinnen die alleen op de site staan, bewaren we meteen als mp3: tien keer zo klein."""
    return '.mp3' if naam.startswith('brief-') else '.flac'


def fragment(map_, naam, tekst, stem):
    info, geluid = os.path.join(map_, naam + '.json'), os.path.join(map_, naam + eind(naam))
    klopt = os.path.exists(geluid) and os.path.exists(info) and json.load(open(info))['hash'] == hash_van(tekst, stem)
    return geluid if klopt else None


def mist(a):
    """Hoeveel teksten zijn nog niet ingesproken met de vaste stem?"""
    teksten = json.load(open(a.teksten, encoding='utf-8'))
    stem = vaste_stem(a.stem)['stem']
    print(sum(1 for naam, tekst in teksten.items() if not fragment(a.stem, naam, tekst, stem)))


def klaar(a):
    """Zet de fragmenten bij de huidige teksten klaar voor uitleg.js. Een video waarvan er een ontbreekt, slaat uitleg.js over."""
    teksten = json.load(open(a.teksten, encoding='utf-8'))
    stem = vaste_stem(a.stem)['stem']
    os.makedirs(a.uit, exist_ok=True)
    mist = []
    for naam, tekst in teksten.items():
        geluid = fragment(a.stem, naam, tekst, stem)
        if geluid:
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', geluid, os.path.join(a.uit, naam + '.wav')], check=True)
        else:
            mist.append(naam)
    print(f'{len(teksten) - len(mist)} van {len(teksten)} fragmenten ingesproken door {stem}.', 'Nog niet:' if mist else '', *mist)
    json.dump({'stem': stem}, open(os.path.join(a.uit, 'stem.json'), 'w'))


def site(a):
    """Vaste zinnen van de site: mp3's plus een lijst, zodat de browser bij een zin het geluid vindt."""
    teksten = json.load(open(a.teksten, encoding='utf-8'))
    stem = vaste_stem(a.stem)['stem']
    os.makedirs(a.uit, exist_ok=True)
    zinnen = {}
    for naam, tekst in sorted(teksten.items()):
        geluid = fragment(a.stem, naam, tekst, stem)
        if not geluid:
            continue
        bestand = f'{hash_van(tekst, stem)}.mp3'
        if not os.path.exists(os.path.join(a.uit, bestand)):
            if geluid.endswith('.mp3'):
                shutil.copy(geluid, os.path.join(a.uit, bestand))
            else:
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', geluid, *MP3, os.path.join(a.uit, bestand)], check=True)
        zinnen[tekst] = f'/stem/{bestand}'
    houden = {os.path.basename(p) for p in zinnen.values()}
    for p in glob.glob(os.path.join(a.uit, '*.mp3')):
        if os.path.basename(p) not in houden:
            os.remove(p)
    with open(os.path.join(a.uit, 'opnames.json'), 'w', encoding='utf-8') as f:
        json.dump({'stem': stem if zinnen else None, 'zinnen': zinnen}, f, indent=1, ensure_ascii=False)
    print(f'{len(zinnen)} van {len(teksten)} zinnen op de site')


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='wat', required=True)
    p = sub.add_parser('proef')
    p.add_argument('--stem', required=True, choices=list(STEMMEN))
    p.add_argument('--teksten', required=True)
    p.add_argument('--uit', required=True)
    p.add_argument('--video', default='toeslagen')
    p.set_defaults(doe=proef)
    k = sub.add_parser('kies')
    k.add_argument('--proef', required=True)
    k.add_argument('--stem', required=True, choices=list(STEMMEN))
    k.add_argument('--naar', default='data/video/stem')
    k.set_defaults(doe=kies)
    for naam, doe in (('spreek', spreek), ('klaar', klaar), ('site', site), ('mist', mist)):
        q = sub.add_parser(naam)
        q.add_argument('--teksten', required=True)
        q.add_argument('--stem', default='data/video/stem')
        if naam == 'spreek':
            q.add_argument('--deel', default='1/1')
            q.add_argument('--rondes', type=int, default=3)
        elif naam != 'mist':
            q.add_argument('--uit', required=True)
        q.set_defaults(doe=doe)
    a = ap.parse_args()
    a.doe(a)


if __name__ == '__main__':
    main()
