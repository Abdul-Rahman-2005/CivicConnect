'use client';

import { useEffect, useState, useCallback } from 'react';
import DashboardLayout from '@/components/ui/DashboardLayout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import ProtectedRoute from '@/components/ProtectedRoute';
import { apiFetch } from '@/utils/api';
import { 
  MapPin, Plus, Search, Edit2, Check, X, Loader2, 
  Eye, ToggleLeft, ToggleRight, ArrowRight, ShieldCheck, ChevronRight 
} from 'lucide-react';
import { cn } from '@/utils/cn';

export default function AdminLocationsPage() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <LocationsContent />
    </ProtectedRoute>
  );
}

function LocationsContent() {
  // Navigation & Hierarchy States
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [cities, setCities] = useState([]);

  const [selectedState, setSelectedState] = useState(null);
  const [selectedDistrict, setSelectedDistrict] = useState(null);

  // Loading states
  const [loading, setLoading] = useState({ states: false, districts: false, cities: false, action: false });
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  // Modals / Forms
  const [activeForm, setActiveForm] = useState(null); // 'add-district', 'add-city', 'edit-state', 'edit-district', 'edit-city'
  const [editItem, setEditItem] = useState(null); // Item being edited
  const [formFields, setFormFields] = useState({ name: '', code: '', type: 'state' });

  // Fetch States on Load
  const fetchStates = useCallback(async () => {
    setLoading(prev => ({ ...prev, states: true }));
    try {
      const res = await apiFetch('/api/admin/regions/states');
      setStates(res.data || []);
    } catch (err) {
      console.error(err);
      setMsg({ type: 'error', text: 'Failed to fetch states.' });
    } finally {
      setLoading(prev => ({ ...prev, states: false }));
    }
  }, []);

  useEffect(() => {
    fetchStates();
  }, [fetchStates]);

  // Fetch Districts when selectedState changes
  const fetchDistricts = useCallback(async (stateName) => {
    setLoading(prev => ({ ...prev, districts: true }));
    try {
      const res = await apiFetch(`/api/admin/regions/districts/${stateName}`);
      setDistricts(res.data || []);
      setSelectedDistrict(null);
      setCities([]);
    } catch (err) {
      console.error(err);
      setMsg({ type: 'error', text: 'Failed to fetch districts.' });
    } finally {
      setLoading(prev => ({ ...prev, districts: false }));
    }
  }, []);

  const handleSelectState = (state) => {
    setSelectedState(state);
    fetchDistricts(state.name);
  };

  // Fetch Cities when selectedDistrict changes
  const fetchCities = useCallback(async (districtName) => {
    setLoading(prev => ({ ...prev, cities: true }));
    try {
      const res = await apiFetch(`/api/admin/regions/cities/${districtName}`);
      setCities(res.data || []);
    } catch (err) {
      console.error(err);
      setMsg({ type: 'error', text: 'Failed to fetch cities.' });
    } finally {
      setLoading(prev => ({ ...prev, cities: false }));
    }
  }, []);

  const handleSelectDistrict = (district) => {
    setSelectedDistrict(district);
    fetchCities(district.name);
  };

  // Handle Search
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }
    setIsSearching(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await apiFetch(`/api/admin/regions/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchResults(res.data);
    } catch (err) {
      console.error(err);
      setMsg({ type: 'error', text: 'Search failed.' });
    } finally {
      setIsSearching(false);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSearchResults(null);
  };

  // Toggle Active Status
  const handleToggleActive = async (type, item) => {
    setLoading(prev => ({ ...prev, action: true }));
    const newStatus = !item.isActive;
    const urlMap = {
      state: `/api/admin/regions/states/${item._id}`,
      district: `/api/admin/regions/districts/${item._id}`,
      city: `/api/admin/regions/cities/${item._id}`
    };

    try {
      await apiFetch(urlMap[type], {
        method: 'PATCH',
        body: JSON.stringify({ isActive: newStatus })
      });

      setMsg({ type: 'success', text: `${type.charAt(0).toUpperCase() + type.slice(1)} status updated.` });
      
      // Refresh local list
      if (type === 'state') {
        fetchStates();
        if (selectedState && selectedState._id === item._id) {
          setSelectedState(prev => ({ ...prev, isActive: newStatus }));
        }
      } else if (type === 'district') {
        if (selectedState) fetchDistricts(selectedState.name);
      } else if (type === 'city') {
        if (selectedDistrict) fetchCities(selectedDistrict.name);
      }

      // Refresh search if search is active
      if (searchQuery.trim()) {
        const res = await apiFetch(`/api/admin/regions/search?q=${encodeURIComponent(searchQuery)}`);
        setSearchResults(res.data);
      }
    } catch (err) {
      console.error(err);
      setMsg({ type: 'error', text: err.message || 'Operation failed.' });
    } finally {
      setLoading(prev => ({ ...prev, action: false }));
    }
  };

  // Add District / City Submit
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(prev => ({ ...prev, action: true }));
    setMsg({ type: '', text: '' });

    try {
      if (activeForm === 'add-district') {
        await apiFetch('/api/admin/regions/districts', {
          method: 'POST',
          body: JSON.stringify({
            name: formFields.name,
            stateName: selectedState.name,
            stateCode: selectedState.code
          })
        });
        setMsg({ type: 'success', text: 'District added successfully.' });
        fetchDistricts(selectedState.name);
      } else if (activeForm === 'add-city') {
        await apiFetch('/api/admin/regions/cities', {
          method: 'POST',
          body: JSON.stringify({
            name: formFields.name,
            districtName: selectedDistrict.name,
            stateName: selectedState.name
          })
        });
        setMsg({ type: 'success', text: 'City added successfully.' });
        fetchCities(selectedDistrict.name);
      } else if (activeForm.startsWith('edit-')) {
        const type = activeForm.replace('edit-', '');
        const urlMap = {
          state: `/api/admin/regions/states/${editItem._id}`,
          district: `/api/admin/regions/districts/${editItem._id}`,
          city: `/api/admin/regions/cities/${editItem._id}`
        };
        const bodyMap = {
          state: { name: formFields.name, code: formFields.code, type: formFields.type },
          district: { name: formFields.name },
          city: { name: formFields.name }
        };

        await apiFetch(urlMap[type], {
          method: 'PATCH',
          body: JSON.stringify(bodyMap[type])
        });

        setMsg({ type: 'success', text: 'Renamed successfully.' });
        
        // Refresh local data
        if (type === 'state') {
          fetchStates();
          if (selectedState && selectedState._id === editItem._id) {
            setSelectedState(prev => ({ ...prev, name: formFields.name }));
          }
        } else if (type === 'district') {
          if (selectedState) fetchDistricts(selectedState.name);
        } else if (type === 'city') {
          if (selectedDistrict) fetchCities(selectedDistrict.name);
        }

        if (searchQuery.trim()) {
          const res = await apiFetch(`/api/admin/regions/search?q=${encodeURIComponent(searchQuery)}`);
          setSearchResults(res.data);
        }
      }

      // Reset
      setActiveForm(null);
      setEditItem(null);
      setFormFields({ name: '', code: '', type: 'state' });
    } catch (err) {
      console.error(err);
      setMsg({ type: 'error', text: err.message || 'Operation failed.' });
    } finally {
      setLoading(prev => ({ ...prev, action: false }));
    }
  };

  const startEdit = (type, item) => {
    setEditItem(item);
    setActiveForm(`edit-${type}`);
    setFormFields({
      name: item.name,
      code: item.code || '',
      type: item.type || 'state'
    });
  };

  const startAddDistrict = () => {
    setActiveForm('add-district');
    setFormFields({ name: '', code: '', type: 'state' });
  };

  const startAddCity = () => {
    setActiveForm('add-city');
    setFormFields({ name: '', code: '', type: 'state' });
  };

  return (
    <DashboardLayout role="admin">
      <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto space-y-8 w-full">
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Location Database</h1>
            <p className="text-brand-slate font-medium mt-1">Manage States, Districts, and Cities/Villages across India.</p>
          </div>
          
          <form onSubmit={handleSearch} className="flex gap-2 w-full md:w-96 relative">
            <div className="relative flex-1">
              <input 
                type="text" 
                placeholder="Search locations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-premium w-full pl-10 pr-8"
              />
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-slate/50" />
              {searchQuery && (
                <button 
                  type="button" 
                  onClick={handleClearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-slate hover:text-brand-navy font-bold text-xs"
                >
                  Clear
                </button>
              )}
            </div>
            <Button type="submit" disabled={isSearching}>
              {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
            </Button>
          </form>
        </header>

        {/* Messaging feedback */}
        {msg.text && (
          <div className={cn(
            'p-4 rounded-xl text-sm font-bold border transition-all duration-300 flex justify-between items-center', 
            msg.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-brand-emerald' : 'bg-red-50 border-red-100 text-brand-red'
          )}>
            <span>{msg.text}</span>
            <button onClick={() => setMsg({ type: '', text: '' })} className="hover:opacity-75">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Add/Edit Location form (Dynamic rendering) */}
        {activeForm && (
          <Card className="p-6 border-slate-100 bg-slate-50/50 max-w-xl mx-auto animate-in">
            <div className="flex justify-between items-center mb-4 border-b pb-3 border-slate-100">
              <h3 className="font-extrabold text-brand-navy text-md">
                {activeForm === 'add-district' && `Add District in ${selectedState?.name}`}
                {activeForm === 'add-city' && `Add City/Panchayat in ${selectedDistrict?.name}`}
                {activeForm === 'edit-state' && `Edit State: ${editItem?.name}`}
                {activeForm === 'edit-district' && `Edit District: ${editItem?.name}`}
                {activeForm === 'edit-city' && `Edit City: ${editItem?.name}`}
              </h3>
              <button onClick={() => { setActiveForm(null); setEditItem(null); }} className="p-1 hover:bg-slate-100 rounded-lg text-brand-slate transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <Input 
                  label="Name" 
                  required 
                  value={formFields.name} 
                  onChange={(e) => setFormFields({ ...formFields, name: e.target.value })} 
                />
                
                {activeForm === 'edit-state' && (
                  <>
                    <Input 
                      label="State Code" 
                      required 
                      value={formFields.code} 
                      onChange={(e) => setFormFields({ ...formFields, code: e.target.value })} 
                    />
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-brand-slate/80 ml-1">Type</label>
                      <select 
                        value={formFields.type} 
                        onChange={(e) => setFormFields({ ...formFields, type: e.target.value })}
                        className="input-premium w-full"
                      >
                        <option value="state">State</option>
                        <option value="union_territory">Union Territory</option>
                      </select>
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={() => { setActiveForm(null); setEditItem(null); }}>
                  Cancel
                </Button>
                <Button type="submit" disabled={loading.action}>
                  {loading.action ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Location'}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Search Results / Cascade View */}
        {searchResults ? (
          <section className="space-y-6 animate-in">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-extrabold text-brand-navy flex items-center gap-2">
                <ShieldCheck className="text-brand-gold w-5 h-5" /> Search Results for &quot;{searchQuery}&quot;
              </h2>
              <Button variant="outline" size="sm" onClick={handleClearSearch}>
                Back to Explorer
              </Button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* States Result Card */}
              <Card className="border-slate-100 p-6 flex flex-col h-[500px]">
                <h3 className="text-sm font-black text-brand-slate uppercase tracking-wider border-b pb-3 mb-4">
                  States ({searchResults.states.length})
                </h3>
                <div className="flex-1 overflow-y-auto space-y-2.5">
                  {searchResults.states.length === 0 ? (
                    <p className="text-xs font-semibold text-brand-slate/60 text-center py-10">No matching states.</p>
                  ) : (
                    searchResults.states.map(s => (
                      <LocationItem 
                        key={s._id} 
                        item={s} 
                        type="state" 
                        onEdit={() => startEdit('state', s)}
                        onToggle={() => handleToggleActive('state', s)}
                        onSelect={() => handleSelectState(s)}
                      />
                    ))
                  )}
                </div>
              </Card>

              {/* Districts Result Card */}
              <Card className="border-slate-100 p-6 flex flex-col h-[500px]">
                <h3 className="text-sm font-black text-brand-slate uppercase tracking-wider border-b pb-3 mb-4">
                  Districts ({searchResults.districts.length})
                </h3>
                <div className="flex-1 overflow-y-auto space-y-2.5">
                  {searchResults.districts.length === 0 ? (
                    <p className="text-xs font-semibold text-brand-slate/60 text-center py-10">No matching districts.</p>
                  ) : (
                    searchResults.districts.map(d => (
                      <LocationItem 
                        key={d._id} 
                        item={d} 
                        type="district" 
                        subtitle={d.stateName}
                        onEdit={() => startEdit('district', d)}
                        onToggle={() => handleToggleActive('district', d)}
                        onSelect={() => {
                          const matchedState = states.find(s => s.name === d.stateName);
                          if (matchedState) handleSelectState(matchedState);
                          handleSelectDistrict(d);
                        }}
                      />
                    ))
                  )}
                </div>
              </Card>

              {/* Cities Result Card */}
              <Card className="border-slate-100 p-6 flex flex-col h-[500px]">
                <h3 className="text-sm font-black text-brand-slate uppercase tracking-wider border-b pb-3 mb-4">
                  Cities / Villages ({searchResults.cities.length})
                </h3>
                <div className="flex-1 overflow-y-auto space-y-2.5">
                  {searchResults.cities.length === 0 ? (
                    <p className="text-xs font-semibold text-brand-slate/60 text-center py-10">No matching cities.</p>
                  ) : (
                    searchResults.cities.map(c => (
                      <LocationItem 
                        key={c._id} 
                        item={c} 
                        type="city" 
                        subtitle={`${c.districtName}, ${c.stateName}`}
                        onEdit={() => startEdit('city', c)}
                        onToggle={() => handleToggleActive('city', c)}
                      />
                    ))
                  )}
                </div>
              </Card>
            </div>
          </section>
        ) : (
          /* Cascade Explorer View */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in">
            {/* Column 1: States */}
            <Card className="border-slate-100 p-6 flex flex-col h-[600px]">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h2 className="text-sm font-black text-brand-navy uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-brand-gold" /> States & UTs
                </h2>
                <span className="text-[10px] font-bold bg-slate-100 text-brand-slate px-2 py-0.5 rounded-full">
                  {states.length} total
                </span>
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-2.5">
                {loading.states ? (
                  <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-gold" /></div>
                ) : states.map(s => (
                  <div 
                    key={s._id}
                    onClick={() => handleSelectState(s)}
                    className={cn(
                      "group flex items-center justify-between p-3.5 rounded-xl border border-slate-50 cursor-pointer transition-all duration-200",
                      selectedState?._id === s._id 
                        ? "bg-brand-navy border-brand-navy text-white shadow-lg shadow-brand-navy/10" 
                        : "bg-white hover:bg-slate-50 hover:border-slate-100"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        s.isActive ? "bg-brand-emerald" : "bg-brand-red"
                      )} />
                      <div className="truncate text-sm font-bold">
                        {s.name}
                        <span className={cn(
                          "ml-2 text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded",
                          selectedState?._id === s._id 
                            ? "bg-white/10 text-brand-gold" 
                            : "bg-slate-100 text-brand-slate"
                        )}>
                          {s.code}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={(e) => { e.stopPropagation(); startEdit('state', s); }}
                        className={cn(
                          "p-1.5 rounded-lg transition-colors",
                          selectedState?._id === s._id 
                            ? "hover:bg-white/10 text-white" 
                            : "hover:bg-slate-100 text-brand-slate hover:text-brand-navy"
                        )}
                        title="Rename"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleToggleActive('state', s); }}
                        className={cn(
                          "p-1.5 rounded-lg transition-colors",
                          selectedState?._id === s._id 
                            ? "hover:bg-white/10 text-white" 
                            : "hover:bg-slate-100 text-brand-slate"
                        )}
                        title={s.isActive ? "Disable" : "Enable"}
                      >
                        {s.isActive ? <ToggleRight className="w-4 h-4 text-brand-emerald" /> : <ToggleLeft className="w-4 h-4" />}
                      </button>
                      <ChevronRight className={cn(
                        "w-4 h-4", 
                        selectedState?._id === s._id ? "text-brand-gold" : "text-brand-slate/50"
                      )} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Column 2: Districts */}
            <Card className="border-slate-100 p-6 flex flex-col h-[600px]">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h2 className="text-sm font-black text-brand-navy uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-brand-gold" /> Districts
                </h2>
                
                {selectedState && (
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={startAddDistrict}
                      className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider bg-brand-navy text-white hover:bg-brand-navy/90 px-2.5 py-1.5 rounded-lg transition-colors shadow-sm"
                    >
                      <Plus className="w-3 h-3" /> Add
                    </button>
                    <span className="text-[10px] font-bold bg-slate-100 text-brand-slate px-2 py-0.5 rounded-full">
                      {districts.length}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5">
                {!selectedState ? (
                  <div className="flex flex-col items-center justify-center py-20 text-brand-slate/60 text-center">
                    <ArrowRight className="w-8 h-8 rotate-90 lg:rotate-0 mb-3 text-slate-200" />
                    <p className="text-xs font-semibold">Select a State to view districts</p>
                  </div>
                ) : loading.districts ? (
                  <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-gold" /></div>
                ) : districts.length === 0 ? (
                  <p className="text-xs font-semibold text-brand-slate/60 text-center py-10">No districts added.</p>
                ) : districts.map(d => (
                  <div 
                    key={d._id}
                    onClick={() => handleSelectDistrict(d)}
                    className={cn(
                      "group flex items-center justify-between p-3.5 rounded-xl border border-slate-50 cursor-pointer transition-all duration-200",
                      selectedDistrict?._id === d._id 
                        ? "bg-brand-navy border-brand-navy text-white shadow-lg shadow-brand-navy/10" 
                        : "bg-white hover:bg-slate-50 hover:border-slate-100"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        d.isActive ? "bg-brand-emerald" : "bg-brand-red"
                      )} />
                      <span className="truncate text-sm font-bold">{d.name}</span>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={(e) => { e.stopPropagation(); startEdit('district', d); }}
                        className={cn(
                          "p-1.5 rounded-lg transition-colors",
                          selectedDistrict?._id === d._id 
                            ? "hover:bg-white/10 text-white" 
                            : "hover:bg-slate-100 text-brand-slate hover:text-brand-navy"
                        )}
                        title="Rename"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleToggleActive('district', d); }}
                        className={cn(
                          "p-1.5 rounded-lg transition-colors",
                          selectedDistrict?._id === d._id 
                            ? "hover:bg-white/10 text-white" 
                            : "hover:bg-slate-100 text-brand-slate"
                        )}
                        title={d.isActive ? "Disable" : "Enable"}
                      >
                        {d.isActive ? <ToggleRight className="w-4 h-4 text-brand-emerald" /> : <ToggleLeft className="w-4 h-4" />}
                      </button>
                      <ChevronRight className={cn(
                        "w-4 h-4", 
                        selectedDistrict?._id === d._id ? "text-brand-gold" : "text-brand-slate/50"
                      )} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Column 3: Cities */}
            <Card className="border-slate-100 p-6 flex flex-col h-[600px]">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h2 className="text-sm font-black text-brand-navy uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-brand-gold" /> Cities / Villages
                </h2>
                
                {selectedDistrict && (
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={startAddCity}
                      className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider bg-brand-navy text-white hover:bg-brand-navy/90 px-2.5 py-1.5 rounded-lg transition-colors shadow-sm"
                    >
                      <Plus className="w-3 h-3" /> Add
                    </button>
                    <span className="text-[10px] font-bold bg-slate-100 text-brand-slate px-2 py-0.5 rounded-full">
                      {cities.length}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5">
                {!selectedDistrict ? (
                  <div className="flex flex-col items-center justify-center py-20 text-brand-slate/60 text-center">
                    <ArrowRight className="w-8 h-8 rotate-90 lg:rotate-0 mb-3 text-slate-200" />
                    <p className="text-xs font-semibold">Select a District to view cities</p>
                  </div>
                ) : loading.cities ? (
                  <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-brand-gold" /></div>
                ) : cities.length === 0 ? (
                  <p className="text-xs font-semibold text-brand-slate/60 text-center py-10">No cities added.</p>
                ) : cities.map(c => (
                  <div 
                    key={c._id}
                    className="group flex items-center justify-between p-3.5 rounded-xl border border-slate-50 bg-white hover:bg-slate-50/50 hover:border-slate-100 transition-all duration-200"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        c.isActive ? "bg-brand-emerald" : "bg-brand-red"
                      )} />
                      <span className="truncate text-sm font-bold text-brand-navy">{c.name}</span>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => startEdit('city', c)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-brand-slate hover:text-brand-navy transition-colors"
                        title="Rename"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={() => handleToggleActive('city', c)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-brand-slate transition-colors"
                        title={c.isActive ? "Disable" : "Enable"}
                      >
                        {c.isActive ? <ToggleRight className="w-4 h-4 text-brand-emerald" /> : <ToggleLeft className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </main>
    </DashboardLayout>
  );
}

// Sub-component for search rendering
function LocationItem({ item, type, subtitle, onEdit, onToggle, onSelect }) {
  return (
    <div 
      onClick={onSelect}
      className={cn(
        "group flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-white transition-all duration-200",
        onSelect ? "cursor-pointer hover:bg-slate-50/50 hover:border-slate-200" : ""
      )}
    >
      <div className="min-w-0 flex items-center gap-2.5">
        <div className={cn(
          "w-2 h-2 rounded-full shrink-0",
          item.isActive ? "bg-brand-emerald" : "bg-brand-red"
        )} />
        <div className="min-w-0">
          <div className="text-sm font-bold text-brand-navy truncate">
            {item.name}
            {item.code && (
              <span className="ml-2 text-[10px] font-black uppercase tracking-wider bg-slate-100 text-brand-slate px-1.5 py-0.5 rounded">
                {item.code}
              </span>
            )}
          </div>
          {subtitle && <p className="text-[10px] font-bold text-brand-slate mt-0.5 truncate">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button 
          onClick={(e) => { e.stopPropagation(); onEdit(); }}
          className="p-1.5 rounded-lg hover:bg-slate-100 text-brand-slate hover:text-brand-navy transition-colors"
          title="Rename"
        >
          <Edit2 className="w-3.5 h-3.5" />
        </button>
        <button 
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
          className="p-1.5 rounded-lg hover:bg-slate-100 text-brand-slate transition-colors"
          title={item.isActive ? "Disable" : "Enable"}
        >
          {item.isActive ? <ToggleRight className="w-4 h-4 text-brand-emerald" /> : <ToggleLeft className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
