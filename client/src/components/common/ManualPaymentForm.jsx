import { useState } from 'react';
import { api } from '../../services/api';
import Button from './Button';

const inputStyle = 'w-full px-3 py-2.5 bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600';

// The brand sends the money itself, then reports the transaction ID and screenshot for an admin to check
// `collaborationId` is set for a contract deposit, and left out for the business plan
export default function ManualPaymentForm({ account, collaborationId, onSent, onSavingChange }) {
  const [reference, setReference] = useState('');
  const [screenshot, setScreenshot] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    onSavingChange(true);
    try {
      const image = new FormData();
      image.append('image', screenshot);
      const upload = await api.post('/uploads/image', image);
      await api.post('/payments/manual', {
        collaboration_id: collaborationId,
        payment_method: account.method,
        reference_id: reference,
        proof_screenshot_url: upload.data.url,
      });
      onSent();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
      onSavingChange(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 rounded-xl bg-street-cream">
        <p className="text-sm">Send the money to this {account.method} account:</p>
        <p className="text-xl font-bold break-words select-all">{account.number}</p>
        {account.name && <p className="text-sm">Account name: {account.name}</p>}
      </div>

      <div>
        <label htmlFor="payment-reference" className="block text-sm font-semibold mb-1.5">
          Transaction ID from your receipt
        </label>
        <input
          id="payment-reference"
          type="text"
          required
          minLength={6}
          maxLength={40}
          autoComplete="off"
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          className={inputStyle}
        />
      </div>

      <div>
        <label htmlFor="payment-screenshot" className="block text-sm font-semibold mb-1.5">
          Screenshot of the receipt (JPG, PNG or WebP, up to 2 MB)
        </label>
        <input
          id="payment-screenshot"
          type="file"
          required
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => setScreenshot(event.target.files[0])}
          className={inputStyle}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" loading={saving} className="w-full">
        Send payment for approval
      </Button>
    </form>
  );
}
