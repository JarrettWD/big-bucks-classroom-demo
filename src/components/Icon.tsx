// The app's icons: one set (Lucide, ISC licence; see public/licences), drawn as SVG so
// they look the same on every device. Each is decoration: the words beside it say the same thing.

import {
  ArrowDown,
  ArrowUp,
  Banknote,
  Bell,
  CalendarCheck,
  ChartLine,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  CircleMinus,
  CirclePlus,
  Coins,
  ExternalLink,
  FileText,
  Hourglass,
  House,
  Landmark,
  Layers,
  Lightbulb,
  Lock,
  LockOpen,
  Medal,
  Menu,
  MessageSquare,
  Minus,
  Pause,
  Percent,
  Play,
  Printer,
  RefreshCw,
  Scissors,
  Shield,
  ShoppingCart,
  Target,
  TrendingUp,
  TriangleAlert,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import './Icon.css';

const ICONS = {
  home: House,
  graphs: ChartLine,
  savings: Landmark,
  gic: Lock,
  funds: TrendingUp,
  moneyIn: CirclePlus,
  moneyOut: CircleMinus,
  interest: Percent,
  dividend: Coins,
  unlocked: LockOpen,
  renew: RefreshCw,
  sold: Banknote,
  split: Scissors,
  fix: Wrench,
  warning: TriangleAlert,
  message: MessageSquare,
  waiting: Hourglass,
  other: Circle,
  prices: ShoppingCart,
  ready: Bell,
  badge: Medal,
  matured: CalendarCheck,
  steady: Shield,
  ladder: Layers,
  goal: Target,
  statement: FileText,
  print: Printer,
  tip: Lightbulb,
  menu: Menu,
  close: X,
  check: Check,
  more: ChevronDown,
  less: ChevronUp,
  next: ChevronRight,
  opens: ExternalLink,
  play: Play,
  pause: Pause,
  up: ArrowUp,
  down: ArrowDown,
  flat: Minus,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 1.25 }: { name: IconName; size?: number }) {
  const Drawn = ICONS[name];
  return (
    <Drawn
      className="icon"
      size={`${size}em`}
      strokeWidth={2}
      aria-hidden="true"
      focusable="false"
    />
  );
}

const BADGES: Record<string, IconName> = {
  first_gic: 'gic',
  gic_to_end: 'matured',
  drop_held: 'steady',
  gic_ladder: 'ladder',
  first_dollar: 'dividend',
  goal_reached: 'goal',
};
/** A badge's icon, by its key in the data. */
export const BadgeIcon = ({ badge }: { badge: string }) => <Icon name={BADGES[badge] ?? 'badge'} />;
