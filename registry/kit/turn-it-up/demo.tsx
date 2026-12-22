"use client";

import * as React from "react";
import { MediaPauseIcon, MediaPlayIcon } from "@healing-icons/react/fill";

import { TurnItUp, type TurnItUpProps } from "@/components/ui/turn-it-up";

const weather = [
  { label: "Rain", start: 62, color: "#2f7fb8" },
  { label: "Fire", start: 38, color: "#e2662f" },
  { label: "Wind", start: 14, color: "#5b8f6b" },
];

/** Three kinds of noise, made on the spot. Nothing plays before someone asks for it. */
function brew() {
  const audio = new AudioContext();
  const noise = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const voice = (rate: number, filters: [BiquadFilterType, number, number][]) => {
    const source = new AudioBufferSourceNode(audio, { buffer: noise, loop: true, playbackRate: rate });
    const gain = new GainNode(audio, { gain: 0 });
    [...filters.map(([type, frequency, Q]) => new BiquadFilterNode(audio, { type, frequency, Q })), gain].reduce<AudioNode>((from, to) => from.connect(to), source);
    source.start(0, Math.random() * 3);
    gain.connect(audio.destination);
    return gain;
  };
  const wind = voice(0.6, [["bandpass", 420, 1.6], ["lowpass", 900, 0.7]]);
  const gusts = new OscillatorNode(audio, { frequency: 0.13 });
  const depth = new GainNode(audio, { gain: 0 });
  gusts.connect(depth).connect(wind.gain);
  gusts.start();
  // Every now and then a log cracks.
  const crackle = new GainNode(audio, { gain: 0 });
  crackle.connect(audio.destination);
  const crack = setInterval(() => {
    if (Math.random() > 0.35) return;
    const snap = new AudioBufferSourceNode(audio, { buffer: noise, playbackRate: 0.5 + Math.random() });
    const shape = new GainNode(audio, { gain: Math.random() });
    shape.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.03 + Math.random() * 0.05);
    snap.connect(shape).connect(crackle);
    snap.start(0, Math.random() * 3, 0.1);
  }, 90);
  const gains = [[voice(1, [["highpass", 900, 0.5], ["lowpass", 6800, 0.5]]), 0.16], [voice(0.3, [["lowpass", 260, 0.8]]), 0.9], [wind, 1.1]] as const;
  return {
    set(i: number, value: number) {
      const level = (value / 100) ** 1.6;
      gains[i][0].gain.setTargetAtTime(level * gains[i][1], audio.currentTime, 0.05);
      if (i === 1) crackle.gain.setTargetAtTime(level * 0.8, audio.currentTime, 0.05);
      if (i === 2) depth.gain.setTargetAtTime(level * 0.5, audio.currentTime, 0.05);
    },
    play: (on: boolean) => void (on ? audio.resume() : audio.suspend()),
    stop() {
      clearInterval(crack);
      void audio.close();
    },
  };
}

export default function TurnItUpDemo(props: Partial<TurnItUpProps>) {
  const sound = React.useRef<ReturnType<typeof brew>>(null);
  const levels = React.useRef(weather.map((one) => one.start));
  const [on, setOn] = React.useState(false);
  React.useEffect(() => () => sound.current?.stop(), []);

  const toggle = () => {
    if (!sound.current) {
      sound.current = brew();
      levels.current.forEach((level, i) => sound.current!.set(i, level));
    }
    sound.current.play(!on);
    setOn(!on);
  };

  return (
    <div className="mx-auto grid min-h-svh w-full max-w-3xl content-center gap-12 px-5 py-10 sm:gap-16 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
        <div>
          <h2 className="text-4xl leading-none font-semibold tracking-tight sm:text-6xl">Weather to work by</h2>
          <p className="mt-4 text-lg text-muted-foreground">Mix your own, then get on with the day.</p>
        </div>
        <button type="button" onClick={toggle} className="flex items-center gap-2.5 rounded-full bg-primary py-3 pr-6 pl-5 font-medium text-primary-foreground outline-offset-2 outline-ring hover:bg-primary/90 focus-visible:outline-3">
          {on ? <MediaPauseIcon className="size-5" /> : <MediaPlayIcon className="size-5" />}
          {on ? "Pause" : "Play"}
        </button>
      </div>
      <div className="grid grid-cols-3 justify-items-center gap-3 sm:gap-6 [&>:first-child]:justify-self-start [&>:last-child]:justify-self-end">
        {weather.map(({ label, start, color }, i) => (
          <TurnItUp
            key={label}
            label={label}
            defaultValue={start}
            color={color}
            size={200}
            format={(value) => `${value} percent`}
            onValueChange={(value) => {
              levels.current[i] = value;
              sound.current?.set(i, value);
            }}
            {...props}
          />
        ))}
      </div>
    </div>
  );
}
