// Stable labels for the walkthrough: each is a data-tour="..." on the screen named here. Don't
// rename one without the walkthrough. e2e/tour.spec.ts checks every one is there.

export const TOUR = {
  quiz: '/quiz',
  'plan-picker': '/plans',
  'clock-bar': '/kid?plan=balanced&day=1',
  'next-moment': '/kid?plan=balanced&day=1',
  'inflation-switch': '/kid?plan=balanced&day=400',
  'fund-graph': '/kid/graphs?plan=balanced&day=400&g=funds',
  'drop-choice': '/kid?plan=balanced&day=1907',
  'both-paths': '/kid?plan=balanced&day=2997&choice=hold',
  reveal: '/kid/reveal?plan=balanced&day=3654&choice=hold',
  'you-vs-class': '/kid?plan=balanced&day=400',
  'patience-board': '/kid?plan=balanced&day=400&board=on',
  'teacher-clock': '/teacher?day=1908',
  'teacher-class': '/teacher?day=1908',
  'teacher-moments': '/teacher?day=1908',
} as const;
