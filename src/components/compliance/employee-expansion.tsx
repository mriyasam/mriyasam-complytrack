"use client";
import { useEffect, useState } from "react";
import { displayDate, statusLabels } from "@/lib/dashboard-model";
type Row = {
  id: string;
  document_name: string;
  category_name: string;
  required_input: string | null;
  status_code: string;
  current_due_on: string | null;
};
type Result = {
  items: Row[];
  total: number;
  categories: { code: string; label: string }[];
};
export function EmployeeExpansion({ id }: { id: string }) {
  const [page, setPage] = useState(0),
    [size, setSize] = useState(10),
    [category, setCategory] = useState(""),
    [state, setState] = useState("all"),
    [input, setInput] = useState("all"),
    [sort, setSort] = useState("document_name"),
    [desc, setDesc] = useState(false),
    [retry, setRetry] = useState(0),
    [result, setResult] = useState<{
      key: string;
      data: Result | null;
      error: boolean;
    } | null>(null);
  const key = new URLSearchParams({
    page: String(page),
    size: String(size),
    category,
    state,
    input,
    sort,
    desc: String(desc),
    retry: String(retry),
  }).toString();
  const data = result?.key === key ? result.data : null,
    error = result?.key === key && result.error;
  useEffect(() => {
    const abort = new AbortController();
    fetch(`/api/employees/${id}/documents?${key}`, { signal: abort.signal })
      .then(async (r) => {
        if (!r.ok) throw Error("Unavailable");
        return r.json();
      })
      .then((v) => setResult({ key, data: v, error: false }))
      .catch((e) => {
        if (e.name !== "AbortError")
          setResult({ key, data: null, error: true });
      });
    return () => abort.abort();
  }, [id, key]);
  const changeSort = (key: string) => {
    setDesc(sort === key ? !desc : false);
    setSort(key);
    setPage(0);
  };
  return (
    <section
      className="employee-expansion"
      aria-label="Expanded employee documents"
    >
      <div className="panel-title-row">
        <h3>Employee documents</h3>
        <a className="text-link" href={"/workspace/employees/" + id}>
          Open employee profile →
        </a>
      </div>
      <div className="expansion-filters">
        <label>
          Category
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All categories</option>
            {result?.data?.categories.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Document status
          <select
            value={state}
            onChange={(e) => {
              setState(e.target.value);
              setPage(0);
            }}
          >
            {[
              "all",
              "complete",
              "missing",
              "expired",
              "needs_review",
              "not_applicable",
            ].map((k) => (
              <option key={k} value={k}>
                {k === "all" ? "All statuses" : statusLabels[k]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Employee input
          <select
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setPage(0);
            }}
          >
            <option value="all">All inputs</option>
            <option value="sign">Sign</option>
            <option value="submit">Submit</option>
          </select>
        </label>
      </div>
      {error ? (
        <p role="alert">
          Documents could not be loaded.{" "}
          <button onClick={() => setRetry(retry + 1)}>Try again</button>
        </p>
      ) : !data ? (
        <p role="status">Loading documents…</p>
      ) : (
        <>
          <div className="table-scroll">
            <table className="catalog-table">
              <thead>
                <tr>
                  <th>
                    <button onClick={() => changeSort("document_name")}>
                      Document ↕
                    </button>
                  </th>
                  <th>Category</th>
                  <th>Input</th>
                  <th>Status</th>
                  <th>
                    <button onClick={() => changeSort("current_due_on")}>
                      Due date ↕
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((d) => (
                  <tr key={d.id}>
                    <td>{d.document_name}</td>
                    <td>{d.category_name}</td>
                    <td>
                      {d.required_input
                        ? statusLabels[d.required_input]
                        : "Needs classification"}
                    </td>
                    <td>
                      <span className={"status-badge status-" + d.status_code}>
                        {statusLabels[d.status_code]}
                      </span>
                    </td>
                    <td>{displayDate(d.current_due_on)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.items.length && <p>No documents match these filters.</p>}
          <div className="grid-footer">
            <span className="result-count">{data.total} documents</span>
            <label>
              Rows per page
              <select
                value={size}
                onChange={(e) => {
                  setSize(Number(e.target.value));
                  setPage(0);
                }}
              >
                {[10, 25, 50, 100].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <span>
              Page {page + 1} of {Math.max(1, Math.ceil(data.total / size))}
            </span>
            <button disabled={page === 0} onClick={() => setPage(page - 1)}>
              ‹ Prev
            </button>
            <button
              disabled={(page + 1) * size >= data.total}
              onClick={() => setPage(page + 1)}
            >
              Next ›
            </button>
          </div>
        </>
      )}
    </section>
  );
}
