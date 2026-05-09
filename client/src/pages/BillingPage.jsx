import { useState } from 'react';
import billingService from '../services/billingService';
import useAuth from '../hooks/useAuth';
import useFetchResource from '../hooks/useFetchResource';
import useMutation from '../hooks/useMutation';

function BillingPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    appointmentId: '',
    amount: '',
    tax: '',
    paymentMode: 'online',
  });
  const mutation = useMutation((payload) => billingService.create(payload));
  const {
    data: reports = { summary: [], monthlyRevenue: [] },
    loading,
    error,
    refetch,
  } = useFetchResource(() => billingService.reports(), [], {
    initialValue: { summary: [], monthlyRevenue: [] },
    skip: user?.role !== 'admin',
  });

  const onChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    await mutation.execute({
      ...form,
      amount: Number(form.amount || 0),
      tax: Number(form.tax || 0),
    });
    setForm({ appointmentId: '', amount: '', tax: '', paymentMode: 'online' });
    refetch();
  };

  return (
    <section>
      <h2>Billing</h2>
      <div className="grid two-col">
        <form className="card" onSubmit={onSubmit}>
          <h3>Create Bill</h3>
          <label htmlFor="appointmentId">Appointment ID</label>
          <input
            id="appointmentId"
            name="appointmentId"
            value={form.appointmentId}
            onChange={onChange}
            required
          />
          <label htmlFor="amount">Amount</label>
          <input id="amount" name="amount" type="number" value={form.amount} onChange={onChange} required />
          <label htmlFor="tax">Tax</label>
          <input id="tax" name="tax" type="number" value={form.tax} onChange={onChange} />
          <label htmlFor="paymentMode">Payment Mode</label>
          <select id="paymentMode" name="paymentMode" value={form.paymentMode} onChange={onChange}>
            <option value="online">Online</option>
            <option value="card">Card</option>
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="insurance">Insurance</option>
          </select>
          {mutation.error && <p className="error-text">{mutation.error}</p>}
          <button type="submit" disabled={mutation.loading}>
            {mutation.loading ? 'Saving...' : 'Create Bill'}
          </button>
        </form>
        <div className="card">
          <h3>Reports (Admin)</h3>
          {user?.role !== 'admin' && <p className="muted">Billing reports are visible to admin only.</p>}
          {loading && <p className="status-message">Loading reports...</p>}
          {error && <p className="error-text">{error}</p>}
          {user?.role === 'admin' && (
            <>
              <h4>Status Summary</h4>
              <ul className="list">
                {reports.summary.map((item) => (
                  <li key={item._id}>
                    <strong>{item._id}</strong>
                    <span>
                      Count {item.count} | Amount {item.totalAmount}
                    </span>
                  </li>
                ))}
                {reports.summary.length === 0 && <li>No report data yet.</li>}
              </ul>
              <h4>Monthly Revenue</h4>
              <ul className="list">
                {reports.monthlyRevenue.map((item) => (
                  <li key={`${item._id.year}-${item._id.month}`}>
                    <strong>
                      {item._id.month}/{item._id.year}
                    </strong>
                    <span>{item.revenue}</span>
                  </li>
                ))}
                {reports.monthlyRevenue.length === 0 && <li>No paid records yet.</li>}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default BillingPage;
