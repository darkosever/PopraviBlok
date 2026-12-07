import { COUNTED_STATUSES, type CountedStatus } from '../lib/dashboard/count';

const LABELS: Record<CountedStatus, string> = {
  NEW: 'Nove',
  ASSIGNED: 'Dodeljene',
  IN_PROGRESS: 'V delu',
  RESOLVED: 'Odpravljene',
  REOPENED: 'Ponovno odprte',
  CLOSED: 'Zaprte',
  REJECTED: 'Zavrnjene',
};

type Props = { counts: Record<CountedStatus, number> };

export default function StatusCounters({ counts }: Props) {
  return (
    <div className="mgr-counters" role="group" aria-label="Števila prijav po statusu">
      {COUNTED_STATUSES.map((s) => (
        <div key={s} className={`mgr-counter mgr-counter-${s.toLowerCase()}`}>
          <span className="mgr-counter-num">{counts[s]}</span>
          <span className="mgr-counter-label">{LABELS[s]}</span>
        </div>
      ))}
    </div>
  );
}
