"""Procedural score for the RDR2 Saint Denis Cornwall City Railway 10s cutaway demo.

Reads tram-demo/timeline.json directly so every brass tram bell, UI click, air-brake
release, sliding wall accent, full teardown whoosh, magnetic reassembly latch, and
electric traction departure stays frame-accurate.

    py run_sfx.py sims/tram-shared/score.py
"""

import os

from sfx.score_kit import airy, bed, chords, hz, thud
from sfx.synth import blip, chime, click, envelope, pad

TIMELINE = os.environ.get("TL", "../tram-demo/timeline.json")
OUT = os.environ.get(
    "OUT",
    os.path.join(os.environ.get("CUTAWAY_OUT", "cutaway-out"), "tram-demo-scene.wav"),
)
TARGET_LUFS = -14.0
SEED = 1899

# Warm Saint Denis / New Orleans jazz-tinged lo-fi progression in G minor (88 bpm)
CHORDS = chords(
    "Gm9:G2 Bb2 D3 F3 A3/G1",
    "Ebmaj7:Eb2 G2 Bb2 D3 G3/Eb1",
    "Cm9:C3 Eb3 G3 Bb3 D4/C2",
    "D7sus:D2 G2 A2 C3 F3/D1",
)
MOTIF = [(0.5, hz("D5")), (1.5, hz("Bb4")), (2.5, hz("A4"))]


def tram_bell(mix, t, level=0.055, pan=-0.15):
    """Classic double-ding brass streetcar foot-bell."""
    for dt, gain in ((0.0, 1.0), (0.19, 0.85)):
        mix.put(t + dt, chime([hz("G5"), hz("D6"), hz("B6")], dur=0.75, tau=0.22), level * gain, pan=pan)
        mix.put(t + dt, click(2600, 0.02), level * 0.45 * gain, pan=pan)


def latch(mix, t, freq=1800, level=0.055, pan=0.0):
    """Heavy cast-iron & brass mechanical latch click."""
    mix.put(t, click(freq, 0.028), level, pan=pan)
    mix.put(t, thud(115, 0.065, 0.25), level * 0.55, pan=pan)


def score(mix, tl):
    dur = tl["duration"]

    # Warm e-piano, bass, brushed drums, and subtle pad bed
    left, right, low, drums = bed(
        dur,
        88,
        CHORDS,
        MOTIF,
        motif_voice="blip",
        kicks=(0, 2.5),
        snares=(1, 3),
        hats=8,
        swing=0.10,
        keys_vel=0.76,
        keys_lp=3400,
    )
    mix.put_stereo(0, left, right, 0.13)
    mix.put(0, low, 0.13)
    mix.put(0, drums, 0.05)

    bar = 4 * 60 / 88
    changes = [
        (0.10 + b * bar, [f for f in CHORDS[b % len(CHORDS)][0][:4]])
        for b in range(int(dur / bar) + 1)
    ]
    pl, pr = pad(
        dur,
        changes,
        volume=envelope([(0, 0), (0.9, 1), (dur - 1.4, 1), (dur, 0)]),
        detune=0.75,
        tremolo=0.16,
        xfade=0.45,
    )
    mix.put_stereo(0, pl, pr, 0.065)

    # Opening roll-in: rail air wash + air-brake hiss + brass streetcar bell at station stop
    mix.put(0.0, airy(1.9, 550, 260, 0.5), 0.022, pan=-0.25)
    mix.put(1.75, airy(0.45, 2200, 900, 0.4), 0.018, pan=0.1)
    tram_bell(mix, 1.95, level=0.048, pan=-0.15)

    for e in tl["script"]:
        t, act = e["t"], e["act"]
        # Quiet UI click when the cursor presses a pill
        if act != "assemble":
            mix.put(t, click(2350, 0.024), 0.055, pan=0.4)

        if act == "flank":
            # Near Cornwall flank unlatches & glides out, roof lifts slightly
            latch(mix, t + 0.18, 1950, 0.05, pan=0.2)
            mix.put(t + 0.22, airy(0.85, 650, 1900, 0.6), 0.025, pan=0.25)
            for k in range(5):
                mix.put(t + 0.35 + 0.085 * k, click(2700 + 110 * k, 0.016), 0.026, pan=0.15)
            mix.put(t + 0.95, blip(hz("G5"), 0.35, 0.14), 0.018, pan=0.0)

        elif act == "exploded":
            # Full cutaway explosion: sweeping air whoosh + warm bell shimmer + motor gear ticks
            mix.put(t + 0.15, airy(1.35, 420, 2500, 0.7), 0.036, pan=-0.1)
            mix.put(t + 0.22, chime([hz("G5"), hz("Bb5"), hz("D6")], dur=1.1, tau=0.38), 0.03, pan=0.0)
            for k in range(6):
                mix.put(t + 0.30 + 0.11 * k, click(2100 + 160 * k, 0.018), 0.024, pan=-0.3 + 0.12 * k)

        elif act == "assemble":
            # Rapid magnetic reassembly: reverse air draw + 3 crisp cast-iron latch snaps
            mix.put(t, airy(0.85, 2300, 520, 0.55), 0.024, pan=0.1)
            for i, dt in enumerate((0.45, 0.64, 0.82)):
                latch(mix, t + dt, 1750 + 280 * i, 0.058, pan=-0.25 + 0.25 * i)

        elif act == "hero":
            # Double-ding departure bell + rising electric traction rush as streetcar accelerates out
            tram_bell(mix, t + 0.08, level=0.062, pan=-0.1)
            mix.put(t + 0.35, airy(2.2, 380, 2400, 0.72), 0.036, pan=-0.35)
            for k in range(4):
                mix.put(t + 0.45 + 0.22 * k, blip(hz("G4") * (1.12 ** k), 0.22, 0.09), 0.016, pan=-0.2 - 0.08 * k)
