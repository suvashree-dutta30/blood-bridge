import React, { useCallback, useEffect, useState } from 'react';

/**
 * Generic profile editor for the signed-in institution account.
 * `fields` describes editable inputs: { key, label, type }
 * `loadProfile` / `saveProfile` must call the real backend.
 */
export default function ProfileEditor({ title, subtitle, fields, loadProfile, saveProfile }) {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await loadProfile();
      setProfile(data);
      const next = {};
      fields.forEach((f) => { next[f.key] = data?.[f.key] ?? ''; });
      setForm(next);
    } catch {
      setError('Could not load your profile from the server.');
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [fields, loadProfile]);

  useEffect(() => { load(); }, [load]);

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const payload = {};
      fields.forEach((f) => {
        const raw = form[f.key];
        if (raw === '' || raw === undefined || raw === null) return;
        payload[f.key] = f.type === 'number' ? Number(raw) : raw;
      });
      const updated = await saveProfile(payload);
      setProfile(updated);
      setSuccess('Profile updated successfully.');
      await load();
    } catch {
      setError('Update failed. Check the values and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">{title}</div>
          <div className="card-subtitle">{subtitle}</div>
        </div>
      </div>
      <div className="card-body role-stack">
        {error && <div className="form-error" role="alert">{error}</div>}
        {success && <div className="alert alert-info">{success}</div>}
        {loading && <p>Loading profile…</p>}
        {!loading && !profile && !error && <div className="empty-state">No profile found.</div>}
        {!loading && profile && (
          <>
            <div className="alert alert-info" role="status">
              Signed-in institution: <strong>{profile.name || 'Institution'}</strong>
              {profile.verificationStatus ? <> · verification: <strong>{profile.verificationStatus}</strong></> : null}
            </div>
            <form className="form-grid" onSubmit={save}>
              {fields.map((f) => (
                <div className="form-group" key={f.key}>
                  <label className="form-label">{f.label}</label>
                  <input
                    className="form-control"
                    type={f.type || 'text'}
                    value={form[f.key] ?? ''}
                    onChange={update(f.key)}
                  />
                </div>
              ))}
              <div className="form-group form-group-full">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : 'Save profile'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
