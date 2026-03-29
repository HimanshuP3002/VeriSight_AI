"use client";

import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";

type ExplanationItem = {
  feature: string;
  impact: number;
  effect: string;
};

type BiasAnalysis = {
  fairness_score: number;
  young_approval_rate: number;
  adult_approval_rate: number;
};

type PredictionResult = {
  prediction: number;
  decision_label: string;
  confidence: number;
  confidence_percentage: number;
  summary: string;
  input: {
    age: number;
    income: number;
  };
  explanation: ExplanationItem[];
  bias_analysis: BiasAnalysis;
  bias_alert: string;
};

type AuditLog = {
  age: number;
  income: number;
  prediction: number;
  confidence: number;
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "https://verisight-ai-2ej8.onrender.com";

async function readErrorMessage(response: Response, fallback: string) {
  try {
    const data = (await response.json()) as {
      detail?: string;
      message?: string;
      error?: string;
    };
    return data.error || data.detail || data.message || fallback;
  } catch {
    return fallback;
  }
}

export default function Home() {
  const [age, setAge] = useState("");
  const [income, setIncome] = useState("");
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [error, setError] = useState("");
  const [logsError, setLogsError] = useState("");
  const [logs, setLogs] = useState<AuditLog[]>([]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const parsedAge = Number(age);
    const parsedIncome = Number(income);

    if (!Number.isFinite(parsedAge) || parsedAge <= 0) {
      setError("Please enter a valid age greater than 0.");
      setResult(null);
      return;
    }

    if (!Number.isFinite(parsedIncome) || parsedIncome < 0) {
      setError("Please enter a valid income of 0 or more.");
      setResult(null);
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          age: parsedAge,
          income: parsedIncome,
        }),
      });

      if (!response.ok) {
        const message = await readErrorMessage(
          response,
          `Prediction request failed with status ${response.status}`,
        );
        throw new Error(message);
      }

      const data: PredictionResult = await response.json();
      setResult(data);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Failed to connect to backend",
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    setLogsLoading(true);
    setLogsError("");

    try {
      const res = await fetch(`${API_BASE_URL}/logs`);

      if (!res.ok) {
        const message = await readErrorMessage(
          res,
          `Logs request failed with status ${res.status}`,
        );
        throw new Error(message);
      }

      const data: AuditLog[] = await res.json();
      setLogs(data);
    } catch (err) {
      console.error(err);
      setLogs([]);
      setLogsError(
        err instanceof Error ? err.message : "Failed to load audit logs",
      );
    } finally {
      setLogsLoading(false);
    }
  };

  const biasScore = result?.bias_analysis.fairness_score ?? 0;
  const biasAlert = result?.bias_alert ?? "Fair";

  return (
    <main className="min-h-screen bg-[linear-gradient(160deg,#f8efe3_0%,#efe4d3_45%,#dce6ef_100%)] px-4 py-8 text-stone-900 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <section className="overflow-hidden rounded-[2rem] border border-stone-900/10 bg-[rgba(255,250,245,0.82)] shadow-[0_24px_80px_rgba(50,35,20,0.12)] backdrop-blur">
          <div className="grid gap-8 px-6 py-8 lg:grid-cols-[1.1fr_0.9fr] lg:px-10 lg:py-10">
            <div>
              <p className="inline-flex rounded-full border border-stone-900/10 bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-stone-500">
                VeriSight AI
              </p>
              <h1 className="mt-4 max-w-2xl font-serif text-4xl leading-tight tracking-tight text-stone-950 sm:text-5xl">
                Loan intelligence dashboard with explanation and fairness review
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-stone-600 sm:text-base">
                Submit age and income, review the prediction instantly, inspect
                the explanation chart, and monitor bias from stored prediction
                history.
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                <div className="rounded-3xl bg-stone-950 px-5 py-4 text-stone-50">
                  <p className="text-xs uppercase tracking-[0.24em] text-stone-300">
                    Status
                  </p>
                  <p className="mt-2 text-2xl font-semibold">
                    {loading ? "Running" : "Ready"}
                  </p>
                </div>
                <div className="rounded-3xl border border-stone-900/10 bg-white/80 px-5 py-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-stone-500">
                    Decision
                  </p>
                  <p className="mt-2 text-2xl font-semibold">
                    {result ? result.decision_label : "--"}
                  </p>
                </div>
                <div className="rounded-3xl border border-stone-900/10 bg-white/80 px-5 py-4">
                  <p className="text-xs uppercase tracking-[0.24em] text-stone-500">
                    Confidence
                  </p>
                  <p className="mt-2 text-2xl font-semibold">
                    {result ? `${result.confidence_percentage}%` : "--"}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-stone-900/10 bg-white/80 p-6 shadow-[0_16px_40px_rgba(55,35,15,0.08)]">
              <h2 className="text-lg font-semibold text-stone-950">
                Run Prediction
              </h2>
              <p className="mt-2 text-sm text-stone-500">
                Requests are proxied through the frontend to the backend service.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-stone-700">
                    Applicant Age
                  </span>
                  <input
                    type="number"
                    placeholder="Enter Age"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    min="1"
                    className="w-full rounded-2xl border border-stone-300 bg-stone-50 px-4 py-3 outline-none transition focus:border-stone-900"
                    required
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-stone-700">
                    Annual Income
                  </span>
                  <input
                    type="number"
                    placeholder="Enter Income"
                    value={income}
                    onChange={(e) => setIncome(e.target.value)}
                    min="0"
                    className="w-full rounded-2xl border border-stone-300 bg-stone-50 px-4 py-3 outline-none transition focus:border-stone-900"
                    required
                  />
                </label>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                  <button
                    type="submit"
                    className="flex-1 rounded-full bg-stone-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-400"
                    disabled={loading}
                  >
                    {loading ? "Processing..." : "Predict"}
                  </button>
                  <button
                    type="button"
                    onClick={fetchLogs}
                    className="flex-1 rounded-full border border-sky-700 bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-sky-400"
                    disabled={logsLoading}
                  >
                    {logsLoading ? "Loading Logs..." : "View Audit Logs"}
                  </button>
                </div>
              </form>

              {error ? (
                <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              ) : null}

              {result ? (
                <div className="mt-4 rounded-2xl border border-stone-900/10 bg-stone-950 px-4 py-4 text-stone-50">
                  <p className="text-xs uppercase tracking-[0.22em] text-stone-400">
                    Summary
                  </p>
                  <p className="mt-2 text-sm leading-6">{result.summary}</p>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1fr_0.92fr]">
          <div className="rounded-[2rem] border border-stone-900/10 bg-white/88 p-6 shadow-[0_24px_80px_rgba(50,35,20,0.08)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-stone-500">
                  Prediction Result
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-stone-950">
                  Outcome and explanation
                </h2>
              </div>
              <div className="rounded-full bg-stone-100 px-4 py-2 text-sm text-stone-600">
                Live response panel
              </div>
            </div>

            {result ? (
              <>
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-3xl border border-stone-900/10 bg-stone-50 p-5">
                    <p className="text-xs uppercase tracking-[0.22em] text-stone-500">
                      Prediction
                    </p>
                    <p className="mt-2 text-3xl font-semibold text-stone-950">
                      {result.prediction}
                    </p>
                  </div>
                  <div className="rounded-3xl border border-stone-900/10 bg-stone-50 p-5">
                    <p className="text-xs uppercase tracking-[0.22em] text-stone-500">
                      Age / Income
                    </p>
                    <p className="mt-2 text-lg font-semibold text-stone-950">
                      {result.input.age} / {result.input.income}
                    </p>
                  </div>
                  <div className="rounded-3xl border border-stone-900/10 bg-stone-50 p-5">
                    <p className="text-xs uppercase tracking-[0.22em] text-stone-500">
                      Bias Score
                    </p>
                    <p className="mt-2 text-3xl font-semibold text-stone-950">
                      {biasScore}
                    </p>
                  </div>
                </div>

                <div className="mt-6 rounded-[1.5rem] border border-stone-900/10 bg-stone-50 p-5">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-lg font-semibold text-stone-950">
                      Explanation Chart
                    </h3>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] ${
                        biasAlert === "Biased"
                          ? "bg-red-100 text-red-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {biasAlert}
                    </span>
                  </div>

                  <div className="mt-5 h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={result.explanation} barSize={40}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e7dfd2" />
                        <XAxis dataKey="feature" stroke="#6b6257" />
                        <YAxis stroke="#6b6257" />
                        <Tooltip />
                        <Bar dataKey="impact" radius={[10, 10, 0, 0]}>
                          {result.explanation.map((item) => (
                            <Cell
                              key={item.feature}
                              fill={
                                item.effect === "positive" ? "#0f766e" : "#c2410c"
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-[1.5rem] border border-stone-900/10 bg-stone-50 p-5">
                    <p className="text-xs uppercase tracking-[0.22em] text-stone-500">
                      Fairness Score
                    </p>
                    <p className="mt-2 text-2xl font-semibold">{biasScore}</p>
                  </div>
                  <div className="rounded-[1.5rem] border border-stone-900/10 bg-stone-50 p-5">
                    <p className="text-xs uppercase tracking-[0.22em] text-stone-500">
                      Young Approval
                    </p>
                    <p className="mt-2 text-2xl font-semibold">
                      {result.bias_analysis.young_approval_rate}
                    </p>
                  </div>
                  <div className="rounded-[1.5rem] border border-stone-900/10 bg-stone-50 p-5">
                    <p className="text-xs uppercase tracking-[0.22em] text-stone-500">
                      Adult Approval
                    </p>
                    <p className="mt-2 text-2xl font-semibold">
                      {result.bias_analysis.adult_approval_rate}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="mt-6 rounded-[1.5rem] border border-dashed border-stone-300 bg-stone-50 px-5 py-14 text-center text-sm text-stone-500">
                Submit the form to see prediction, explanation, and bias details.
              </div>
            )}
          </div>

          <div className="rounded-[2rem] border border-stone-900/10 bg-stone-950 p-6 text-stone-50 shadow-[0_24px_80px_rgba(25,20,16,0.22)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-stone-400">
                  Audit Trail
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  Recent prediction logs
                </h2>
              </div>
              <div className="rounded-full border border-white/10 px-4 py-2 text-sm text-stone-300">
                {logs.length} records
              </div>
            </div>

            {logsError ? (
              <div className="mt-6 rounded-[1.5rem] border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-200">
                {logsError}
              </div>
            ) : null}

            {logs.length > 0 ? (
              <div className="mt-6 space-y-3">
                {logs.map((log, index) => (
                  <div
                    key={`${log.age}-${log.income}-${log.prediction}-${log.confidence}-${index}`}
                    className="rounded-3xl border border-white/8 bg-white/6 px-4 py-4"
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <p className="text-sm text-stone-300">
                        Age: <span className="font-semibold text-white">{log.age}</span>
                      </p>
                      <p className="text-sm text-stone-300">
                        Income:{" "}
                        <span className="font-semibold text-white">{log.income}</span>
                      </p>
                      <p className="text-sm text-stone-300">
                        Prediction:{" "}
                        <span className="font-semibold text-white">{log.prediction}</span>
                      </p>
                      <p className="text-sm text-stone-300">
                        Confidence:{" "}
                        <span className="font-semibold text-white">{log.confidence}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-[1.5rem] border border-dashed border-white/15 bg-white/5 px-5 py-14 text-center text-sm text-stone-300">
                {logsLoading
                  ? "Loading audit logs..."
                  : "No audit logs loaded yet. Use the button to fetch them."}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
