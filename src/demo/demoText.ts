// Every demo label, in one file, so the wording is easy to change.
// The banner shows on every screen; tapping it opens the welcome screen.

export const DEMO_TEXT = {
  banner: 'DEMO · Made-up class and sample numbers',
  bannerHint: 'Open the demo welcome screen',

  welcomeTitle: 'Welcome to Big Bucks Classroom',
  welcomeBody:
    'This is an early demo of Big Bucks Classroom. The class, students and prices are all made up. Prices are illustrative, inspired by real market history but not actual market data. Nothing here is financial advice. The finished version will let students make their own choices and teachers run their own classes.',

  pickHeading: 'Pick a student to see their screens',
  /** "Ms. Lee's Grade 8": the class name comes from the demo data. */
  pickNote: (className: string) => `Everyone in ${className} started with $1,000.`,
  switchStudent: 'Switch student',
  loading: 'Loading the demo…',
  loadFailed: "The demo couldn't load just now. Please try again.",
  tryAgain: 'Try again',

  /** Shown where a copied screen would save something (the demo saves nothing). */
  notSaved: 'This is a demo, so nothing is saved.',
} as const;
