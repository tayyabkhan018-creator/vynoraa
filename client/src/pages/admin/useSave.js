import { useState } from 'react';
import { api } from '../../services/api';

// Runs one admin request at a time and keeps its error
export default function useSave(onDone) {
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState('');
  const save = async (name, path, body) => {
    setError('');
    setSaving(name);
    try {
      await api.patch(path, body);
      onDone();
    } catch (err) {
      setError(err.message);
      setSaving(null);
    }
  };
  return { saving, error, save };
}
