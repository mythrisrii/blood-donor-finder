import { BLOOD_GROUPS } from '../constants.js';

export default function BloodGroupSelect({ id, value, onChange, anyLabel, ...rest }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      {anyLabel ? <option value="">{anyLabel}</option> : <option value="">Select…</option>}
      {BLOOD_GROUPS.map((group) => (
        <option key={group} value={group}>
          {group}
        </option>
      ))}
    </select>
  );
}
