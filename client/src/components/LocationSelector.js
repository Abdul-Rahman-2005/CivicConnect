import { useEffect, useState } from 'react';
import SearchableSelect from './SearchableSelect';
import { apiFetch } from '../utils/api';

/**
 * Cascading state → district → city/panchayat. Fetches data from backend APIs.
 */
export default function LocationSelector({
  state: stateValue,
  district: districtValue,
  city: cityValue,
  onChange,
  errors = {},
  disabled = false,
}) {
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [cities, setCities] = useState([]);

  useEffect(() => {
    apiFetch('/api/regions/states')
      .then(r => setStates(r.data.map(s => s.name)))
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (stateValue) {
      apiFetch(`/api/regions/districts/${stateValue}`)
        .then(r => setDistricts(r.data.map(d => d.name)))
        .catch(console.error);
    } else {
      setDistricts([]);
    }
  }, [stateValue]);

  useEffect(() => {
    if (districtValue) {
      apiFetch(`/api/regions/cities/${districtValue}`)
        .then(r => setCities(r.data))
        .catch(console.error);
    } else {
      setCities([]);
    }
  }, [districtValue]);

  const districtDisabled = disabled || !stateValue;
  const cityDisabled = disabled || !stateValue || !districtValue;

  return (
    <>
      <SearchableSelect
        placeholder="State"
        value={stateValue}
        options={states}
        disabled={disabled}
        error={errors.state}
        onChange={(s) => onChange({ state: s, district: '', city: '' })}
      />
      <SearchableSelect
        placeholder="District"
        value={districtValue}
        options={districts}
        disabled={districtDisabled}
        error={errors.district}
        onChange={(d) => onChange({ district: d, city: '' })}
      />
      <SearchableSelect
        placeholder="City/Panchayat"
        value={cityValue}
        options={cities}
        disabled={cityDisabled}
        error={errors.city}
        onChange={(c) => onChange({ city: c })}
      />
    </>
  );
}
