'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { MapPin, Info, Calendar, User } from 'lucide-react';
import Badge from './ui/Badge';

// Dynamic import to prevent SSR issues with Leaflet
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false });

const MapVisualization = ({ issues = [] }) => {
  const [L, setL] = useState(null);

  useEffect(() => {
    import('leaflet').then((leaflet) => {
      setL(leaflet);
      delete leaflet.Icon.Default.prototype._getIconUrl;
      leaflet.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
      });
    });
  }, []);

  if (!L) return (
    <div className="w-full h-[500px] bg-slate-50 rounded-premium animate-pulse flex items-center justify-center border border-slate-100">
      <div className="text-center">
        <MapPin className="w-10 h-10 text-slate-200 mx-auto mb-4" />
        <p className="text-brand-slate font-bold">Initializing Spatial Data...</p>
      </div>
    </div>
  );

  const center = issues.length > 0 
    ? [issues[0].location.coordinates[1], issues[0].location.coordinates[0]]
    : [20.5937, 78.9629];

  const markerColor = (issue) => {
    if (issue.isEscalated) return '#DC2626';
    if (issue.status === 'Resolved') return '#059669';
    if (issue.status === 'In Progress') return '#F59E0B';
    return '#EAB308';
  };

  const makeIcon = (color) =>
    L.divIcon({
      className: '',
      html: `<div style="background:${color};width:14px;height:14px;border-radius:50%;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,.25)"></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });

  return (
    <div className="relative group rounded-premium overflow-hidden border-4 border-white shadow-elevated h-[500px]">
      <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%', zIndex: 10 }}>
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />
        {issues.map((issue) => (
          <Marker 
            key={issue._id} 
            position={[issue.location.coordinates[1], issue.location.coordinates[0]]}
            icon={makeIcon(markerColor(issue))}
          >
            <Popup className="premium-popup">
              <div className="p-4 w-64">
                <div className="flex items-center justify-between mb-4">
                  <Badge variant={issue.status.toLowerCase().replace(' ', '-')}>
                    {issue.status}
                  </Badge>
                  {issue.isEscalated && <span className="text-[10px] font-black text-brand-red uppercase tracking-widest">Escalated</span>}
                </div>
                
                <h4 className="text-lg font-extrabold text-brand-navy capitalize mb-2">{issue.category}</h4>
                
                <div className="space-y-2 mb-4">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-brand-gold shrink-0 mt-0.5" />
                    <p className="text-xs font-medium text-brand-slate leading-relaxed">{issue.address}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-brand-slate shrink-0" />
                    <p className="text-[10px] font-bold text-brand-slate/60 uppercase">{new Date(issue.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <button className="w-full py-2 bg-brand-navy text-white rounded-lg text-xs font-bold hover:bg-brand-slate transition-all flex items-center justify-center gap-2">
                    View Full Details <Info className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      
      {/* Floating Map Legend */}
      <div className="absolute bottom-6 left-6 z-[100] bg-white/90 backdrop-blur-md p-4 rounded-xl border border-white shadow-lg pointer-events-none md:pointer-events-auto">
        <h5 className="text-[10px] font-black text-brand-navy uppercase tracking-widest mb-3">Spatial Index</h5>
        <div className="space-y-2">
          <LegendItem color="bg-yellow-400" label="Pending" />
          <LegendItem color="bg-brand-orange" label="In Progress" />
          <LegendItem color="bg-brand-emerald" label="Resolved" />
          <LegendItem color="bg-brand-red" label="Escalated" />
        </div>
      </div>

      <style jsx global>{`
        .leaflet-popup-content-wrapper {
          border-radius: 16px !important;
          padding: 0 !important;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1) !important;
        }
        .leaflet-popup-content {
          margin: 0 !important;
          width: auto !important;
        }
        .leaflet-popup-tip {
          box-shadow: none !important;
        }
      `}</style>
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.7.1/dist/leaflet.css" />
    </div>
  );
};

function LegendItem({ color, label }) {
  return (
    <div className="flex items-center gap-2">
      <div className={cn("w-2 h-2 rounded-full", color)} />
      <span className="text-[10px] font-bold text-brand-slate uppercase tracking-tight">{label}</span>
    </div>
  );
}

// Minimal utility
function cn(...inputs) { return inputs.filter(Boolean).join(' '); }

export default MapVisualization;
