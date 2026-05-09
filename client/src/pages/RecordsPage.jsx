import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import recordService from '../services/recordService';
import useFetchResource from '../hooks/useFetchResource';
import useMutation from '../hooks/useMutation';

function RecordsPage() {
  const navigate = useNavigate();
  const { patientId: patientIdFromRoute } = useParams();
  const [patientIdInput, setPatientIdInput] = useState(patientIdFromRoute || '');
  const [form, setForm] = useState({
    diagnosis: '',
    symptoms: '',
    testResults: '',
    vitalData: '',
  });

  const activePatientId = patientIdFromRoute || '';

  const { data: records = [], loading, error, refetch } = useFetchResource(
    () => recordService.listByPatient(activePatientId),
    [activePatientId],
    { initialValue: [], skip: !activePatientId },
  );

  const mutation = useMutation((payload) => recordService.createForPatient(activePatientId, payload));

  const onFind = (event) => {
    event.preventDefault();
    if (patientIdInput.trim()) {
      navigate(`/records/${patientIdInput.trim()}`);
    }
  };

  const onChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    await mutation.execute({
      diagnosis: form.diagnosis,
      symptoms: form.symptoms.split(',').map((item) => item.trim()).filter(Boolean),
      testResults: form.testResults.split(',').map((item) => item.trim()).filter(Boolean),
      vitalData: form.vitalData ? JSON.parse(form.vitalData) : {},
    });
    setForm({ diagnosis: '', symptoms: '', testResults: '', vitalData: '' });
    refetch();
  };

  const symptomCloud = useMemo(
    () =>
      records
        .flatMap((record) => record.symptoms || [])
        .reduce((acc, symptom) => ({ ...acc, [symptom]: (acc[symptom] || 0) + 1 }), {}),
    [records],
  );

  return (
    <section>
      <h2>Medical Records</h2>
      <form className="card inline-form" onSubmit={onFind}>
        <label htmlFor="patientIdInput">Patient ID</label>
        <input
          id="patientIdInput"
          value={patientIdInput}
          onChange={(event) => setPatientIdInput(event.target.value)}
          placeholder="Enter patient id"
        />
        <button type="submit">Load Records</button>
      </form>
      {!activePatientId && <p className="status-message">Enter a patient id to view records.</p>}
      {activePatientId && (
        <div className="grid two-col">
          <form className="card" onSubmit={onSubmit}>
            <h3>Create Record for {activePatientId}</h3>
            <label htmlFor="diagnosis">Diagnosis</label>
            <input id="diagnosis" name="diagnosis" value={form.diagnosis} onChange={onChange} required />
            <label htmlFor="symptoms">Symptoms (comma-separated)</label>
            <input id="symptoms" name="symptoms" value={form.symptoms} onChange={onChange} />
            <label htmlFor="testResults">Test Results (comma-separated)</label>
            <input id="testResults" name="testResults" value={form.testResults} onChange={onChange} />
            <label htmlFor="vitalData">Vital Data (JSON)</label>
            <textarea
              id="vitalData"
              name="vitalData"
              value={form.vitalData}
              onChange={onChange}
              placeholder='{"bloodPressure":"120/80","heartRate":"72"}'
            />
            {mutation.error && <p className="error-text">{mutation.error}</p>}
            <button type="submit" disabled={mutation.loading}>
              {mutation.loading ? 'Saving...' : 'Create'}
            </button>
          </form>
          <div className="card">
            <h3>Symptom Frequency</h3>
            {Object.keys(symptomCloud).length === 0 && <p className="muted">No symptom data yet.</p>}
            <ul>
              {Object.entries(symptomCloud).map(([symptom, count]) => (
                <li key={symptom}>
                  {symptom}: {count}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      {loading && <p className="status-message">Loading records...</p>}
      {error && <p className="error-text">{error}</p>}
      {activePatientId && (
        <div className="card">
          <h3>Record List</h3>
          <ul className="list">
            {records.map((record) => (
              <li key={record._id}>
                <strong>{record.diagnosis}</strong>
                <span>{new Date(record.createdAt).toLocaleString()}</span>
              </li>
            ))}
            {records.length === 0 && <li>No records found.</li>}
          </ul>
        </div>
      )}
    </section>
  );
}

export default RecordsPage;
