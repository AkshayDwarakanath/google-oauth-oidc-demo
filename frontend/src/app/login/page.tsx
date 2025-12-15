"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";

function LoginContent() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {error ? (
            <>
              <div className="flex items-center gap-3 text-red-600 mb-4">
                <AlertCircle className="w-6 h-6" />
                <h1 className="text-xl font-bold">Authentication Failed</h1>
              </div>
              <p className="text-gray-600 mb-6">
                {error === "oauth_failed"
                  ? "OAuth authentication failed. Please try again."
                  : `Error: ${error}`}
              </p>
            </>
          ) : (
            <p className="text-gray-600 mb-6">Please sign in to continue.</p>
          )}

          <Link
            href="/"
            className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Login
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 text-white">
          Loading...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
