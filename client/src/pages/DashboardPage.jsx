import { useMemo } from 'react';
import appointmentService from '../services/appointmentService';
import useFetchResource from '../hooks/useFetchResource';

function DashboardPage() {
  const { data: appointments = [], loading, error } = useFetchResource(
    () => appointmentService.list(),
    [],
    { initialValue: [] },
  );

  const metrics = useMemo(() => {
    const summary = {
      total: appointments.length,
      scheduled: 0,
      completed: 0,
      cancelled: 0,
      online: 0,
      offline: 0,
    };
    appointments.forEach((item) => {
      if (summary[item.status] !== undefined) {
        summary[item.status] += 1;
      }
      if (summary[item.type] !== undefined) {
        summary[item.type] += 1;
      }
    });
    return summary;
  }, [appointments]);

  return (
    <section>
      <h2>Dashboard</h2>
      <p className="muted">Live summary from /api/appointments</p>
      {loading && <p className="status-message">Loading dashboard data...</p>}
      {error && <p className="error-text">{error}</p>}
      <div className="grid">
        <article className="card">
          <h3>Total Appointments</h3>
          <p className="metric">{metrics.total}</p>
        </article>
        <article className="card">
          <h3>Scheduled</h3>
          <p className="metric">{metrics.scheduled}</p>
        </article>
        <article className="card">
          <h3>Completed</h3>
          <p className="metric">{metrics.completed}</p>
        </article>
        <article className="card">
          <h3>Cancelled</h3>
          <p className="metric">{metrics.cancelled}</p>
        </article>
      </div>
      <div className="card">
        <h3>Recent Appointments</h3>
        <ul>
          {appointments.slice(0, 5).map((item) => (
            <li key={item._id}>
              {new Date(item.scheduledAt).toLocaleString()} — {item.status} ({item.type})
            </li>
          ))}
          {appointments.length === 0 && <li>No appointments yet.</li>}
        </ul>
      </div>
    </section>
  );
}

export default DashboardPage;
