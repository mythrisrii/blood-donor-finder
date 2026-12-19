import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import Alert from '../components/Alert.jsx';
import Spinner from '../components/Spinner.jsx';
import BloodGroupSelect from '../components/BloodGroupSelect.jsx';
import DonorCard from '../components/DonorCard.jsx';
import { formatDate } from '../utils/format.js';

const DEFAULT_FILTERS = { bloodGroup: '', city: '', availableOnly: true };

export default function SearchPage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS); // what is typed in the form
  const [applied, setApplied] = useState(DEFAULT_FILTERS); // what was actually searched
  const [reloadKey, setReloadKey] = useState(0); // bump to search again
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState(null);

  // Runs on first load, and whenever the applied filters change or reloadKey changes.
  useEffect(() => {
    let ignore = false; // prevents an old, slow response from overwriting a newer one
    setLoading(true);
    setError('');
    api
      .searchDonors({
        bloodGroup: applied.bloodGroup,
        city: applied.city.trim(),
        availableOnly: applied.availableOnly ? 'true' : 'false',
      })
      .then((data) => {
        if (!ignore) setDonors(data.donors);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [applied, reloadKey]);

  const handleSubmit = (event) => {
    event.preventDefault();
    setNotice('');
    setApplied({ ...filters });
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    setApplied(DEFAULT_FILTERS);
    setNotice('');
  };

  const handleToggle = async (donor, nextValue) => {
    setBusyId(donor.id);
    setError('');
    try {
      await api.setAvailability(donor.id, nextValue);
      setNotice(`${donor.name} is now marked as ${nextValue ? 'available' : 'unavailable'}.`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDonate = async (donor) => {
    if (!window.confirm(`Record a donation today for ${donor.name}? This starts a 90-day cooldown.`)) {
      return;
    }
    setBusyId(donor.id);
    setError('');
    try {
      const { donor: updated } = await api.recordDonation(donor.id);
      setNotice(
        `Donation recorded for ${updated.name}. They can donate again on ${formatDate(
          updated.nextEligibleDate
        )} and are hidden from "available" searches until then.`
      );
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="container page">
      <h1>Find a blood donor</h1>
      <p className="lead">Search by blood group and city. Donors in their 90-day rest period are hidden by default.</p>

      <form className="card filter-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="bloodGroup">Blood group</label>
          <BloodGroupSelect
            id="bloodGroup"
            value={filters.bloodGroup}
            anyLabel="Any blood group"
            onChange={(bloodGroup) => setFilters({ ...filters, bloodGroup })}
          />
        </div>
        <div className="field">
          <label htmlFor="city">City</label>
          <input
            id="city"
            type="text"
            placeholder="e.g. Hyderabad"
            value={filters.city}
            onChange={(e) => setFilters({ ...filters, city: e.target.value })}
          />
        </div>
        <label className="checkbox" htmlFor="availableOnly">
          <input
            id="availableOnly"
            type="checkbox"
            checked={filters.availableOnly}
            onChange={(e) => setFilters({ ...filters, availableOnly: e.target.checked })}
          />
          Only donors who can donate now
        </label>
        <div className="actions">
          <button type="submit" className="btn btn-primary">Search</button>
          <button type="button" className="btn btn-secondary" onClick={handleReset}>Reset</button>
        </div>
      </form>

      <Alert type="error" onClose={() => setError('')}>{error}</Alert>
      <Alert type="success" onClose={() => setNotice('')}>{notice}</Alert>

      {loading ? (
        <Spinner label="Searching donors…" />
      ) : donors.length === 0 ? (
        <div className="empty">
          <p>No donors match these filters.</p>
          <p className="meta">Try another city, or untick "Only donors who can donate now".</p>
        </div>
      ) : (
        <>
          <p className="result-count" aria-live="polite">
            {donors.length} donor{donors.length > 1 ? 's' : ''} found
          </p>
          <div className="grid">
            {donors.map((donor) => (
              <DonorCard
                key={donor.id}
                donor={donor}
                busy={busyId === donor.id}
                onToggle={handleToggle}
                onDonate={handleDonate}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
