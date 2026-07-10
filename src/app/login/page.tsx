"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/dashboard";
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await signIn("credentials", {
      email: String(fd.get("email") ?? ""),
      password: String(fd.get("password") ?? ""),
      redirect: false,
    });
    setSubmitting(false);
    if (res?.error) {
      setError("Invalid email or password.");
      return;
    }
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">Admin sign in</h1>
      <p className="text-slate-500 text-sm mb-8">
        Sign in to view and manage requests.
      </p>

      <form
        onSubmit={onSubmit}
        className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200 space-y-4"
      >
        <label className="block">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Email</span>
          <input
            name="email"
            type="email"
            required
            className="w-full px-3 py-2 rounded-md border border-slate-300 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>
        <label className="block">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Password</span>
          <input
            name="password"
            type="password"
            required
            className="w-full px-3 py-2 rounded-md border border-slate-300 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>

        {error && (
          <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 border border-red-200">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-brand-600 px-4 py-2.5 text-white font-medium hover:bg-brand-700 disabled:opacity-60"
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>

        <p className="text-sm text-slate-500 text-center pt-2">
          No account?{" "}
          <Link href="/register" className="text-brand-600 hover:underline">
            Register
          </Link>
        </p>
      </form>

      <p className="text-center text-sm text-slate-500 mt-6">
        <Link href="/" className="hover:underline">
          ← Back to request form
        </Link>
      </p>
    </main>
  );
}
