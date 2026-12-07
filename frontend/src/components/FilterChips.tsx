type Option = { id: string; label: string; count?: number };

type Props = {
  label: string;
  options: Option[];
  selected: string[];
  onToggle: (id: string) => void;
};

export default function FilterChips({ label, options, selected, onToggle }: Props) {
  return (
    <div className="mgr-chip-group" role="group" aria-label={label}>
      <span className="mgr-chip-group-label">{label}</span>
      {options.length === 0 && <span className="mgr-chip-empty">—</span>}
      {options.map((o) => {
        const active = selected.includes(o.id);
        const disabled = o.count === 0;
        return (
          <button
            key={o.id}
            type="button"
            className={`mgr-chip${active ? ' is-active' : ''}${disabled ? ' is-empty' : ''}`}
            aria-pressed={active}
            aria-disabled={disabled || undefined}
            onClick={() => onToggle(o.id)}
          >
            <span>{o.label}</span>
            {typeof o.count === 'number' && <span className="mgr-chip-count">{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
