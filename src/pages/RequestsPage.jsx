import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import Alert from '../components/Alert.jsx';
import Spinner from '../components/Spinner.jsx';
import BloodGroupSelect from '../components/BloodGroupSelect.jsx';
import RequestCard from '../components/RequestCard.jsx';
import { BLOOD_GROUPS, PHONE_REGEX, URGENCY_LEVELS } from '../constants.js';
import { cleanPhone } from '../utils/format.js';

const EMPTY_FORM = {
  patientName: '', bloodGroup: '', city: '', hospital: '',
  unitsNeeded: 1, urgency: 'high', contactPhone: '', notes: '',
};

function validate(form) {
  const errors = {};
  if (form.patientName.trim().length < 2) errors.patientName = 'Enter the patient name';
  if (!BLOOD_GROUPS.includes(form.bloodGroup)) errors.bloodGroup = 'Select a blood group';
  if (form.city.trim().length < 2) errors.city = 'Enter the city';
  if (!form.hospital.trim()) errors.hospital = 'Enter the hospital name';
  const units = Number(form.unitsNeeded);
  if (!Number.isInteger(units) || units < 1 || units > 10) errors.unitsNeeded = 'Units must be 1 to 10';
  if (!PHONE_REGEX.test(cleanPhone(form.contactPhone))) {
    errors.contactPhone = 'Enter a valid 10-digit mobile number';
  }
  return errors;
}

export default function RequestsPage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [filters, setFilters] = useState({ status: 'open', bloodGroup: '', city: '' });
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const [matches, setMatches] = useState({}); // { [requestId]: [donor, ...] }
  const [matchesLoadingId, setMatchesLoadingId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Reload the board when a filter changes or after we post / fulfil a request.
  useEffect(() => {
    let ignore = false;
    setLoading(true);
    api
      .listRequests({ status: filters.status, bloodGroup: filters.bloodGroup, city: filters.city.trim() })
      .then((data) => {
        if (!ignore) setRequests(data.requests);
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
  }, [filters, reloadKey]);

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    if (formErrors[name]) setFormErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    const found = validate(form);
    setFormErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await api.createRequest({
        ...form,
        patientName: form.patientName.trim(),
        city: form.city.trim(),
        hospital: form.hospital.trim(),
        unitsNeeded: Number(form.unitsNeeded),
        contactPhone: cleanPhone(form.contactPhone),
        notes: form.notes.trim(),
      });
      setForm(EMPTY_FORM);
      setNotice('Request posted. It is now on the urgent board.');
      setFilters((f) => ({ ...f, status: 'open' }));
      setReloadKey((k) => k + 1);
    } catch (err) {
      if (err.details) setFormErrors(err.details);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFulfil = async (request) => {
    setBusyId(request.id);
    setError('');
    try {
      await api.fulfilRequest(request.id);
      setNotice(`Request for ${request.patientName} marked as fulfilled.`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleFindMatches = async (request) => {
    setMatchesLoadingId(request.id);
    setError('');
    try {
      const data = await api.findMatches(request.id);
      setMatches((current) => ({ ...current, [request.id]: data.donors }));
    } catch (err) {
      setError(err.message);
    } finally {
      setMatchesLoadingId(null);
    }
  };

  return (
    <section className="container page">
      <h1>Urgent blood requests</h1>
      <p className="lead">Post a request, or help someone who is waiting. Most urgent requests appear first.</p>

      <Alert type="error" onClose={() => setError('')}>{error}</Alert>
      <Alert type="success" onClose={() => setNotice('')}>{notice}</Alert>

      <div className="two-col">
        <form className="card form" onSubmit={handleSubmit} noValidate>
          <h2>Post a request</h2>

          <div className="field">
            <label htmlFor="patientName">Patient name</label>
            <input id="patientName" type="text" value={form.patientName}
              onChange={(e) => setField('patientName', e.target.value)} aria-invalid={Boolean(formErrors.patientName)} />
            {formErrors.patientName && <p className="field-error">{formErrors.patientName}</p>}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="req-bloodGroup">Blood group</label>
              <BloodGroupSelect id="req-bloodGroup" value={form.bloodGroup}
                onChange={(v) => setField('bloodGroup', v)} aria-invalid={Boolean(formErrors.bloodGroup)} />
              {formErrors.bloodGroup && <p className="field-error">{formErrors.bloodGroup}</p>}
            </div>
            <div className="field">
              <label htmlFor="unitsNeeded">Units needed</label>
              <input id="unitsNeeded" type="number" min="1" max="10" value={form.unitsNeeded}
                onChange={(e) => setField('unitsNeeded', e.target.value)} aria-invalid={Boolean(formErrors.unitsNeeded)} />
              {formErrors.unitsNeeded && <p className="field-error">{formErrors.unitsNeeded}</p>}
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="req-city">City</label>
              <input id="req-city" type="text" value={form.city}
                onChange={(e) => setField('city', e.target.value)} aria-invalid={Boolean(formErrors.city)} />
              {formErrors.city && <p className="field-error">{formErrors.city}</p>}
            </div>
            <div className="field">
              <label htmlFor="urgency">Urgency</label>
              <select id="urgency" value={form.urgency} onChange={(e) => setField('urgency', e.target.value)}>
                {URGENCY_LEVELS.map((level) => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="hospital">Hospital</label>
            <input id="hospital" type="text" value={form.hospital}
              onChange={(e) => setField('hospital', e.target.value)} aria-invalid={Boolean(formErrors.hospital)} />
            {formErrors.hospital && <p className="field-error">{formErrors.hospital}</p>}
          </div>

          <div className="field">
            <label htmlFor="contactPhone">Contact number</label>
            <input id="contactPhone" type="tel" inputMode="numeric" value={form.contactPhone}
              onChange={(e) => setField('contactPhone', e.target.value)} aria-invalid={Boolean(formErrors.contactPhone)} />
            {formErrors.contactPhone && <p className="field-error">{formErrors.contactPhone}</p>}
          </div>

          <div className="field">
            <label htmlFor="notes">Notes (optional)</label>
            <textarea id="notes" rows="2" maxLength="300" value={form.notes}
              onChange={(e) => setField('notes', e.target.value)} />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Posting…' : 'Post request'}
          </button>
        </form>

        <div>
          <div className="card filter-form board-filters">
            <div className="field">
              <label htmlFor="status">Show</label>
              <select id="status" value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
                <option value="open">Open requests</option>
                <option value="fulfilled">Fulfilled</option>
                <option value="all">All</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="board-bloodGroup">Blood group</label>
              <BloodGroupSelect id="board-bloodGroup" value={filters.bloodGroup} anyLabel="Any"
                onChange={(bloodGroup) => setFilters({ ...filters, bloodGroup })} />
            </div>
            <div className="field">
              <label htmlFor="board-city">City</label>
              <input id="board-city" type="text" placeholder="Any city" value={filters.city}
                onChange={(e) => setFilters({ ...filters, city: e.target.value })} />
            </div>
          </div>

          {loading ? (
            <Spinner label="Loading requests…" />
          ) : requests.length === 0 ? (
            <div className="empty"><p>No requests match these filters.</p></div>
          ) : (
            <div className="stack">
              {requests.map((request) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  busy={busyId === request.id}
                  matches={matches[request.id]}
                  matchesLoading={matchesLoadingId === request.id}
                  onFulfil={handleFulfil}
                  onFindMatches={handleFindMatches}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
