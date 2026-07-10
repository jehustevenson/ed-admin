"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const fd = new FormData(e.currentTarget);
    const payload = {
      name: String(fd.get("name") ?? ""),
      email: String(fd.get("email") ?? ""),
      password: String(fd.get("password") ?? ""),
    };

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Could not register.");

      // Auto-login after register
      await signIn("credentials", {
        email: payload.email,
        password: payload.password,
        redirect: false,
      });
      router.push("/dashboard");
      router.refresh();
    } catch (err: any) {
      setError(err.message ?? "Could not register.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-semibold mb-1">Create admin account</h1>
      <p className="text-slate-500 text-sm mb-8">
        The first account becomes the super-admin. After that, registration can be locked
        with the <code>ALLOW_REGISTRATION</code> environment variable.
      </p>

      <form
        onSubmit={onSubmit}
        className="rounded-2xl bg-white p-6 shadow-sm border border-slate-200 space-y-4"
      >
        <label className="block">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Name</span>
          <input
            name="name"
            type="text"
            required
            className="w-full px-3 py-2 rounded-md border border-slate-300 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>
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
          <span className="block text-sm font-medium text-slate-700 mb-1.5">
            Password (8+ characters)
          </span>
          <input
            name="password"
            type="password"
            required
            minLength={8}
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
          {submitting ? "Creating account…" : "Create account"}
        </button>

        <p className="text-sm text-slate-500 text-center pt-2">
          Already have an account?{" "}
          <Link href="/login" className="text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </main>
  );
}
