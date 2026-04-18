
"use client";

import { api } from "~/trpc/react";
import Link from "next/link";
import { Badge, statusVariant, priorityVariant } from "~/components/ui/badge";


export default function MyRequestsPage(): React.ReactElement {
  const { data: requests, isLoading, error } = api.serviceRequests.listMine.useQuery();

  return (
    <main className="mx-auto max-w-4xl p-8">
      <div className="flex items-center justify-between mb-2">
        <Link href="/" className="text-sm text-neutral-500 hover:text-neutral-900 underline transition">
          ← Back to Home
        </Link>
      </div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">My Requests</h1>
        <Link
          href="/portal/requests/new"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition"
        >
          New Request
        </Link>
      </div>

      {isLoading && (
        <p className="mt-6 text-neutral-500">Loading your requests...</p>
      )}
      {error && (
        <p className="mt-6 text-red-600">
          Error loading requests: {error.message}
        </p>
      )}

      {requests && requests.length === 0 && (
        <div className="mt-6 rounded-md border border-dashed border-neutral-300 p-8 text-center">
          <p className="text-neutral-500">You have not submitted any requests yet.</p>
          <Link
            href="/portal/requests/new"
            className="mt-2 inline-block text-sm text-blue-600 underline"
          >
            Submit your first request
          </Link>
        </div>
      )}

      {requests && requests.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-3 py-2">Reference</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Priority</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {requests.map((req) => (
                <tr key={req.id} className="hover:bg-neutral-50 transition">
                  <td className="px-3 py-3">
                    <Link
                      href={`/portal/requests/${req.id}`}
                      className="font-medium text-blue-600 underline"
                    >
                      {req.reference}
                    </Link>
                  </td>
                  <td className="px-3 py-3 capitalize">
                    {req.type.replace(/_/g, " ")}
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant={priorityVariant(req.priority)}>
                      {req.priority}
                    </Badge>
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant={statusVariant(req.status)}>
                      {req.status.replace(/_/g, " ")}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-neutral-500">
                    {new Date(req.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6">
        <Link href="/portal" className="text-sm text-blue-600 underline">
          ← Back to Portal
        </Link>
      </div>
    </main>
  );
}
