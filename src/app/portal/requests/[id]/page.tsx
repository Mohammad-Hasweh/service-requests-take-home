
"use client";

import { useParams } from "next/navigation";
import { api } from "~/trpc/react";
import Link from "next/link";
import { Badge, statusVariant, priorityVariant } from "~/components/ui/badge";


export default function CustomerRequestDetailPage(): React.ReactElement {
  const params = useParams();
  const id = params.id as string;

  const { data: request, isLoading, error } = api.serviceRequests.getMine.useQuery(
    { id },
  );

  if (isLoading) {
    return (
      <main className="mx-auto max-w-2xl p-8">
        <p className="text-neutral-500">Loading request details...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-2xl p-8">
        <p className="text-red-600">Error: {error.message}</p>
        <Link href="/portal/requests" className="mt-4 inline-block text-sm text-blue-600 underline">
          ← Back to My Requests
        </Link>
      </main>
    );
  }

  if (!request) {
    return (
      <main className="mx-auto max-w-2xl p-8">
        <p className="text-neutral-500">Request not found.</p>
        <Link href="/portal/requests" className="mt-4 inline-block text-sm text-blue-600 underline">
          ← Back to My Requests
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-semibold">Request {request.reference}</h1>

      <div className="mt-6 rounded-md border border-neutral-200 p-4 space-y-3">
        <div>
          <span className="text-xs uppercase text-neutral-500">Type</span>
          <p className="capitalize">{request.type.replace(/_/g, " ")}</p>
        </div>
        <div>
          <span className="text-xs uppercase text-neutral-500">Priority</span>
          <p>
            <Badge variant={priorityVariant(request.priority)}>{request.priority}</Badge>
          </p>
        </div>
        <div>
          <span className="text-xs uppercase text-neutral-500">Status</span>
          <p>
            <Badge variant={statusVariant(request.status)}>
              {request.status.replace(/_/g, " ")}
            </Badge>
          </p>
        </div>
        <div>
          <span className="text-xs uppercase text-neutral-500">Description</span>
          <p className="whitespace-pre-wrap text-sm text-neutral-700">{request.description}</p>
        </div>
        <div className="flex gap-6 text-xs text-neutral-400">
          <span>Created: {new Date(request.createdAt).toLocaleString()}</span>
          <span>Updated: {new Date(request.updatedAt).toLocaleString()}</span>
        </div>
      </div>

      <h2 className="mt-8 text-lg font-semibold">Status History</h2>
      {request.events.length === 0 ? (
        <p className="mt-2 text-sm text-neutral-500">No status changes recorded.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {request.events.map((event) => (
            <li
              key={event.id}
              className="rounded-md border border-neutral-100 bg-neutral-50 px-3 py-2 text-sm"
            >
              {event.fromStatus ? (
                <span>
                  <Badge variant={statusVariant(event.fromStatus)}>
                    {event.fromStatus.replace(/_/g, " ")}
                  </Badge>
                  <span className="mx-2">→</span>
                  <Badge variant={statusVariant(event.toStatus)}>
                    {event.toStatus.replace(/_/g, " ")}
                  </Badge>
                </span>
              ) : (
                <span>
                  Created as{" "}
                  <Badge variant={statusVariant(event.toStatus)}>
                    {event.toStatus.replace(/_/g, " ")}
                  </Badge>
                </span>
              )}
              <span className="ml-2 text-xs text-neutral-400">
                by {event.actor.name} at {new Date(event.at).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-8 text-lg font-semibold">Comments</h2>
      {request.comments.length === 0 ? (
        <p className="mt-2 text-sm text-neutral-500">No comments yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {request.comments.map((comment) => (
            <li
              key={comment.id}
              className="rounded-md border border-neutral-200 p-3"
            >
              <div className="flex items-center justify-between text-xs text-neutral-500">
                <span className="font-medium">{comment.author.name}</span>
                <span>{new Date(comment.createdAt).toLocaleString()}</span>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-neutral-700">
                {comment.body}
              </p>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8">
        <Link href="/portal/requests" className="text-sm text-blue-600 underline">
          ← Back to My Requests
        </Link>
      </div>
    </main>
  );
}
