// The wording for the student's badges and avatar card.

import { dayPhrase } from '../../lib/classTime';

export const TEXT = {
  badgesLink: 'Your badges',
  badgesTitle: 'Your badges',
  badgesIntro: 'Badges mark good money habits.',
  earnedHead: 'Earned',
  todoHead: 'Not earned yet',
  noneYet: 'No badges yet. These are the ones you can earn.',
  wear: 'Wear it',
  wearing: 'Wearing it',
  pictureHead: 'Your picture',
  pictureNote: 'Use your initials, or an animal if you like.',
  initials: 'Initials',
  animal: 'Animal',
} as const;

export const earnedOn = (day: string) => `Earned ${dayPhrase(day)}`;

export interface BadgeKind {
  key: string;
  accessory: string;
  accessory_name: string;
}
export interface EarnedBadge {
  badge: string;
  earned_on: string;
  awarded_at: string;
  accessory: string;
  related_fund: string | null;
}
export interface Badges {
  on: boolean;
  earned: EarnedBadge[];
  kinds: BadgeKind[];
}
