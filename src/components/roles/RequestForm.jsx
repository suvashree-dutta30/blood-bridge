import React, { useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import { BLOOD_COMPONENTS, BLOOD_GROUPS } from '../../data/mockData';
import mockActions from '../../data/mockService';
import { useAuth } from '../../context/AuthContext';
import { createBloodRequest, createHospitalRequest } from '../../services/api';

const LOCATION_COORDS = {
  mumbai: { lat: 19.076, lon: 72.8777 },
  pune: { lat: 18.5204, lon: 73.8567 },
  delhi: { lat: 28.7041, lon: 77.1025 },
  kolkata: { lat: 22.5726, lon: 88.3639 },
  bengaluru: { lat: 12.9716, lon: 77.5946 },
};

const ACCEPTED = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
const MAX_BYTES = 5 * 1024 * 1024;

function coordsFor(location) {
  return LOCATION_COORDS[String(location || '').trim().toLowerCase()] || {};
}

export default function RequestForm({ type, user, onComplete }) {
  const { isPreview } = useAuth();
  const isHospital = type === 'hospital';
  const [form, setForm] = useState({
    fullName: isHospital ? user?.institutionName || '' : user?.name || '',
    age: '',
    phone: user?.phone || '',
    email: user?.email || '',
    bloodGroup: user?.bloodGroup || 'O+',
    component: BLOOD_COMPONENTS[1],
    quantity: 1,
    currentLocation: isHospital ? 'Mumbai' : 'Mumbai',
    preferredHospital: '',
    requiredDateTime: '',
    priority: 'scheduled requirement',
    additionalInfo: '',
    hospitalRegistration: '',
    contactPerson: isHospital ? user?.name || '' : '',
  });
  const [requisition, setRequisition] = useState(null);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);
  const inputRef = useRef(null);

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setError('Upload a JPG, JPEG, PNG, or PDF file.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('The requisition file must be 5 MB or smaller.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      setRequisition({
        name: file.name,
        size: file.size,
        type: file.type,
        dataUrl: reader.result,
      });
    };
    reader.readAsDataURL(file);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!requisition) {
      setError('A blood requisition or doctor’s prescription is required.');
      return;
    }
    if (!form.phone.trim() || !form.requiredDateTime) {
      setError('Enter a contact number and required date/time.');
      return;
    }
    setError('');
    const coords = coordsFor(form.currentLocation);
    if (isPreview) {
      const request = mockActions.createRequest({
        ...form,
        type,
        ownerId: user?.ownerId || user?.email || 'requester',
        hospitalId: isHospital ? user?.ownerId : undefined,
        patientId: isHospital ? undefined : user?.ownerId,
        preferredHospital: isHospital ? user?.institutionName || form.fullName : form.preferredHospital,
        lat: coords.lat,
        lon: coords.lon,
        requisition,
      });
      setSubmitted({ id: request.id });
      onComplete?.(request);
      return;
    }
    // Real API path
    try {
      const payload = {
        bloodGroup: form.bloodGroup,
        component: form.component,
        requiredUnits: Number(form.quantity) || 1,
        priority: form.priority,
        requiredAt: form.requiredDateTime ? new Date(form.requiredDateTime).toISOString() : null,
        location: form.currentLocation || '',
        latitude: coords.lat ?? null,
        longitude: coords.lon ?? null,
        patientName: form.fullName || user?.name || 'Patient',
        notes: [
          form.additionalInfo || '',
          form.phone ? `Contact: ${form.phone}` : '',
          form.email ? `Email: ${form.email}` : '',
          isHospital ? `Hospital reg: ${form.hospitalRegistration || ''}` : '',
          isHospital ? `Contact person: ${form.contactPerson || ''}` : '',
          !isHospital && form.preferredHospital ? `Preferred hospital: ${form.preferredHospital}` : '',
          '(Requisition file uploaded in UI; not stored in backend in this integration phase.)',
        ].filter(Boolean).join('\n'),
      };
      let created;
      if (isHospital) {
        created = await createHospitalRequest(payload);
      } else {
        created = await createBloodRequest(payload);
      }
      setSubmitted({ id: created.id });
      onComplete?.(created);
    } catch (e) {
      setError('Failed to submit request to the server. Please try again.');
    }
  };

  if (submitted) {
    return (
      <div className="card role-success-card">
        <div className="card-body">
          <h3 className="card-title">Request submitted</h3>
          <p className="card-subtitle">Your request ID is <strong>{submitted.id}</strong>. Use it to track status.</p>
          <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: 16 }} onClick={() => setSubmitted(null)}>
            Submit another request
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="card role-form" onSubmit={submit}>
      <div className="card-header">
        <div>
          <div className="card-title">{isHospital ? 'Hospital blood requisition' : 'Patient blood requisition'}</div>
          <div className="card-subtitle">All fields marked for review are shared only with authorized blood bank staff.</div>
        </div>
      </div>
      <div className="card-body role-form-body">
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">{isHospital ? 'Hospital name' : 'Full name'}</label>
            <input className="form-control" value={form.fullName} onChange={update('fullName')} required />
          </div>
          {!isHospital && (
            <div className="form-group">
              <label className="form-label">Age</label>
              <input className="form-control" type="number" min="1" max="120" value={form.age} onChange={update('age')} required />
            </div>
          )}
          {isHospital && (
            <>
              <div className="form-group">
                <label className="form-label">Hospital registration details</label>
                <input className="form-control" value={form.hospitalRegistration} onChange={update('hospitalRegistration')} required />
              </div>
              <div className="form-group">
                <label className="form-label">Contact person</label>
                <input className="form-control" value={form.contactPerson} onChange={update('contactPerson')} required />
              </div>
            </>
          )}
          <div className="form-group">
            <label className="form-label">Phone number</label>
            <input className="form-control" value={form.phone} onChange={update('phone')} required />
          </div>
          <div className="form-group">
            <label className="form-label">Registered Gmail address</label>
            <input className="form-control" type="email" value={form.email} onChange={update('email')} required />
          </div>
          <div className="form-group">
            <label className="form-label">Blood group</label>
            <select className="form-control" value={form.bloodGroup} onChange={update('bloodGroup')}>
              {BLOOD_GROUPS.map((group) => <option key={group}>{group}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Blood component</label>
            <select className="form-control" value={form.component} onChange={update('component')}>
              {BLOOD_COMPONENTS.map((component) => <option key={component}>{component}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Required quantity (units)</label>
            <input className="form-control" type="number" min="1" max="20" value={form.quantity} onChange={update('quantity')} />
          </div>
          <div className="form-group">
            <label className="form-label">{isHospital ? 'Hospital location' : 'Current location'}</label>
            <input className="form-control" value={form.currentLocation} onChange={update('currentLocation')} required />
          </div>
          {!isHospital && (
            <div className="form-group">
              <label className="form-label">Preferred hospital</label>
              <input className="form-control" value={form.preferredHospital} onChange={update('preferredHospital')} />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Required date and time</label>
            <input className="form-control" type="datetime-local" value={form.requiredDateTime} onChange={update('requiredDateTime')} required />
          </div>
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select className="form-control" value={form.priority} onChange={update('priority')}>
              <option value="critical emergency">Critical Emergency</option>
              <option value="urgent">Urgent</option>
              <option value="planned operation">Planned Operation</option>
              <option value="scheduled requirement">Scheduled Requirement</option>
            </select>
          </div>
          <div className="form-group form-group-full">
            <label className="form-label">Additional information</label>
            <textarea className="form-control" rows="3" value={form.additionalInfo} onChange={update('additionalInfo')} />
          </div>
        </div>

        <div className="requisition-upload">
          <div className="requisition-upload-head">
            <div>
              <h4>Upload Blood Requisition / Doctor's Prescription</h4>
              <p>JPG, JPEG, PNG, or PDF · maximum 5 MB · required before submission</p>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => inputRef.current?.click()}>
              {requisition ? 'Replace file' : 'Choose file'}
            </button>
          </div>
          <input ref={inputRef} type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={handleFile} hidden />
          {requisition ? (
            <div className="requisition-preview">
              {requisition.type === 'application/pdf' ? (
                <div className="requisition-file"><FileText size={28} /><span>{requisition.name}</span></div>
              ) : (
                <img src={requisition.dataUrl} alt="Requisition preview" />
              )}
              <div className="requisition-meta">
                <strong>{requisition.name}</strong>
                <span>{(requisition.size / 1024).toFixed(0)} KB · ready to submit</span>
                <button type="button" className="link-button" onClick={() => setRequisition(null)}>
                  <X size={13} /> Remove
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="requisition-drop" onClick={() => inputRef.current?.click()}>
              <Upload size={22} />
              <span>Click to upload a photograph or scanned prescription</span>
            </button>
          )}
        </div>

        {error && <div className="form-error" role="alert">{error}</div>}
        <button type="submit" className="btn btn-primary">Submit requisition</button>
      </div>
    </form>
  );
}
