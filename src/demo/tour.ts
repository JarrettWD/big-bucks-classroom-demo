// The teacher walkthrough: its words, the screen each step opens, and the part it points at. The
// step is in the address ("&tour=3"), so a refresh stays put. TourGuide.tsx draws it, and
// docs/tour-script.md is the same script to read (tour.test.ts checks the two match).

/** Every part the walkthrough can point at: a data-tour="..." on the screen named here. Don't
 *  rename one without the walkthrough. e2e/tour.spec.ts checks every one is there. */
export const TOUR = {
  welcome: '/',
  quiz: '/quiz',
  'plan-picker': '/plans',
  home: '/kid?plan=balanced&day=1',
  'clock-bar': '/kid?plan=balanced&day=1',
  'next-moment': '/kid?plan=balanced&day=1',
  timeline: '/kid?plan=balanced&day=1',
  tip: '/kid?plan=balanced&day=372',
  'inflation-switch': '/kid?plan=balanced&day=400',
  'fund-graph': '/kid/graphs?plan=balanced&day=400&g=funds',
  'drop-choice': '/kid?plan=balanced&day=1907',
  'both-paths': '/kid?plan=balanced&day=2997&choice=hold',
  reveal: '/kid/reveal?plan=balanced&day=3654&choice=hold',
  'you-vs-class': '/kid?plan=balanced&day=400',
  'patience-board': '/kid?plan=balanced&day=400&board=on',
  'class-cards': '/kid?plan=balanced&day=400&board=on',
  'teacher-clock': '/teacher?day=1908',
  'teacher-class': '/teacher?day=1908',
  'teacher-moments': '/teacher?day=1908',
  'unit-plan': '/teacher/plan',
  'coming-soon': '/next',
} as const;

export interface Step {
  /** Its name in the address. Steps 7 and 9 have two parts. */
  id: string;
  /** The "3" of "Step 3 of 11". */
  n: number;
  title: string;
  words: string;
  /** Where it fits in the curriculum. */
  tag: string;
  at: string;
  anchor: keyof typeof TOUR;
  /** The part shown can be pressed. Everywhere else the page is locked. */
  live?: boolean;
}

export const STEPS: Step[] = [
  {
    id: '1',
    n: 1,
    title: 'What this is',
    words:
      'Your students live through 10 years of money in one term. They save, invest and make choices, and see what each one leads to.',
    tag: "Career Education and Financial Literacy · Linked to Alberta's draft grades 7–9 curriculum (piloting 2026/27)",
    at: '/',
    anchor: 'welcome',
  },
  {
    id: '2',
    n: 2,
    title: 'What kind of investor are you?',
    words:
      "Students start with three quick questions about risk. There are no wrong answers, and the app suggests a plan they're free to ignore.",
    tag: 'Grade 8: saving, investing and risk',
    at: '/quiz?quiz=111',
    anchor: 'quiz',
  },
  {
    id: '3',
    n: 3,
    title: "A student's home screen",
    words:
      'Everyone starts with $1,000 and three places to put it: savings, GICs or stock funds. This is what each student sees.',
    tag: 'Grade 7: spending, saving and budgeting',
    at: '/kid?plan=balanced&day=1&quiz=111&tips=off',
    anchor: 'home',
  },
  {
    id: '4',
    n: 4,
    title: 'The plan picker',
    words:
      'In this demo, students pick one of three ready-made plans. In the full version, students can move their money any time, and choose any split they like.',
    tag: 'Grade 8: saving, investing and risk',
    at: '/plans?quiz=111',
    anchor: 'plan-picker',
  },
  {
    id: '5',
    n: 5,
    title: 'The class clock',
    words:
      'Press Next to jump to the next moment worth discussing, or move ahead a month or a year. The timeline shows the whole unit. In this demo, each screen has its own clock. In the full version, your clock moves the whole class.',
    tag: 'Grade 8: comparing saving and investing over time',
    at: '/kid?plan=balanced&day=1&quiz=111&tips=off',
    anchor: 'clock-bar',
  },
  {
    id: '6',
    n: 6,
    title: 'Watching money grow',
    words:
      'A year in, a GIC has paid its interest and renewed. Short tips like this one explain what just happened, right when it matters.',
    tag: 'Grade 8: calculating interest',
    at: '/kid?plan=balanced&day=372&quiz=111',
    anchor: 'tip',
  },
  {
    id: '7',
    n: 7,
    title: 'The drop',
    words: 'Funds have fallen about 35%. Time stops until each student decides: hold or sell?',
    tag: 'Grade 8: saving, investing and risk',
    at: '/kid?plan=balanced&day=1907&quiz=111&tips=off',
    anchor: 'drop-choice',
  },
  {
    id: '7b',
    n: 7,
    title: 'The drop',
    words:
      "Later, they see where each choice led. Holding worked out this time, and that's worth a discussion too.",
    tag: 'Grade 8: saving, investing and risk',
    at: '/kid?plan=balanced&day=2346&choice=hold&quiz=111&tips=off',
    anchor: 'both-paths',
  },
  {
    id: '8',
    n: 8,
    title: 'The reveal',
    words:
      'At the end, students learn which real years shaped their prices. Then comes the big question: were the top students smart, or lucky?',
    tag: 'Grade 8: risk',
    at: '/kid/reveal?plan=balanced&day=3654&choice=hold&quiz=111',
    anchor: 'reveal',
  },
  {
    id: '9',
    n: 9,
    title: 'Your teacher view',
    words:
      'See the whole class at a glance, with questions ready for each big moment. In the full version, students sign in with teacher-made logins: no student emails or personal details.',
    tag: 'Supports the grade 8 outcomes',
    at: '/teacher?plan=balanced&day=1908&choice=hold&quiz=111',
    anchor: 'teacher-class',
  },
  {
    id: '9b',
    n: 9,
    title: 'What students see',
    words:
      'Students see how they compare with the class average. You can also turn on a board that rewards patience, not money.',
    tag: 'Supports the grade 8 outcomes',
    at: '/kid?plan=balanced&day=2003&choice=hold&quiz=111&board=on&tips=off',
    anchor: 'class-cards',
  },
  {
    id: '10',
    n: 10,
    title: 'Plan your unit',
    words: 'Every moment, its discussion questions and curriculum link, ready to print.',
    tag: 'Supports the grade 8 outcomes',
    at: '/teacher/plan?plan=balanced&day=1908&choice=hold&quiz=111',
    anchor: 'unit-plan',
  },
  {
    id: '11',
    n: 11,
    title: 'Coming soon',
    words:
      'These are the topics we could build next. Which would help your class most? Tap one to tell us.',
    live: true,
    tag: 'Grade 7: budgeting · Grade 9: borrowing and debt',
    at: '/next',
    anchor: 'coming-soon',
  },
];
export const STEP_COUNT = STEPS.at(-1)!.n;

/** The last bubble, with nothing to point at. */
export const DONE = 'done';
export const ENDING = {
  title: 'Now try it yourself',
  feedback: 'Give feedback (2 minutes)',
  tries: [
    { words: 'Pick a different plan.', to: '/plans' },
    {
      words: 'Jump to Year 6 and make your own choice.',
      to: '/kid?plan=balanced&day=1907',
    },
    {
      words: "Turn on 'Will my money buy as much next year?'",
      to: '/kid?plan=balanced&day=400',
      inflation: true,
    },
  ],
} as const;

export const TOUR_TEXT = {
  count: (n: number) => `Step ${n} of ${STEP_COUNT}`,
  back: 'Back',
  next: 'Next',
  skip: 'Skip the tour',
  finish: 'Close the tour',
  tag: 'Curriculum',
} as const;

/** The address of a step. */
export function tourAt(id: string): string {
  const at = STEPS.find((s) => s.id === id)?.at ?? '/next';
  return `${at}${at.includes('?') ? '&' : '?'}tour=${id}`;
}
/** The address to stay on when the tour closes: its sample answers, choice and switches go with it. */
export function afterTour(pathname: string, search: string): string {
  const q = new URLSearchParams(search);
  for (const key of ['tour', 'tips', 'quiz', 'choice', 'board']) q.delete(key);
  return q.size ? `${pathname}?${q}` : pathname;
}
/** Whether the page under the tour is locked. */
export const tourLocks = (id: string | null) =>
  id !== null && !STEPS.some((s) => s.id === id && s.live);

/** The step an address asks for, or null when there's no tour on. */
export function tourFrom(search: string): string | null {
  const id = new URLSearchParams(search).get('tour');
  return id === DONE || STEPS.some((s) => s.id === id) ? id : null;
}
