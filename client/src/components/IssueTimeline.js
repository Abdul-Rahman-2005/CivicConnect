'use client';

import { Clock, CheckCircle2, AlertTriangle, ArrowRight, ShieldAlert, MapPin } from 'lucide-react';

const STATUS_ICONS = {
  Pending: <Clock className="w-4 h-4 text-brand-orange" />,
  'In Progress': <ArrowRight className="w-4 h-4 text-brand-navy" />,
  Resolved: <CheckCircle2 className="w-4 h-4 text-brand-emerald" />,
  Escalated: <ShieldAlert className="w-4 h-4 text-brand-red" />,
};

const STATUS_COLORS = {
  Pending: 'border-brand-orange bg-brand-orange/10',
  'In Progress': 'border-brand-navy bg-brand-navy/10',
  Resolved: 'border-brand-emerald bg-brand-emerald/10',
  Escalated: 'border-brand-red bg-brand-red/10',
};

function relativeTime(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function durationBetween(a, b) {
  const diff = new Date(b) - new Date(a);
  const hrs = Math.floor(diff / (1000 * 60 * 60));
  if (hrs < 1) return `${Math.floor(diff / 60000)}m`;
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
}

export default function IssueTimeline({ issue }) {
  if (!issue) return null;

  const events = [];

  // Created
  events.push({
    status: 'Pending',
    label: 'Issue Reported',
    detail: `Category: ${issue.category}`,
    date: issue.createdAt,
  });

  // History entries
  if (issue.history && issue.history.length > 0) {
    issue.history.forEach((h) => {
      events.push({
        status: h.status === 'Escalated' ? 'Escalated' : h.status,
        label: h.status === 'Resolved' ? 'Issue Resolved' : `Status → ${h.status}`,
        detail: h.comment || null,
        date: h.updatedAt,
      });
    });
  }

  // Escalation marker
  if (issue.isEscalated && !events.some(e => e.status === 'Escalated')) {
    events.push({
      status: 'Escalated',
      label: 'Auto-Escalated',
      detail: 'Issue escalated due to inactivity',
      date: issue.updatedAt,
    });
  }

  events.sort((a, b) => new Date(a.date) - new Date(b.date));

  // Calculate total lifecycle duration
  const totalDuration = events.length > 1
    ? durationBetween(events[0].date, events[events.length - 1].date)
    : null;

  // Progress percentage
  const statusOrder = ['Pending', 'In Progress', 'Resolved'];
  const currentIdx = statusOrder.indexOf(issue.status);
  const progress = currentIdx >= 0 ? Math.round(((currentIdx + 1) / statusOrder.length) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Progress Bar */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progress}%`,
              background: progress === 100 ? '#059669' : '#0B1F3A',
            }}
          />
        </div>
        <span className="text-xs font-black text-brand-navy">{progress}%</span>
      </div>

      {/* Timeline */}
      <div className="relative pl-6">
        {/* Vertical line */}
        <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-slate-100" />

        {events.map((event, i) => (
          <div key={i} className="relative pb-6 last:pb-0 animate-in" style={{ animationDelay: `${i * 100}ms` }}>
            {/* Node */}
            <div className={`absolute left-[-17px] w-6 h-6 rounded-full border-2 flex items-center justify-center ${STATUS_COLORS[event.status] || 'border-slate-200 bg-slate-50'}`}>
              {STATUS_ICONS[event.status] || <Clock className="w-3 h-3 text-brand-slate" />}
            </div>

            {/* Content */}
            <div className="ml-4">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-brand-navy">{event.label}</p>
                {i > 0 && (
                  <span className="text-[10px] font-bold text-brand-slate/50 bg-slate-50 px-1.5 py-0.5 rounded">
                    +{durationBetween(events[i - 1].date, event.date)}
                  </span>
                )}
              </div>
              {event.detail && (
                <p className="text-xs text-brand-slate mt-0.5">{event.detail}</p>
              )}
              <p className="text-[10px] font-bold text-brand-slate/40 mt-1">
                {new Date(event.date).toLocaleString()} · {relativeTime(event.date)}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Total duration */}
      {totalDuration && (
        <div className="flex items-center gap-2 pt-2 border-t border-slate-50">
          <Clock className="w-3.5 h-3.5 text-brand-slate/40" />
          <span className="text-[10px] font-black text-brand-slate/60 uppercase tracking-widest">
            Total lifecycle: {totalDuration}
          </span>
        </div>
      )}
    </div>
  );
}
