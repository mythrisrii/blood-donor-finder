import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import Alert from '../components/Alert.jsx';
import BloodGroupSelect from '../components/BloodGroupSelect.jsx';
import { BLOOD_GROUPS, PHONE_REGEX } from '../constants.js';
import { cleanPhone } from '../utils/format.js';

const EMPTY_FORM = { name: '', bloodGroup: '', city: '', phone: '', age: '' };

// Quick checks in the browser. The server repeats these (never trust the client).
function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Enter your full name (at least 2 characters)';
  if (!BLOOD_GROUPS.includes(form.bloodGroup)) errors.bloodGroup = 'Select a blood group';
  if (form.city.trim().length < 2) errors.city = 'Enter your city';
  if (!PHONE_REGEX.test(cleanPhone(form.phone))) {
    errors.phone = 'Enter a valid 10-digit mobile number';
  }
  const age = Number(form.age);
  if (!Number.isInteger(age) || age < 18 || age > 65) errors.age = 'Age must be between 18 and 65';
  return errors;
}

export default function RegisterPage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [registered, setRegistered] = useState(null);

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    setRegistered(null);

    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const { donor } = await api.registerDonor({
        name: form.name.trim(),
        bloodGroup: form.bloodGroup,
        city: form.city.trim(),
        phone: cleanPhone(form.phone),
        age: Number(form.age),
      });
      setRegistered(donor);
      setForm(EMPTY_FORM);
    } catch (err) {
      if (err.details) setErrors(err.details); // field-level messages from the server
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="container page narrow">
      <h1>Become a donor</h1>
      <p className="lead">Register once. People in need can find you by blood group and city.</p>

      {registered && (
        <Alert type="success" onClose={() => setRegistered(null)}>
          Thank you, {registered.name}! You are now listed as a {registered.bloodGroup} donor in{' '}
          {registered.city}. <Link to="/">Go to the donor search</Link>
        </Alert>
      )}
      <Alert type="error" onClose={() => setServerError('')}>{serverError}</Alert>

      <form className="card form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="name">Full name</label>
          <input id="name" type="text" value={form.name} onChange={(e) => setField('name', e.target.value)}
            aria-invalid={Boolean(errors.name)} autoComplete="name" />
          {errors.name && <p className="field-error">{errors.name}</p>}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="reg-bloodGroup">Blood group</label>
            <BloodGroupSelect id="reg-bloodGroup" value={form.bloodGroup}
              onChange={(v) => setField('bloodGroup', v)} aria-invalid={Boolean(errors.bloodGroup)} />
            {errors.bloodGroup && <p className="field-error">{errors.bloodGroup}</p>}
          </div>
          <div className="field">
            <label htmlFor="age">Age</label>
            <input id="age" type="number" min="18" max="65" value={form.age}
              onChange={(e) => setField('age', e.target.value)} aria-invalid={Boolean(errors.age)} />
            {errors.age && <p className="field-error">{errors.age}</p>}
          </div>
        </div>

        <div className="field">
          <label htmlFor="reg-city">City</label>
          <input id="reg-city" type="text" value={form.city} onChange={(e) => setField('city', e.target.value)}
            aria-invalid={Boolean(errors.city)} autoComplete="address-level2" />
          {errors.city && <p className="field-error">{errors.city}</p>}
        </div>

        <div className="field">
          <label htmlFor="phone">Mobile number</label>
          <input id="phone" type="tel" inputMode="numeric" placeholder="10-digit number" value={form.phone}
            onChange={(e) => setField('phone', e.target.value)} aria-invalid={Boolean(errors.phone)}
            autoComplete="tel" />
          {errors.phone && <p className="field-error">{errors.phone}</p>}
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Registering…' : 'Register as donor'}
        </button>
      </form>
    </section>
  );
}
