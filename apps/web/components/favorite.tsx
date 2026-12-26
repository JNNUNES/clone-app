import { Star } from 'lucide-react';
import { backend } from '@/lib/backend';
import { run } from './ui';

export const Favorite = ({ id, name, on }: { id: string; name: string; on: boolean }) => (
  <button className="btn ghost icon" aria-pressed={on} aria-label={`Favoritar ${name}`} onClick={() => run(() => backend.setFavorite(id, !on))}>
    <Star size={20} aria-hidden fill={on ? 'currentColor' : 'none'} />
  </button>
);
