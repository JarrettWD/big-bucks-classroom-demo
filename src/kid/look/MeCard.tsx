// Home's card for the student's avatar, with "Your badges" beside it. Absent while both
// switches are off. (Changing the avatar comes in a later milestone.)

import { Link } from 'react-router-dom';
import { Avatar } from '../../components/Avatar';
import { useKid } from '../KidShell';
import { TEXT } from './lookText';
import './Look.css';

export function MeCard() {
  const { view, summary } = useKid();
  const look = summary.look;
  if (!look || (!look.on && !look.badges_on)) return null;
  return (
    <section className="card home__me me" aria-label="You">
      {look.on && (
        <span className="me__avatar">
          <Avatar
            theme={look.theme}
            animal={look.animal}
            accessory={look.accessory}
            size={72}
            label=""
          />
        </span>
      )}
      <div className="me__words">
        <div className="me__links">
          {look.badges_on && (
            <Link className="btn btn--soft btn--small" to={`${view.base}/badges`}>
              {TEXT.badgesLink}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
