import { useState } from 'react';
import type { Catalog } from '../api/client';

export default function ResultsPagination({ page, onChange, label = 'Model pages' }: {
  page: Catalog['page'];
  label?: string;
  onChange: (value: { skip: number; limit: number }) => void;
}) {
  const totalPages = page.limit === 0 ? 1 : Math.max(1, Math.ceil(page.total / page.limit));
  const currentPage = page.limit === 0 ? 1 : Math.floor(page.skip / page.limit) + 1;
  const [draft, setDraft] = useState<string | null>(null);
  const go = (number: number) => {
    const target = Math.max(1, Math.min(totalPages, number));
    setDraft(null);
    onChange({ skip: (target - 1) * page.limit, limit: page.limit });
  };
  const commit = () => {
    if (draft !== null && /^\d+$/.test(draft) && Number.isSafeInteger(Number(draft))) go(Number(draft));
    else setDraft(null);
  };
  return <nav className="results-pagination" aria-label={label}>
    <label className="page-size">Cards per page
      <select aria-label="Cards per page" value={page.limit} onChange={event => { setDraft(null); onChange({ skip: 0, limit: Number(event.target.value) }); }}>
        {[12, 24, 48, 96, 0].map(size => <option key={size} value={size}>{size || 'All'}</option>)}
      </select>
    </label>
    <label className="page-jump">Page
      <input aria-label="Page number" inputMode="numeric" value={draft ?? currentPage} disabled={page.total === 0} onChange={event => setDraft(event.target.value)} onBlur={commit} onKeyDown={event => {
        if (event.key === 'Enter') { event.preventDefault(); commit(); }
        if (event.key === 'Escape') setDraft(null);
      }} />
      <span>of {totalPages}</span>
    </label>
    <div className="page-navigation">
      {([
        ['first', 'First page', 1, currentPage === 1],
        ['previous', 'Previous page', currentPage - 1, currentPage === 1],
        ['next', 'Next page', currentPage + 1, currentPage === totalPages],
        ['last', 'Last page', totalPages, currentPage === totalPages],
      ] as const).map(([icon, label, target, disabled]) => <button key={icon} type="button" aria-label={label} title={label} disabled={disabled} onClick={() => go(target)}><span className={`page-icon page-icon--${icon}`} aria-hidden="true" /></button>)}
    </div>
  </nav>;
}
