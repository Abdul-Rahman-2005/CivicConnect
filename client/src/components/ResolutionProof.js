'use client';

import { CheckCircle2, MapPin, Clock, Camera } from 'lucide-react';

export default function ResolutionProof({ proof, issue }) {
  if (!proof || !proof.mediaUrl) return null;

  const coords = issue?.location?.coordinates;
  const lat = coords ? coords[1] : null;
  const lng = coords ? coords[0] : null;

  return (
    <div>
      <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-3">Resolution Proof</p>
      <div className="border border-brand-emerald/20 rounded-xl overflow-hidden bg-brand-emerald/[0.02]">
        {/* Proof Image */}
        <div className="relative">
          <img
            src={proof.mediaUrl}
            alt="Resolution proof"
            className="w-full max-h-72 object-cover"
          />
          {/* Overlay watermark */}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-brand-emerald" />
              <span className="text-xs font-black text-white uppercase tracking-wider">Verified Resolution</span>
            </div>
          </div>
          {/* Camera badge */}
          <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm rounded-full p-2">
            <Camera className="w-4 h-4 text-brand-navy" />
          </div>
        </div>

        {/* Metadata */}
        <div className="p-4 grid grid-cols-2 gap-3">
          {proof.timestamp && (
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-brand-emerald" />
              <div>
                <p className="text-[9px] font-black text-brand-slate uppercase tracking-widest">Completed</p>
                <p className="text-xs font-bold text-brand-navy">{new Date(proof.timestamp).toLocaleString()}</p>
              </div>
            </div>
          )}
          {lat && lng && (
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-brand-gold" />
              <div>
                <p className="text-[9px] font-black text-brand-slate uppercase tracking-widest">GPS</p>
                <p className="text-xs font-bold text-brand-navy">{lat.toFixed(4)}, {lng.toFixed(4)}</p>
              </div>
            </div>
          )}
        </div>

        {/* Comments */}
        {proof.comments && (
          <div className="px-4 pb-4">
            <p className="text-[9px] font-black text-brand-slate uppercase tracking-widest mb-1">Authority Notes</p>
            <p className="text-xs text-brand-slate bg-slate-50 p-3 rounded-lg">{proof.comments}</p>
          </div>
        )}

        {/* Mini Map */}
        {lat && lng && (
          <div className="px-4 pb-4">
            <p className="text-[9px] font-black text-brand-slate uppercase tracking-widest mb-1">Location</p>
            <div className="h-32 rounded-lg overflow-hidden border border-slate-100">
              <img
                src={`https://api.mapbox.com/styles/v1/mapbox/light-v11/static/pin-s+059669(${lng},${lat})/${lng},${lat},14,0/400x150@2x?access_token=pk.placeholder`}
                alt="Location map"
                className="w-full h-full object-cover bg-slate-100"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
