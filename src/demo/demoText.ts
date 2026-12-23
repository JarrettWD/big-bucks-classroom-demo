// Every demo label, in one file, so the wording is easy to change.
// The banner shows on every screen; tapping it opens the welcome screen.

export const DEMO_TEXT = {
  banner: 'DEMO · Made-up class and sample numbers',
  /** On a phone. */
  bannerShort: 'DEMO · Made-up class',
  bannerHint: 'Open the demo welcome screen',

  name: 'Big Bucks Classroom',
  welcomeTo: 'Welcome to',
  welcomeTitle: 'Welcome to Big Bucks Classroom',
  welcomeBody:
    'This is an early demo of Big Bucks Classroom. The class, students and prices are all made up. Prices are illustrative, inspired by real market history but not actual market data. Nothing here is financial advice. The finished version will let students make their own choices and teachers run their own classes.',

  takeTour: 'Take the 5-minute tour (recommended)',
  explore: 'Explore on my own',

  menu: 'Menu',
  replayTour: 'Replay the tour',
  soon: 'Coming soon',
  feedback: 'Give feedback',
  newTab: 'opens in a new tab',
  startAgain: 'Start again',

  tipTitle: 'Did you know?',
  tipMore: 'Tell me more',
  tipLess: 'Show less',
  tipClose: 'Close this tip',
  tipsSoFar: 'Tips so far',
  source: 'Source',

  soonTitle: 'What should Big Bucks Classroom teach next?',
  soonIntro: 'These are ideas, not promises. Tell us which one would help your class most.',
  soonStarted: 'Started',
  soonSample: 'Sample:',
  soonFirst: "Tell us you'd want this first",
  soonBack: 'Back to the demo',

  skipQuiz: 'Skip the quiz',
  teacherView: 'Teacher view',

  quizTitle: 'What kind of investor are you?',
  quizIntro: 'Three quick questions. There are no wrong answers.',
  quizAnyPlan: 'You can pick any plan you like.',
  notAdvice: 'This is for learning, not financial advice.',
  seePlans: 'See the plans',
  takeQuiz: 'Take the quiz first',
  changeAnswers: 'Change my answers',
  suggested: 'Suggested for you',

  pickHeading: 'Choose a plan',
  pickNote: 'Every plan starts with $1,000.',
  pickLater:
    'In this demo you choose a ready-made plan. In the full version, students choose any split they like.',

  yourMoney: (plan: string) => `Your money, ${plan} plan`,
  changePlan: 'Start over with a different plan',
  /** On the picker, for somebody who came from that link. */
  pickAgain: 'Choosing a plan starts the 10 years over, from Year 1.',
  clockLabel:
    "In this demo, each screen has its own clock. In the full version, your teacher's clock moves the whole class.",
  teacherClock:
    'In this demo, each screen has its own clock. In the full version, this one moves the whole class.',
  nextUp: (label: string) => `Next: ${label}`,
  timeline: 'Timeline: jump to a moment',
  go: 'Go',
  next: 'Next',
  moreClock: 'timeline and more buttons',
  present: 'Present',
  stopPresenting: 'Stop presenting',
  watchDaily: 'Watch day by day',
  seeQuestions: 'see its questions',
  dayFailed: "That day couldn't load, so the clock stayed here.",

  loading: 'Loading the demo…',
  loadFailed: "The demo couldn't load just now. Please try again.",
  tryAgain: 'Try again',

  dropTitle: 'Hold or sell?',
  dropBody: 'Funds have fallen about 35% in a few weeks. Hold or sell everything?',
  dropWaiting: 'Choose hold or sell to keep going.',
  hold: 'Hold',
  sell: 'Sell everything',
  held: 'You held. Press Continue to see what happens next.',
  /** When they buy back comes from the data: "Year 7, Month 3". */
  sold: (when: string | null | 0) =>
    `You sold.${when ? ` In this demo, you'll buy your funds back in ${when}.` : ''} In the full version, you'd choose when.`,
  onward: 'Continue',

  pathsTitle: 'Two paths from the drop',
  pathsNote: 'The path that sold bought funds again a year later, in Year 7, Month 3.',

  vsTitle: 'You vs the class',
  you: 'You',
  classAverage: 'Class average',
  typicalMix: 'Typical mix',

  boardTitle: 'Patience board',
  boardEmpty: 'Points are counted at the end of each month.',
  boardHow: 'How points work',
  boardCool:
    'Cool under pressure: you earn points for holding through a drop, and a few extra the more you had riding on it.',
  boardRules: [
    'Hold all your funds through a big drop: 150, plus up to 100 for the share of your money in funds.',
    'Go a full year without selling any funds: 20.',
    'Keep a GIC until it matures: 1 for every 4 months it was locked.',
    'Have savings, GICs and funds together: 1 for every 6 months.',
  ],
  boardMoney: 'How much money you have never counts.',

  seeReveal: 'See the reveal',
  revealTitle: 'The reveal',
  revealShape: 'You just lived through 10 years shaped like real market history.',
  revealPrices: 'Prices in this demo are illustrative.',
  resultTitle: 'Your result',
  topTitle: 'Top 5 by money',
  replayTitle: 'What if the drop had come in Year 10?',
  replayIntro:
    'We ran the ten years again. This time Years 6 to 9 were smooth, and a drop of about 35% came in Year 10, Months 2 and 3. Everyone held.',
  replayStays: 'Prices stayed low to the end. Some drops take years to recover.',
  replayDrop:
    'The leaders lost more than a quarter of their money. Slow & Steady lost almost nothing.',
  replayLesson:
    'Over 10 years, investing still came out ahead, but when the drop came changed the result a lot.',
  luckTitle: 'Smart or lucky?',
  luckAsk: "Would you make the same choices if you didn't know when the next drop was coming?",

  teacherSample: 'Sample class: no real students.',
  unitPlan: 'Unit plan',
  unitIntro:
    'Pace it your way, for example one year per week over a 10-week unit, stopping at each moment for discussion.',
  unitSample: 'The class, the students and the prices are made up.',
  unitHowTitle: 'How a lesson works',
  unitHow:
    'Project the teacher view, choose Present, and press Next to go to the next moment. Talk over what changed, using the questions below. Each moment makes a good 10–20 minute discussion. In this demo, each screen has its own clock, so students who are following along press Next on their own screens too. In the full version, your clock moves the whole class.',
  unitPrint: 'Print or save as PDF',
  unitBack: 'Back to the teacher view',
  unitHappens: 'What happens',
  unitDiscuss: 'Discuss',
  unitTag: 'Curriculum',
  unitDraft: "Linked to Alberta's draft grades 7–9 curriculum (piloting 2026/27).",
  teacherBack: 'Student screens',
  glance: 'Class at a glance',
  moments: 'Lesson moments',
  momentsNote: 'Jump to a moment, then talk it over.',
  switches: 'Switches',
  boardSwitch: 'Patience board',
  boardNote: 'Shows on the student Home screen. Points are for patience, never for how much money.',
  tipsSwitch: 'Tips for students',
  tipsNote: 'Short "Did you know?" tips on the student screens, at most one for each clock step.',
  tipsSeen: 'Tips your class has seen so far',
  tipsOff: 'Tips are off, so students see none of these.',
  tipsGic: 'Only for students with GICs.',
  moneyNote: 'The top 5 by money shows only at the reveal, after End of Year 10.',

  /** Shown where a copied screen would save something (the demo saves nothing). */
  notSaved: 'This is a demo, so nothing is saved.',
} as const;
