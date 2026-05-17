/**
 * Client-side CSV export utility.
 * Converts an array of objects to a CSV string and triggers download.
 */
export function exportToCSV(data, filename = 'export.csv') {
  if (!data || data.length === 0) return;

  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','),
    ...data.map(row =>
      headers.map(h => {
        let val = row[h] ?? '';
        // Escape commas and quotes
        val = String(val).replace(/"/g, '""');
        return `"${val}"`;
      }).join(',')
    ),
  ];

  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Format issues array for CSV export
 */
export function formatIssuesForExport(issues) {
  return issues.map(i => ({
    ID: i._id,
    Category: i.category,
    Status: i.status,
    Escalated: i.isEscalated ? 'Yes' : 'No',
    Address: i.address,
    Reporter: i.reportedBy?.name || '—',
    AssignedTo: i.assignedTo?.name || i.assignedTo?.organizationName || '—',
    CreatedAt: new Date(i.createdAt).toLocaleString(),
    UpdatedAt: new Date(i.updatedAt).toLocaleString(),
    Description: i.description?.substring(0, 100) || '',
  }));
}

/**
 * Format municipality performance data for CSV export
 */
export function formatPerformanceForExport(munis) {
  return munis.map((m, i) => ({
    Rank: i + 1,
    Municipality: m.name,
    District: m.district,
    State: m.state,
    Grade: m.grade,
    Score: m.score,
    Total: m.total,
    Resolved: m.resolved,
    Pending: m.pending,
    Escalated: m.escalated,
    ResolutionRate: `${m.resolutionRate}%`,
    AvgResolutionHours: m.avgResolutionHours,
  }));
}
