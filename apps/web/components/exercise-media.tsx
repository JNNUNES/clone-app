'use client';
import Link from 'next/link';
import { Pause, Play } from 'lucide-react';
import { useState } from 'react';
import type { Exercise } from '@/lib/catalog';
import { drawings, mediaOf } from '@/lib/media';

/** Video proprio, se houver; depois os desenhos do inicio e do fim do movimento. */
export function ExerciseMedia({ exercise }: { exercise: Exercise }) {
  const { art, video } = mediaOf(exercise);
  const [moving, setMoving] = useState(false);
  return (
    <>
      {video && <video className="video" controls playsInline preload="none" src={video} aria-label={`Vídeo: ${exercise.name}`} />}
      {art && (
        <figure className="drawing">
          <div className={moving ? 'frames moving' : 'frames'}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {drawings(art).map((src, n) => <img key={src} src={src} alt={`${exercise.name}: posição ${n + 1} de 2`} />)}
          </div>
          <figcaption className="between">
            <button type="button" className="btn sec" onClick={() => setMoving(!moving)}>{moving ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />} {moving ? 'Parar' : 'Ver movimento'}</button>
            <Link className="muted underline" href="/creditos">Desenho: Everkinetic, CC BY-SA 4.0</Link>
          </figcaption>
        </figure>
      )}
    </>
  );
}

/** Um passo por linha; "Atenção:" vem destacado. */
export function Steps({ text }: { text: string }) {
  const lines = text.split('\n'), steps = lines.filter((l) => !l.startsWith('Atenção:')), care = lines.find((l) => l.startsWith('Atenção:'));
  if (lines.length === 1) return <p>{text}</p>;
  return <><ol className="steps">{steps.map((l) => <li key={l}>{l}</li>)}</ol>{care && <p className="notice">{care}</p>}</>;
}
