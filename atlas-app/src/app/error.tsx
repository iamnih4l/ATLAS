'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('ATLAS route error:', error);
  }, [error]);

  return (
    <div className="min-h-screen min-h-[100dvh] w-full bg-warm-cream-grid flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border-2 border-[#171313] rounded-3xl p-6 sm:p-8 shadow-pop-lg text-center space-y-4">
        <div className="text-3xl">🧭</div>
        <h1 className="text-2xl font-black text-[#171313] font-serif">
          Something interrupted this view
        </h1>
        <p className="text-xs sm:text-sm font-bold text-[#171313]/75 leading-relaxed">
          ATLAS encountered an unexpected browser error while rendering this page. You can retry or return to sign in.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-2xl bg-[#6425F5] hover:bg-[#521ecf] text-white text-xs font-black border-2 border-[#171313] shadow-pop-sm cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href="/login"
            className="px-5 py-2.5 rounded-2xl bg-[#FFD45A] hover:bg-[#ffcd38] text-[#171313] text-xs font-black border-2 border-[#171313] shadow-pop-sm"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
