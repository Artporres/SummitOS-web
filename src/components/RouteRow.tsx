import { Link } from 'react-router-dom';
import { Colors, LEVEL_TEXT_COLORS } from '../theme/colors';
import { ui } from '../theme/ui';
import { levelFor } from '../utils/readiness';
import { Icon } from './Icon';

export function ScoreFigure({ score }: { score: number }) {
  return (
    <span aria-label={`Tu preparación: ${score} de 100`} style={{ ...ui.figure, fontSize: 20, color: LEVEL_TEXT_COLORS[levelFor(score)] }}>
      {score}
    </span>
  );
}

/** One line of a list: the whole row is the link, so it never needs its own buttons */
export function LinkRow({ to, state, replace, title, meta, trailing, children }: {
  to: string; state?: unknown; replace?: boolean; title: string; meta: string; trailing?: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <Link to={to} state={state} replace={replace} style={ui.row}>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ ...ui.h3, display: 'block' }}>{title}</span>
        <span style={{ ...ui.meta, display: 'block' }}>{meta}</span>
        {children}
      </span>
      {trailing}
      <Icon name="chevron_right" size={20} color={Colors.text_secondary} />
    </Link>
  );
}
