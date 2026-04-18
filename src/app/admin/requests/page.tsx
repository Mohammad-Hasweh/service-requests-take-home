
"use client";

import { useState } from "react";
import { api } from "~/trpc/react";
import Link from "next/link";
import { Select } from "~/components/ui/select";
import { Badge, statusVariant, priorityVariant } from "~/components/ui/badge";


export default function AdminQueuePage(): React.ReactElement {
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [sort, setSort] = useState<"asc" | "desc">("desc");

  const { data: requests, isLoading, error } = api.serviceRequests.listAll.useQuery({
    status: statusFilter
      ? (statusFilter as "submitted" | "in_progress" | "resolved" | "rejected" | "closed")
      : undefined,
    priority: priorityFilter
      ? (priorityFilter as "low" | "medium" | "high")
      : undefined,
    sort,
  });

  return (
    <main className="mx-auto max-w-5xl p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Admin — Request Queue</h1>
        <Link href="/" className="text-sm text-neutral-500 hover:text-neutral-900 underline transition">
          ← Back to Home
        </Link>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <label className="block text-sm font-medium">
          Status
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="mt-1"
            id="filter-status"
          >
            <option value="">All</option>
            <option value="submitted">Submitted</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="rejected">Rejected</option>
            <option value="closed">Closed</option>
          </Select>
        </label>

        <label className="block text-sm font-medium">
          Priority
          <Select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="mt-1"
            id="filter-priority"
          >
            <option value="">All</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </Select>
        </label>

        <label className="block text-sm font-medium">
          Sort
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value as "asc" | "desc")}
            className="mt-1"
            id="filter-sort"
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </Select>
        </label>
      </div>

      {isLoading && (
        <p className="mt-6 text-neutral-500">Loading requests...</p>
      )}
      {error && (
        <p className="mt-6 text-red-600">Error: {error.message}</p>
      )}

      {requests && requests.length === 0 && (
        <div className="mt-6 rounded-md border border-dashed border-neutral-300 p-8 text-center">
          <p className="text-neutral-500">No requests match the current filters.</p>
        </div>
      )}

      {requests && requests.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-3 py-2">Reference</th>
                <th className="px-3 py-2">Customer</th>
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
                      href={`/admin/requests/${req.id}`}
                      className="font-medium text-blue-600 underline"
                    >
                      {req.reference}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-neutral-700">
                    {req.customer.name}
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
    </main>
  );
}
