// A student's picture: their nickname's initials or, for whoever chose one, an animal, which can
// wear an accessory. Pictures are app files (public/avatars); where each accessory sits on each
// animal is in src/lib/look.ts.

import { accessoryOf, accessorySrc, animalOf, animalSrc, placeAccessory } from '../lib/look';
import './Avatar.css';

/** "Maple Comet" → "MC". */
// eslint-disable-next-line react-refresh/only-export-components
export const initials = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('');

/** Decoration: the words beside it say whose it is. */
export function Avatar({
  name,
  animal,
  accessory,
  size = 56,
}: {
  name: string;
  animal: string | null;
  accessory?: string | null;
  /** Diameter in CSS pixels (it grows with large text: see Avatar.css). */
  size?: number;
}) {
  const a = animalOf(animal);
  const acc = a ? accessoryOf(accessory) : undefined;
  const place = a && acc ? placeAccessory(a, acc) : null;
  return (
    <span
      className="avatar"
      style={{ ['--avatar-size' as string]: `${size / 16}rem` }}
      aria-hidden="true"
    >
      <span className="avatar__inner">
        {a ? (
          <img className="avatar__animal" src={animalSrc(a.key)} alt="" draggable={false} />
        ) : (
          <span className="avatar__initials">{initials(name)}</span>
        )}
        {place && acc && (
          <img
            className="avatar__acc"
            src={accessorySrc(acc.key)}
            alt=""
            draggable={false}
            style={{
              left: `${place.left}%`,
              top: `${place.top}%`,
              width: `${place.width}%`,
              transform: place.rotate ? `rotate(${place.rotate}deg)` : undefined,
            }}
          />
        )}
      </span>
    </span>
  );
}
