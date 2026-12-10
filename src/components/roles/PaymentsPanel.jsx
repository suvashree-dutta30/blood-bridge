import React, { useState } from 'react';
import { CreditCard, ShieldAlert } from 'lucide-react';
import mockActions, { useMockState } from '../../data/mockService';
import { formatDateTime } from '../../utils/formatters';

export default function PaymentsPanel({ bankId }) {
  const { payments, bloodRequests } = useMockState();
  const [requestId, setRequestId] = useState('');
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');

  const ownPayments = payments.filter((payment) => payment.bankId === bankId);
  const bankRequests = bloodRequests.filter((request) => request.status === 'approved' && request.bankId === bankId);

  const record = (event) => {
    event.preventDefault();
    if (!requestId || !amount) return;
    mockActions.recordPayment({ requestId, bankId, amount });
    setMessage('Sandbox payment entry recorded. No real payment was processed.');
    setRequestId('');
    setAmount('');
  };

  return (
    <div className="role-stack">
      <div className="alert alert-warning">
        <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Sandbox only.</strong> Google Pay / UPI confirmation must be verified by a backend payment gateway such as Razorpay. No credentials or card data are stored here, and no real payment has been processed.
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Private blood bank payments</div>
            <div className="card-subtitle">Payment summary, receipts, and transaction records</div>
          </div>
        </div>
        <div className="card-body role-stack">
          <form className="filter-bar" onSubmit={record}>
            <div className="filter-field">
              <label className="form-label">Approved request</label>
              <select className="form-control" value={requestId} onChange={(e) => setRequestId(e.target.value)}>
                <option value="">Select request</option>
                {bankRequests.map((request) => <option key={request.id} value={request.id}>{request.id} · {request.bloodGroup} · {request.unitsNeeded} units</option>)}
              </select>
            </div>
            <div className="filter-field">
              <label className="form-label">Amount (INR)</label>
              <input className="form-control" type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary btn-sm"><CreditCard size={14} /> Record sandbox payment</button>
          </form>
          {message && <div className="alert alert-info">{message}</div>}
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Transaction ID</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Payment date</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {ownPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{payment.requestId}</td>
                    <td>{payment.transactionId}</td>
                    <td>₹{payment.amount}</td>
                    <td>{payment.method}</td>
                    <td><span className="badge badge-warning">{payment.status}</span></td>
                    <td>{formatDateTime(payment.paidAt)}</td>
                    <td><button type="button" className="link-button" onClick={() => window.print()}>View receipt</button></td>
                  </tr>
                ))}
                {ownPayments.length === 0 && <tr><td colSpan={7}><div className="table-empty">No sandbox payment records yet.</div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
