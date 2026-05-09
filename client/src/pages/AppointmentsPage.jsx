import { useMemo, useReducer } from 'react';
import appointmentService from '../services/appointmentService';
import useFetchResource from '../hooks/useFetchResource';
import useMutation from '../hooks/useMutation';

const initialState = {
  patientId: '',
  doctorId: '',
  scheduledAt: '',
  reason: '',
  type: 'offline',
};

function reducer(state, action) {
  switch (action.type) {
    case 'update':
      return { ...state, [action.name]: action.value };
    case 'reset':
      return initialState;
    default:
      return state;
  }
}

function AppointmentsPage() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { data: appointments = [], loading, error, refetch } = useFetchResource(
    () => appointmentService.list(),
    [],
    { initialValue: [] },
  );
  const mutation = useMutation((payload) => appointmentService.book(payload));

  const groupedByStatus = useMemo(
    () =>
      appointments.reduce(
        (acc, appointment) => {
          const status = appointment.status || 'scheduled';
          acc[status] = (acc[status] || 0) + 1;
          return acc;
        },
        { scheduled: 0, completed: 0, cancelled: 0 },
      ),
    [appointments],
  );

  const onChange = (event) => {
    dispatch({ type: 'update', name: event.target.name, value: event.target.value });
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    await mutation.execute({
      ...state,
    });
    dispatch({ type: 'reset' });
    refetch();
  };

  const cancelAppointment = async (id) => {
    await appointmentService.cancel(id);
    refetch();
  };

  return (
    <section>
      <h2>Appointments</h2>
      <div className="grid two-col">
        <form className="card" onSubmit={onSubmit}>
          <h3>Book Appointment</h3>
          <label htmlFor="patientId">Patient ID</label>
          <input id="patientId" name="patientId" value={state.patientId} onChange={onChange} />
          <label htmlFor="doctorId">Doctor ID</label>
          <input id="doctorId" name="doctorId" value={state.doctorId} onChange={onChange} required />
          <label htmlFor="scheduledAt">Scheduled At</label>
          <input
            id="scheduledAt"
            name="scheduledAt"
            type="datetime-local"
            value={state.scheduledAt}
            onChange={onChange}
            required
          />
          <label htmlFor="reason">Reason</label>
          <input id="reason" name="reason" value={state.reason} onChange={onChange} />
          <label htmlFor="type">Type</label>
          <select id="type" name="type" value={state.type} onChange={onChange}>
            <option value="offline">Offline</option>
            <option value="online">Online</option>
          </select>
          {mutation.error && <p className="error-text">{mutation.error}</p>}
          <button type="submit" disabled={mutation.loading}>
            {mutation.loading ? 'Booking...' : 'Book'}
          </button>
        </form>
        <div className="card">
          <h3>Status Snapshot</h3>
          <ul>
            <li>Scheduled: {groupedByStatus.scheduled}</li>
            <li>Completed: {groupedByStatus.completed}</li>
            <li>Cancelled: {groupedByStatus.cancelled}</li>
          </ul>
          {loading && <p className="status-message">Loading appointments...</p>}
          {error && <p className="error-text">{error}</p>}
        </div>
      </div>
      <div className="card">
        <h3>Appointment List</h3>
        <ul className="list">
          {appointments.map((item) => (
            <li key={item._id}>
              <strong>{new Date(item.scheduledAt).toLocaleString()}</strong>
              <span>
                {item.status} | {item.type} | Patient {item.patientId?._id || item.patientId}
              </span>
              {item.status !== 'cancelled' && (
                <button type="button" className="button-link" onClick={() => cancelAppointment(item._id)}>
                  Cancel
                </button>
              )}
            </li>
          ))}
          {appointments.length === 0 && <li>No appointments found.</li>}
        </ul>
      </div>
    </section>
  );
}

export default AppointmentsPage;
