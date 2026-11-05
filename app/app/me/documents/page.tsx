
import Link from 'next/link';
import { FileText, ArrowLeft } from 'lucide-react';

export default function MyDocumentsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          My Documents
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Employee Self-Service
        </p>
      </div>

      <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mb-5 rounded-2xl bg-amber-50 p-5">
          <FileText className="h-10 w-10 text-amber-600" />
        </div>

        <h2 className="text-xl font-bold text-slate-900">
          Working on it
        </h2>

        <p className="mt-3 max-w-md text-sm leading-6 text-slate-500">
          The My Documents module is currently
          under development and will be available soon.
        </p>

        <Link
          href="/app/me"
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Space
        </Link>
      </div>
    </div>
  );
}
