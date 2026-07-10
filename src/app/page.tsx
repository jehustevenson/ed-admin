import Link from "next/link";
import RequestForm from "@/components/RequestForm";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <header className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Ed-Admin Requests</h1>
        <Link href="/login" className="text-sm text-brand-600 hover:underline">
          Admin sign in
        </Link>
      </header>

      <p className="text-slate-600 mb-8">
        Submit a request to the education administration team. We&apos;ll get back to you by
        email.
      </p>

      <div className="rounded-2xl bg-white p-6 sm:p-8 shadow-sm border border-slate-200">
        <RequestForm />
      </div>
    </main>
  );
}
