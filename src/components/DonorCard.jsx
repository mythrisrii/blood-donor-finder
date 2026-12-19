import { formatDate } from '../utils/format.js';

function getStatus(donor) {
  if (!donor.isAvailable) return { label: 'Not available', tone: 'muted' };
  const next = donor.nextEligibleDate ? new Date(donor.nextEligibleDate) : null;
  if (next && next > new Date()) {
    return { label: `In cooldown until ${formatDate(next)}`, tone: 'warn' };
  }
  return { label: 'Available to donate', tone: 'ok' };
}

export default function DonorCard({ donor, busy, onToggle, onDonate }) {
  const status = getStatus(donor);
  const inCooldown = status.tone === 'warn';

  return (
    <article className="card donor-card">
      <div className="donor-top">
        <span className="blood-badge" aria-label={`Blood group ${donor.bloodGroup}`}>
          {donor.bloodGroup}
        </span>
        <div>
          <h3>{donor.name}</h3>
          <p className="meta">
            {donor.city} · {donor.age} yrs
          </p>
        </div>
      </div>

      <p className={`status status-${status.tone}`}>{status.label}</p>
      <p className="meta">Last donation: {formatDate(donor.lastDonationDate)}</p>
      <p>
        <a className="phone" href={`tel:${donor.phone}`}>
          📞 {donor.phone}
        </a>
      </p>

      <div className="actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy}
          onClick={() => onToggle(donor, !donor.isAvailable)}
        >
          {donor.isAvailable ? 'Mark unavailable' : 'Mark available'}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || inCooldown}
          title={inCooldown ? 'This donor is still in the 90-day cooldown' : undefined}
          onClick={() => onDonate(donor)}
        >
          Record donation
        </button>
      </div>
    </article>
  );
}
