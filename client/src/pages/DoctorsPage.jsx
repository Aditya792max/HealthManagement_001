import { useState } from 'react';
import doctorService from '../services/doctorService';
import useFetchResource from '../hooks/useFetchResource';
import useMutation from '../hooks/useMutation';

function DoctorsPage() {
  const { data: doctors = [], loading, error, refetch } = useFetchResource(
    () => doctorService.list(),
    [],
    { initialValue: [] },
  );
  const mutation = useMutation((payload) => doctorService.create(payload));
  const [form, setForm] = useState({
    userId: '',
    specialization: '',
    licenseNumber: '',
    experienceYears: '',
    consultationFee: '',
  });

  const onChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    await mutation.execute({
      ...form,
      experienceYears: Number(form.experienceYears || 0),
      consultationFee: Number(form.consultationFee || 0),
    });
    setForm({
      userId: '',
      specialization: '',
      licenseNumber: '',
      experienceYears: '',
      consultationFee: '',
    });
    refetch();
  };

  return (
    <section>
      <h2>Doctors</h2>
      <div className="grid two-col">
        <form className="card" onSubmit={onSubmit}>
          <h3>Create Doctor Profile</h3>
          <label htmlFor="userId">User ID</label>
          <input id="userId" name="userId" value={form.userId} onChange={onChange} />
          <label htmlFor="specialization">Specialization</label>
          <input
            id="specialization"
            name="specialization"
            value={form.specialization}
            onChange={onChange}
            required
          />
          <label htmlFor="licenseNumber">License Number</label>
          <input
            id="licenseNumber"
            name="licenseNumber"
            value={form.licenseNumber}
            onChange={onChange}
            required
          />
          <label htmlFor="experienceYears">Experience (Years)</label>
          <input
            id="experienceYears"
            name="experienceYears"
            type="number"
            value={form.experienceYears}
            onChange={onChange}
          />
          <label htmlFor="consultationFee">Consultation Fee</label>
          <input
            id="consultationFee"
            name="consultationFee"
            type="number"
            value={form.consultationFee}
            onChange={onChange}
          />
          {mutation.error && <p className="error-text">{mutation.error}</p>}
          <button type="submit" disabled={mutation.loading}>
            {mutation.loading ? 'Saving...' : 'Create'}
          </button>
        </form>
        <div className="card">
          <h3>Doctor Directory</h3>
          {loading && <p className="status-message">Loading doctors...</p>}
          {error && <p className="error-text">{error}</p>}
          <ul className="list">
            {doctors.map((item) => (
              <li key={item._id}>
                <strong>{item.userId?.name || item.userId || 'Unknown'}</strong>
                <span>
                  {item.specialization} | {item.experienceYears} yrs | ₹{item.consultationFee}
                </span>
              </li>
            ))}
            {doctors.length === 0 && <li>No doctor profiles yet.</li>}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default DoctorsPage;
