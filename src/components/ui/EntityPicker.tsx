import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { normalizeName } from '../../utils/normalization/normalize';

export interface EntityOption {
  id: string;
  name: string;
  normalizedName: string;
}

interface EntityPickerProps {
  id: string;
  label: string;
  options: EntityOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  onCreateInline: (name: string) => Promise<EntityOption>;
  placeholder?: string;
}

export function EntityPicker({
  id,
  label,
  options,
  selectedId,
  onSelect,
  onCreateInline,
  placeholder = 'Search or type new...',
}: EntityPickerProps) {
  const selected = useMemo(
    () => options.find((opt) => opt.id === selectedId) ?? null,
    [options, selectedId],
  );

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const norm = normalizeName(query);
    if (!norm) return options;
    return options.filter((opt) => opt.normalizedName.includes(norm));
  }, [options, query]);

  const exactMatch = useMemo(() => {
    const norm = normalizeName(query);
    if (!norm) return true;
    return options.some((opt) => opt.normalizedName === norm);
  }, [options, query]);

  const handleCreate = async () => {
    const trimmed = query.trim();
    if (!trimmed || creating) return;
    setCreating(true);
    setError(null);
    try {
      const created = await onCreateInline(trimmed);
      onSelect(created.id);
      setQuery('');
      setIsOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create item.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="field-group">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="picker-box">
        <input
          id={id}
          type="text"
          className="text-input"
          value={isOpen ? query : (selected?.name ?? query)}
          placeholder={placeholder}
          onFocus={() => {
            setIsOpen(true);
            setQuery('');
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          aria-expanded={isOpen}
          autoComplete="off"
        />
        {isOpen && (
          <div className="picker-dropdown" role="listbox" aria-label={`${label} options`}>
            {filtered.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={opt.id === selectedId}
                className={`picker-option${opt.id === selectedId ? ' picker-option--selected' : ''}`}
                onClick={() => {
                  onSelect(opt.id);
                  setQuery('');
                  setIsOpen(false);
                  setError(null);
                }}
              >
                {opt.name}
              </button>
            ))}

            {!exactMatch && query.trim().length > 0 && (
              <button
                type="button"
                className="picker-create-btn"
                disabled={creating}
                onClick={() => {
                  void handleCreate();
                }}
              >
                <Plus size={16} aria-hidden="true" />
                <span>{creating ? 'Creating...' : `Create "${query.trim()}"`}</span>
              </button>
            )}

            {filtered.length === 0 && exactMatch && (
              <div className="picker-empty">No matches</div>
            )}

            <button
              type="button"
              className="picker-close-btn"
              onClick={() => {
                setIsOpen(false);
                setQuery('');
              }}
            >
              Close
            </button>
          </div>
        )}
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
