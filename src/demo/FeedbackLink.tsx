// "Give feedback": the form, in a new tab. Nothing is collected in the app.

import type { ReactNode } from 'react';
import { Icon } from '../components/Icon';
import { DEMO_TEXT } from './demoText';
import { FEEDBACK_URL } from './links';

export function FeedbackLink({
  className,
  about,
  children = DEMO_TEXT.feedback,
}: {
  className?: string;
  /** For screen readers, where several sit on one screen. */
  about?: string;
  children?: ReactNode;
}) {
  return (
    <a className={className} href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer">
      <span>
        {children}
        <span className="sr-only">
          {about && `: ${about}`} ({DEMO_TEXT.newTab})
        </span>{' '}
        <Icon name="opens" size={1} />
      </span>
    </a>
  );
}
