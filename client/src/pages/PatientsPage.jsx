import { useState } from 'react';
import patientService from '../services/patientService';
import useFetchResource from '../hooks/useFetchResource';
import useMutation from '../hooks/useMutation';

function PatientsPage() {
  const { data: patients = [], loading, error, refetch } = useFetchResource(
    () => patientService.list(),
    [],
    { initialValue: [] },
  );
  const mutation = useMutation((payload) => patientService.create(payload));
  const [form, setForm] = useState({
    userId: '',
    age: '',
    gender: 'other',
    bloodGroup: '',
    emergencyContact: '',
  });

  const onChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    await mutation.execute({
      ...form,
      age: form.age ? Number(form.age) : undefined,
    });
    setForm({ userId: '', age: '', gender: 'other', bloodGroup: '', emergencyContact: '' });
    refetch();
  };

  return (
    <section>
      <h2>Patients</h2>
      <div className="grid two-col">
        <form className="card" onSubmit={onSubmit}>
          <h3>Create Patient Profile</h3>
          <label htmlFor="userId">User ID</label>
          <input id="userId" name="userId" value={form.userId} onChange={onChange} />
          <label htmlFor="age">Age</label>
          <input id="age" name="age" type="number" value={form.age} onChange={onChange} />
          <label htmlFor="gender">Gender</label>
          <select id="gender" name="gender" value={form.gender} onChange={onChange}>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
          <label htmlFor="bloodGroup">Blood Group</label>
          <input id="bloodGroup" name="bloodGroup" value={form.bloodGroup} onChange={onChange} />
          <label htmlFor="emergencyContact">Emergency Contact</label>
          <input
            id="emergencyContact"
            name="emergencyContact"
            value={form.emergencyContact}
            onChange={onChange}
          />
          {mutation.error && <p className="error-text">{mutation.error}</p>}
          <button type="submit" disabled={mutation.loading}>
            {mutation.loading ? 'Saving...' : 'Create'}
          </button>
        </form>
        <div className="card">
          <h3>Patient Directory</h3>
          {loading && <p className="status-message">Loading patients...</p>}
          {error && <p className="error-text">{error}</p>}
          <ul className="list">
            {patients.map((item) => (
              <li key={item._id}>
                <strong>{item.userId?.name || item.userId || 'Unknown'}</strong>
                <span>
                  {item.gender || '-'} | Age {item.age ?? '-'} | Blood Group {item.bloodGroup || '-'}
                </span>
              </li>
            ))}
            {patients.length === 0 && <li>No patient profiles yet.</li>}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default PatientsPage;
