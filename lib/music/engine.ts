/**
 * Music engines for the ambient player.
 *  - TrackEngine: plays /public/audio tracks from tracks.json with 2s crossfades.
 *  - LofiEngine:  a generated Tone.js café loop, used when no tracks exist.
 * Both expose the same small interface.
 */

export interface Track {
  title: string;
  artist: string;
  src: string;
  license: string;
}

export interface MusicEngine {
  /** Start or resume playback (call from a user gesture where possible). */
  play(): Promise<void>;
  pause(): void;
  /** 0–1, already including the user's mute state. */
  setVolume(v: number): void;
  title(): string;
  /** Called when the title changes (next track). */
  onChange(cb: () => void): void;
  dispose(): void;
}

const FADE_MS = 2000;
/** The generated loop sits quietly under everything: master ≈ 0.25 at full slider. */
const LOFI_MASTER = 0.25;

/* ───────────────────────── Licensed tracks ───────────────────────── */

class TrackEngine implements MusicEngine {
  private a = new Audio();
  private b = new Audio();
  private current = this.a;
  private index = 0;
  private volume = 0.8;
  private playing = false;
  private fading = false;
  private listeners: (() => void)[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(private tracks: Track[]) {
    for (const el of [this.a, this.b]) {
      el.preload = "auto";
      el.crossOrigin = "anonymous";
    }
    this.current.src = tracks[0].src;
  }

  title() {
    const t = this.tracks[this.index];
    return `${t.title} · ${t.artist}`;
  }

  onChange(cb: () => void) {
    this.listeners.push(cb);
  }

  async play() {
    this.playing = true;
    this.current.volume = 0;
    await this.current.play();
    this.ramp(this.current, this.volume, FADE_MS / 2);
    // Watch for the end of the track to start the crossfade.
    this.timer ??= setInterval(() => this.tick(), 250);
  }

  pause() {
    this.playing = false;
    const el = this.current;
    this.ramp(el, 0, 600, () => el.pause());
  }

  setVolume(v: number) {
    this.volume = v;
    if (!this.fading) this.current.volume = this.playing ? v : 0;
  }

  dispose() {
    if (this.timer) clearInterval(this.timer);
    this.a.pause();
    this.b.pause();
  }

  private tick() {
    const el = this.current;
    if (!this.playing || this.fading || !el.duration) return;
    if (el.duration - el.currentTime <= FADE_MS / 1000) this.crossfade();
  }

  private crossfade() {
    this.fading = true;
    const from = this.current;
    const to = from === this.a ? this.b : this.a;
    this.index = (this.index + 1) % this.tracks.length;
    to.src = this.tracks[this.index].src;
    to.volume = 0;
    void to.play().catch(() => undefined);
    this.ramp(from, 0, FADE_MS, () => from.pause());
    this.ramp(to, this.volume, FADE_MS, () => {
      this.fading = false;
    });
    this.current = to;
    this.listeners.forEach((l) => l());
  }

  private ramp(el: HTMLAudioElement, target: number, ms: number, done?: () => void) {
    const start = el.volume;
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      el.volume = Math.max(0, Math.min(1, start + (target - start) * k));
      if (k < 1) requestAnimationFrame(step);
      else done?.();
    };
    requestAnimationFrame(step);
  }
}

/* ───────────────────────── Generated lo-fi loop ───────────────────────── */

class LofiEngine implements MusicEngine {
  private ready: Promise<void> | null = null;
  private master: import("tone").Gain | null = null;
  private volume = 0.8;
  private wantPlaying = false;
  private disposers: (() => void)[] = [];

  title() {
    return "Café lo-fi · generated";
  }

  onChange() {}

  private async build() {
    const Tone = await import("tone");
    await Tone.start();
    const transport = Tone.getTransport();
    transport.bpm.value = 72;
    transport.swing = 0.28;
    transport.swingSubdivision = "8n";

    const master = new Tone.Gain(0).toDestination();
    const lowpass = new Tone.Filter({ frequency: 1500, type: "lowpass", rolloff: -24 }).connect(master);
    const reverb = new Tone.Reverb({ decay: 3.8, wet: 0.28 }).connect(lowpass);
    await reverb.ready;

    // Soft electric piano: a gentle FM patch with slow release.
    const keys = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3,
      modulationIndex: 2.2,
      oscillator: { type: "sine" },
      envelope: { attack: 0.03, decay: 1.4, sustain: 0.25, release: 2.8 },
      modulation: { type: "sine" },
      modulationEnvelope: { attack: 0.01, decay: 0.6, sustain: 0.1, release: 1.2 },
    }).connect(reverb);
    keys.volume.value = -13;

    const bass = new Tone.MonoSynth({
      oscillator: { type: "triangle" },
      envelope: { attack: 0.03, decay: 0.5, sustain: 0.5, release: 1.2 },
      filterEnvelope: { attack: 0.02, decay: 0.3, sustain: 0.4, baseFrequency: 140, octaves: 1.4 },
    }).connect(lowpass);
    bass.volume.value = -15;

    // Brushed hats + a very soft kick for a slow lo-fi pulse.
    const hat = new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.002, decay: 0.06, sustain: 0 },
    });
    const hatFilter = new Tone.Filter(7000, "highpass").connect(master);
    hat.connect(hatFilter);
    hat.volume.value = -34;
    const kick = new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 4,
      envelope: { attack: 0.001, decay: 0.35, sustain: 0 },
    }).connect(lowpass);
    kick.volume.value = -22;

    // Vinyl crackle: quiet filtered noise bed plus random pops.
    const crackleBed = new Tone.Noise("pink");
    const crackleFilter = new Tone.Filter({ frequency: 2600, type: "bandpass", Q: 0.6 });
    const crackleGain = new Tone.Gain(0.045).connect(master);
    crackleBed.chain(crackleFilter, crackleGain);
    const pop = new Tone.NoiseSynth({
      noise: { type: "brown" },
      envelope: { attack: 0.001, decay: 0.012, sustain: 0 },
    }).connect(crackleGain);
    pop.volume.value = -6;

    const chords: [string, string[], string][] = [
      ["0:0", ["F3", "A3", "C4", "E4"], "F2"], // Fmaj7
      ["1:0", ["E3", "G3", "B3", "D4"], "E2"], // Em7
      ["2:0", ["D3", "F3", "A3", "C4"], "D2"], // Dm7
      ["3:0", ["C3", "E3", "G3", "B3"], "C2"], // Cmaj7
    ];
    const part = new Tone.Part(
      (time, [notes, root]: [string[], string]) => {
        keys.triggerAttackRelease(notes, "1m", time, 0.55);
        // A softer re-strike on the "and" of three for movement.
        keys.triggerAttackRelease(
          notes.slice(1),
          "4n",
          time + Tone.Time("2n").toSeconds() + Tone.Time("8n").toSeconds(),
          0.3,
        );
        bass.triggerAttackRelease(root, "2n", time, 0.7);
        bass.triggerAttackRelease(root, "8n", time + Tone.Time("2n.").toSeconds(), 0.45);
      },
      chords.map(([t, n, r]) => [t, [n, r]] as [string, [string[], string]]),
    );
    part.loop = true;
    part.loopEnd = "4m";

    const hats = new Tone.Loop(
      (time) => hat.triggerAttackRelease("16n", time, 0.4 + Math.random() * 0.3),
      "8n",
    );
    const kicks = new Tone.Loop((time) => kick.triggerAttackRelease("C1", "8n", time, 0.6), "2n");
    const pops = new Tone.Loop((time) => {
      if (Math.random() < 0.35) pop.triggerAttackRelease("64n", time + Math.random() * 0.2);
    }, "8n");

    part.start(0);
    hats.start("0:0:2");
    kicks.start(0);
    pops.start(0);
    crackleBed.start();
    transport.start("+0.05");

    this.master = master;
    this.disposers.push(() => {
      transport.stop();
      transport.cancel();
      [
        part,
        hats,
        kicks,
        pops,
        crackleBed,
        pop,
        keys,
        bass,
        hat,
        hatFilter,
        kick,
        crackleFilter,
        crackleGain,
        reverb,
        lowpass,
        master,
      ].forEach((n) => n.dispose());
    });
  }

  async play() {
    this.wantPlaying = true;
    this.ready ??= this.build();
    await this.ready;
    const Tone = await import("tone");
    if (Tone.getContext().state !== "running") await Tone.start();
    Tone.getTransport().start();
    this.master?.gain.rampTo(LOFI_MASTER * this.volume, FADE_MS / 1000);
  }

  pause() {
    const master = this.master;
    this.wantPlaying = false;
    if (!master) return;
    master.gain.rampTo(0, 0.6);
    setTimeout(async () => {
      if (!this.wantPlaying) (await import("tone")).getTransport().pause();
    }, 700);
  }

  setVolume(v: number) {
    this.volume = v;
    this.master?.gain.rampTo(LOFI_MASTER * v, 0.25);
  }

  dispose() {
    this.disposers.forEach((d) => d());
  }
}

/** Use licensed tracks when the manifest lists any, otherwise the generated loop. */
export async function createEngine(): Promise<MusicEngine> {
  try {
    const res = await fetch("/audio/tracks.json", { cache: "no-cache" });
    const list = (await res.json()) as unknown;
    const tracks = Array.isArray(list)
      ? (list as Track[]).filter((t) => t && typeof t.src === "string" && typeof t.title === "string")
      : [];
    if (tracks.length) return new TrackEngine(tracks);
  } catch {
    /* fall through to the generated loop */
  }
  return new LofiEngine();
}
