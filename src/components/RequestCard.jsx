import { formatDate } from '../utils/format.js';

export default function RequestCard({ request, busy, matches, matchesLoading, onFulfil, onFindMatches }) {
  const open = request.status === 'open';

  return (
    <article className={`card request-card urgency-${request.urgency}`}>
      <div className="request-top">
        <span className="blood-badge" aria-label={`Blood group ${request.bloodGroup}`}>
          {request.bloodGroup}
        </span>
        <div className="request-title">
          <h3>{request.patientName}</h3>
          <p className="meta">
            {request.hospital}, {request.city}
          </p>
        </div>
        <span className={`pill pill-${request.urgency}`}>{request.urgency}</span>
      </div>

      <p>
        <strong>{request.unitsNeeded}</strong> unit{request.unitsNeeded > 1 ? 's' : ''} needed
        {request.notes ? ` — ${request.notes}` : ''}
      </p>
      <p className="meta">
        Posted {formatDate(request.createdAt)}
        {!open && ` · Fulfilled ${formatDate(request.fulfilledAt)}`}
      </p>
      <p>
        <a className="phone" href={`tel:${request.contactPhone}`}>
          📞 {request.contactPhone}
        </a>
      </p>

      {open && (
        <div className="actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={matchesLoading}
            onClick={() => onFindMatches(request)}
          >
            {matchesLoading ? 'Searching…' : 'Find matching donors'}
          </button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => onFulfil(request)}>
            Mark fulfilled
          </button>
        </div>
      )}

      {matches && (
        <div className="matches">
          <h4>
            {matches.length
              ? `${matches.length} matching donor${matches.length > 1 ? 's' : ''} in ${request.city}`
              : `No available ${request.bloodGroup} donors found in ${request.city}`}
          </h4>
          <ul>
            {matches.map((donor) => (
              <li key={donor.id}>
                {donor.name} · <a className="phone" href={`tel:${donor.phone}`}>{donor.phone}</a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
