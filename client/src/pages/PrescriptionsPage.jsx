import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import prescriptionService from '../services/prescriptionService';
import useFetchResource from '../hooks/useFetchResource';
import useMutation from '../hooks/useMutation';

function PrescriptionsPage() {
  const navigate = useNavigate();
  const { patientId: patientIdFromRoute } = useParams();
  const [patientIdInput, setPatientIdInput] = useState(patientIdFromRoute || '');
  const [form, setForm] = useState({
    patientId: patientIdFromRoute || '',
    doctorId: '',
    medicationName: '',
    dosage: '',
    frequency: '',
    duration: '',
    notes: '',
  });

  const activePatientId = patientIdFromRoute || '';
  const { data: prescriptions = [], loading, error, refetch } = useFetchResource(
    () => prescriptionService.listByPatient(activePatientId),
    [activePatientId],
    { initialValue: [], skip: !activePatientId },
  );
  const mutation = useMutation((payload) => prescriptionService.create(payload));

  const onFind = (event) => {
    event.preventDefault();
    if (patientIdInput.trim()) {
      navigate(`/prescriptions/${patientIdInput.trim()}`);
    }
  };

  const onChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    await mutation.execute({
      patientId: activePatientId || form.patientId,
      doctorId: form.doctorId,
      medications: [
        {
          name: form.medicationName,
          dosage: form.dosage,
          frequency: form.frequency,
          duration: form.duration,
        },
      ],
      notes: form.notes,
    });
    setForm((prev) => ({
      ...prev,
      medicationName: '',
      dosage: '',
      frequency: '',
      duration: '',
      notes: '',
    }));
    refetch();
  };

  const medicationsCount = useMemo(
    () => prescriptions.reduce((acc, item) => acc + (item.medications?.length || 0), 0),
    [prescriptions],
  );

  return (
    <section>
      <h2>Prescriptions</h2>
      <form className="card inline-form" onSubmit={onFind}>
        <label htmlFor="prescriptionPatientId">Patient ID</label>
        <input
          id="prescriptionPatientId"
          value={patientIdInput}
          onChange={(event) => setPatientIdInput(event.target.value)}
          placeholder="Enter patient id"
        />
        <button type="submit">Load Prescriptions</button>
      </form>
      {!activePatientId && <p className="status-message">Enter a patient id to manage prescriptions.</p>}
      {activePatientId && (
        <div className="grid two-col">
          <form className="card" onSubmit={onSubmit}>
            <h3>Create Prescription</h3>
            <label htmlFor="doctorId">Doctor ID</label>
            <input id="doctorId" name="doctorId" value={form.doctorId} onChange={onChange} />
            <label htmlFor="medicationName">Medication Name</label>
            <input
              id="medicationName"
              name="medicationName"
              value={form.medicationName}
              onChange={onChange}
              required
            />
            <label htmlFor="dosage">Dosage</label>
            <input id="dosage" name="dosage" value={form.dosage} onChange={onChange} required />
            <label htmlFor="frequency">Frequency</label>
            <input id="frequency" name="frequency" value={form.frequency} onChange={onChange} required />
            <label htmlFor="duration">Duration</label>
            <input id="duration" name="duration" value={form.duration} onChange={onChange} required />
            <label htmlFor="notes">Notes</label>
            <textarea id="notes" name="notes" value={form.notes} onChange={onChange} />
            {mutation.error && <p className="error-text">{mutation.error}</p>}
            <button type="submit" disabled={mutation.loading}>
              {mutation.loading ? 'Saving...' : 'Create'}
            </button>
          </form>
          <div className="card">
            <h3>Prescription Stats</h3>
            <p>Total Prescriptions: {prescriptions.length}</p>
            <p>Total Medication Lines: {medicationsCount}</p>
          </div>
        </div>
      )}
      {loading && <p className="status-message">Loading prescriptions...</p>}
      {error && <p className="error-text">{error}</p>}
      {activePatientId && (
        <div className="card">
          <h3>Prescription List</h3>
          <ul className="list">
            {prescriptions.map((item) => (
              <li key={item._id}>
                <strong>Valid until: {item.validUntil ? new Date(item.validUntil).toLocaleDateString() : '-'}</strong>
                <span>{item.medications?.map((med) => med.name).join(', ') || 'No medications'}</span>
              </li>
            ))}
            {prescriptions.length === 0 && <li>No prescriptions found.</li>}
          </ul>
        </div>
      )}
    </section>
  );
}

export default PrescriptionsPage;
