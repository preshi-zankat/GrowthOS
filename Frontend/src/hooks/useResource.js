import { useCallback, useEffect, useState } from "react";

/** Loads data once and exposes loading / error / reload. `fetcher` must be a stable function. */
export function useResource(fetcher, initial) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const run = useCallback(
    () =>
      fetcher()
        .then((result) => {
          setData(result);
          setError("");
        })
        .catch((err) =>
          setError(err?.response?.data?.message || "Couldn't reach the server. Is the backend running?")
        )
        .finally(() => setLoading(false)),
    [fetcher]
  );

  useEffect(() => {
    run();
  }, [run]);

  const reload = () => {
    setLoading(true);
    return run();
  };

  return { data, setData, loading, error, reload };
}
