"""The march that sounds when a clan takes the palace.

Written for this game. Played by FluidSynth on FluidR3 GM (Frank Wen, MIT licence),
so nobody else has a claim on it. Needs: pip install mido, fluidsynth, ffmpeg.

    python victory_music.py OUT.mp3 [FluidR3_GM.sf2]
"""
import subprocess, sys, tempfile, os
import mido

BPM, TICKS = 104, 480
N = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}


def key(name):
    return N[name[:-1]] + 12 * (int(name[-1]) + 1)


# D minor climbing into D major: eight bars of march, two of the last chord.
CHORDS = ["D3 F3 A3", "A#2 D3 F3", "F3 A3 C4", "C3 E3 G3", "D3 F3 A3", "G3 A#3 D4", "A2 C#3 E3 G3", "D3 F#3 A3"]
THEME = [("D4", 0, 1.5), ("A4", 1.5, .5), ("A4", 2, 1), ("D5", 3, 1), ("C5", 4, 1.5), ("A#4", 5.5, .5), ("A4", 6, 1), ("F4", 7, 1),
         ("A4", 8, 1.5), ("C5", 9.5, .5), ("F5", 10, 1), ("E5", 11, 1), ("G5", 12, 1.5), ("E5", 13.5, .5), ("C5", 14, 2),
         ("D5", 16, 1.5), ("D5", 17.5, .5), ("F5", 18, 1), ("A5", 19, 1), ("A#5", 20, 1.5), ("A5", 21.5, .5), ("G5", 22, 1), ("D5", 23, 1),
         ("E5", 24, 1), ("F5", 25, 1), ("G5", 26, 1), ("C#5", 27, 1), ("D5", 28, 1), ("F#5", 29, 1), ("A5", 30, 6)]
CALL = [("D4", 0, .33), ("D4", .33, .33), ("D4", .67, .33), ("A4", 1, 1), ("D4", 2, .33), ("D4", 2.33, .33), ("D4", 2.67, .33), ("D5", 3, 1)]
LEAD = 4  # beats of the call before the march


def score():
    parts = {}
    def play(ch, note, at, length, power):
        parts.setdefault(ch, []).append((at, length, key(note) if isinstance(note, str) else note, power))
    for n, at, l in CALL:
        play(0, n, at, l * .92, 104); play(1, n[:-1] + str(int(n[-1]) - 1), at, l * .92, 92)
    play(4, 38, 0, .4, 105); play(4, 38, 1, .4, 95)
    for i in range(12):
        play(4, 38 if i % 2 else 45, 2.5 + i * .125, .12, 52 + i * 5)
    for n, at, l in THEME:
        t = LEAD + at
        play(0, n, t, l * .95, 98); play(3, n, t, l, 84)
        if at >= 16:
            play(2, key(n) + 12 if key(n) < 76 else key(n), t, l, 74); play(1, key(n) - 12, t, l * .95, 92)
    for i, c in enumerate(CHORDS):
        t, tones = LEAD + i * 4, [key(x) for x in c.split()]
        last = i == 7
        for k in tones:
            play(1 if i < 4 else 6, k, t, 8 if last else 3.9, 78); play(5, k + 12, t, 8 if last else 3.95, 60 + i * 4)
            for b in range(0, 8 if not last else 4):  # the strings keep the step
                play(7, k + 12, t + b * .5, .4, 66 if b % 2 else 82)
        root = tones[0] - 12
        play(8, root, t, 8 if last else 3.9, 96)
        for b in (0, 1.5, 2, 3):
            if not (last and b):
                play(4, 38 + (root - 38) % 12, t + b, .5, 108 if b == 0 else 84)
    for i in range(24):
        play(4, 38, LEAD + 32 + i * .125, .12, 60 + int(i * 2.2))
    play(4, 38, LEAD + 35, 1, 118)
    drums = []
    for b in range(28):
        drums.append((LEAD + b, 36 if b % 2 == 0 else 38, 92 if b % 4 == 0 else 66))
        if b % 4 == 3:
            drums += [(LEAD + b + .5, 38, 58), (LEAD + b + .75, 38, 66)]
    drums += [(LEAD, 49, 96), (LEAD + 16, 49, 104), (LEAD + 28, 49, 116), (LEAD + 28, 36, 116), (LEAD + 35, 57, 112), (LEAD + 35, 36, 120)]
    for at, n, p in drums:
        play(9, n, at, .2, p)
    return parts


# channel: (General MIDI voice, volume, place from left to right, share of the hall)
VOICES = {0: (56, 98, 74, 70), 1: (60, 100, 48, 84), 2: (48, 78, 40, 80), 3: (48, 92, 52, 80), 4: (47, 118, 64, 74), 5: (52, 92, 64, 100),
          6: (57, 88, 86, 72), 7: (48, 66, 88, 60), 8: (58, 98, 70, 60), 9: (48, 88, 64, 70)}


def main(out, font="/usr/share/sounds/sf2/FluidR3_GM.sf2"):
    song = mido.MidiFile(ticks_per_beat=TICKS)
    tempo = mido.MidiTrack(); song.tracks.append(tempo)
    tempo.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(BPM)))
    tempo.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(BPM * .82), time=int((LEAD + 27) * TICKS)))
    for ch, notes in score().items():
        track = mido.MidiTrack(); song.tracks.append(track)
        voice, volume, pan, hall = VOICES[ch]
        track.append(mido.Message("program_change", channel=ch, program=voice))
        for c, v in ((7, volume), (10, pan), (91, hall)):
            track.append(mido.Message("control_change", channel=ch, control=c, value=v))
        events = sorted([(int(a * TICKS), 1, n, p) for a, l, n, p in notes] + [(int((a + l) * TICKS), 0, n, 0) for a, l, n, p in notes])
        now = 0
        for at, on, n, p in events:
            track.append(mido.Message("note_on" if on else "note_off", channel=ch, note=n, velocity=min(p, 127), time=at - now)); now = at
    with tempfile.TemporaryDirectory() as d:
        mid, wav = os.path.join(d, "m.mid"), os.path.join(d, "m.wav")
        song.save(mid)
        subprocess.run(["fluidsynth", "-ni", "-q", "-g", ".55", "-r", "44100", "-o", "synth.reverb.room-size=0.75", "-o", "synth.reverb.level=0.55", "-F", wav, font, mid], check=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af", "afade=t=out:st=22:d=2.6,atrim=0:24.6,loudnorm=I=-16:TP=-1.5:LRA=9", "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "96k", out], check=True)


if __name__ == "__main__":
    main(*sys.argv[1:3])
