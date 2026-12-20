// Home's card for the student's picture (initials, or an animal if they chose one), with "Your
// badges" beside it.

import { Link } from 'react-router-dom';
import { Avatar } from '../../components/Avatar';
import { Icon } from '../../components/Icon';
import { useKidView } from '../kidView';
import { TEXT } from './lookText';
import './Look.css';

export function MeCard() {
  const view = useKidView();
  return (
    <section className="card home__me me" aria-label="You">
      <Avatar
        name={view.plan.nickname}
        animal={view.settings.animal ? view.plan.animal : null}
        size={56}
      />
      <Link className="btn btn--soft btn--small" to={view.to('/badges')}>
        <Icon name="badge" size={1} /> {TEXT.badgesLink}
      </Link>
    </section>
  );
}
