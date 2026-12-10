import React, { useMemo } from 'react';
import { MapPin, Navigation } from 'lucide-react';
import { useMockState, recommendBanks } from '../../data/mockService';
import { formatDateTime } from '../../utils/formatters';

export default function BankFinder({ request }) {
  const state = useMockState();
  const suggestions = useMemo(() => recommendBanks(request, state), [request, state]);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Nearby eligible blood banks</div>
          <div className="card-subtitle">Ranked by distance and confirmed stock availability — recommendation only, not automatic approval</div>
        </div>
      </div>
      <div className="card-body role-stack">
        {suggestions.length === 0 ? (
          <div className="empty-state">No matching stock was confirmed. This request needs further coordination.</div>
        ) : (
          <div className="bank-finder-grid">
            {suggestions.map((entry, index) => (
              <div key={entry.bank.id} className="bank-finder-card">
                <div className="bank-finder-rank">#{index + 1} {index === 0 ? 'Nearest' : 'Second nearest'}</div>
                <h4>{entry.bank.name}</h4>
                <div className="bank-finder-line"><Navigation size={14} /> {entry.distanceKm ?? '—'} km away</div>
                <div className="bank-finder-line"><MapPin size={14} /> {entry.bank.address}, {entry.bank.city}</div>
                <div className="bank-finder-line"><span className={`badge ${entry.bank.type === 'government' ? 'badge-info' : 'badge-neutral'}`}>{entry.bank.type}</span></div>
                <dl className="bank-finder-facts">
                  <div><dt>Available units</dt><dd>{entry.availableUnits}</dd></div>
                  <div><dt>Earliest expiry</dt><dd>{formatDateTime(entry.expiryDate)}</dd></div>
                  <div><dt>Contact</dt><dd>{entry.bank.contact}</dd></div>
                  <div><dt>Last updated</dt><dd>{formatDateTime(entry.updatedAt)}</dd></div>
                </dl>
                <p className="form-hint">Availability status is confirmed from the shared ledger. The alternative institution must confirm before any transfer.</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
