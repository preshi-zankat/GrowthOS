import { useState } from "react";

/** Shared create / update / delete state for the list pages. */
export function useCrud(setItems) {
  const [busyId, setBusyId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function attempt(task, fallback) {
    setError("");
    try {
      await task();
      return true;
    } catch (err) {
      setError(err?.response?.data?.message || fallback);
      return false;
    }
  }

  async function add(request, fallback) {
    setSaving(true);
    const ok = await attempt(async () => {
      const item = await request();
      setItems((prev) => [item, ...prev]);
    }, fallback);
    setSaving(false);
    return ok;
  }

  async function change(id, request, fallback) {
    setBusyId(id);
    await attempt(async () => {
      const item = await request();
      setItems((prev) => prev.map((x) => (x._id === id ? item : x)));
    }, fallback);
    setBusyId(null);
  }

  async function remove(id, request, fallback) {
    setBusyId(id);
    await attempt(async () => {
      await request(id);
      setItems((prev) => prev.filter((x) => x._id !== id));
    }, fallback);
    setBusyId(null);
  }

  return { busyId, saving, error, setError, add, change, remove };
}
