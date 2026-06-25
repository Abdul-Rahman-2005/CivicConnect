import { useEffect, useState } from 'react';
import SearchableSelect from './SearchableSelect';
import { apiFetch } from '@/utils/api';
import { Loader2 } from 'lucide-react';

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
  const [loading, setLoading] = useState({ states: false, districts: false, cities: false });
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    setLoading(prev => ({ ...prev, states: true }));
    setFetchError('');
    apiFetch('/api/regions/states')
      .then(r => {
        const data = r && Array.isArray(r.data) ? r.data : [];
        setStates(data.map(s => (s && typeof s === 'object' ? s.name : String(s))).filter(Boolean));
      })
      .catch(err => {
        console.error(err);
        setFetchError('Failed to load states.');
      })
      .finally(() => {
        setLoading(prev => ({ ...prev, states: false }));
      });
  }, []);

  useEffect(() => {
    if (stateValue) {
      setLoading(prev => ({ ...prev, districts: true }));
      setFetchError('');
      apiFetch(`/api/regions/districts/${stateValue}`)
        .then(r => {
          const data = r && Array.isArray(r.data) ? r.data : [];
          setDistricts(data.map(d => (d && typeof d === 'object' ? d.name : String(d))).filter(Boolean));
        })
        .catch(err => {
          console.error(err);
          setFetchError('Failed to load districts.');
        })
        .finally(() => {
          setLoading(prev => ({ ...prev, districts: false }));
        });
    } else {
      setDistricts([]);
      setCities([]);
    }
  }, [stateValue]);

  useEffect(() => {
    if (districtValue) {
      setLoading(prev => ({ ...prev, cities: true }));
      setFetchError('');
      apiFetch(`/api/regions/cities/${districtValue}`)
        .then(r => {
          const data = r && Array.isArray(r.data) ? r.data : [];
          setCities(data.map(c => (c && typeof c === 'object' ? c.name : String(c))).filter(Boolean));
        })
        .catch(err => {
          console.error(err);
          setFetchError('Failed to load cities.');
        })
        .finally(() => {
          setLoading(prev => ({ ...prev, cities: false }));
        });
    } else {
      setCities([]);
    }
  }, [districtValue]);

  const districtDisabled = disabled || !stateValue || loading.states || loading.districts;
  const cityDisabled = disabled || !stateValue || !districtValue || loading.districts || loading.cities;

  return (
    <>
      {fetchError && (
        <div className="col-span-full text-xs font-semibold text-brand-red mb-1 bg-brand-red/10 border border-brand-red/20 px-3 py-2 rounded-xl">
          {fetchError}
        </div>
      )}

      <div className="relative w-full">
        <SearchableSelect
          placeholder={loading.states ? "Loading States..." : "State"}
          value={stateValue}
          options={states}
          disabled={disabled || loading.states}
          error={errors.state}
          onChange={(s) => onChange({ state: s, district: '', city: '' })}
        />
        {loading.states && (
          <Loader2 className="absolute right-9 top-[13px] w-4 h-4 animate-spin text-brand-gold pointer-events-none" />
        )}
      </div>

      <div className="relative w-full">
        <SearchableSelect
          placeholder={loading.districts ? "Loading Districts..." : "District"}
          value={districtValue}
          options={districts}
          disabled={districtDisabled}
          error={errors.district}
          onChange={(d) => onChange({ district: d, city: '' })}
        />
        {loading.districts && (
          <Loader2 className="absolute right-9 top-[13px] w-4 h-4 animate-spin text-brand-gold pointer-events-none" />
        )}
      </div>

      <div className="relative w-full">
        <SearchableSelect
          placeholder={loading.cities ? "Loading Cities..." : "City/Panchayat"}
          value={cityValue}
          options={cities}
          disabled={cityDisabled}
          error={errors.city}
          onChange={(c) => onChange({ city: c })}
        />
        {loading.cities && (
          <Loader2 className="absolute right-9 top-[13px] w-4 h-4 animate-spin text-brand-gold pointer-events-none" />
        )}
      </div>
    </>
  );
}
