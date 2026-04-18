
"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { api } from "~/trpc/react";
import Link from "next/link";
import { Button } from "~/components/ui/button";
import { Select } from "~/components/ui/select";
import { Textarea } from "~/components/ui/textarea";
import {
  Badge,
  statusVariant,
  priorityVariant,
  visibilityVariant,
} from "~/components/ui/badge";

import { canTransition, type Status } from "~/server/service-requests/transitions";

const ALL_STATUSES: Status[] = [
  "submitted",
  "in_progress",
  "resolved",
  "rejected",
  "closed",
];

export default function AdminRequestDetailPage(): React.ReactElement {
  const params = useParams();
  const id = params.id as string;

  const [newStatus, setNewStatus] = useState("");
  const [publicComment, setPublicComment] = useState("");
  const [internalNote, setInternalNote] = useState("");

  const utils = api.useUtils();

  const { data: request, isLoading, error } = api.serviceRequests.getOne.useQuery({ id });

  const updateStatusMutation = api.serviceRequests.updateStatus.useMutation({
    onSuccess: async () => {
      await utils.serviceRequests.getOne.invalidate({ id });
      setNewStatus("");
    },
  });
  const addCommentMutation = api.serviceRequests.addComment.useMutation({
    onSuccess: async () => {
      await utils.serviceRequests.getOne.invalidate({ id });
      setPublicComment("");
      setInternalNote("");
    },
  });

  if (isLoading) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <p className="text-neutral-500">Loading request details...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <p className="text-red-600">Error: {error.message}</p>
        <Link href="/admin/requests" className="mt-4 inline-block text-sm text-blue-600 underline">
          ← Back to Queue
        </Link>
      </main>
    );
  }

  if (!request) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <p className="text-neutral-500">Request not found.</p>
        <Link href="/admin/requests" className="mt-4 inline-block text-sm text-blue-600 underline">
          ← Back to Queue
        </Link>
      </main>
    );
  }

  const validTransitions = ALL_STATUSES.filter((s) =>
    canTransition(request.status as Status, s),
  );

  const handleStatusChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStatus) return;
    updateStatusMutation.mutate({
      id,
      status: newStatus as Status,
    });
  };

  const handlePublicComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!publicComment.trim()) return;
    addCommentMutation.mutate({
      id,
      visibility: "public",
      body: publicComment.trim(),
    });
  };

  const handleInternalNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!internalNote.trim()) return;
    addCommentMutation.mutate({
      id,
      visibility: "internal",
      body: internalNote.trim(),
    });
  };

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-semibold">Request {request.reference}</h1>

      <div className="mt-6 rounded-md border border-neutral-200 p-4 space-y-3">
        <div>
          <span className="text-xs uppercase text-neutral-500">Customer</span>
          <p>
            {request.customer.name}{" "}
            <span className="text-neutral-400">({request.customer.email})</span>
          </p>
        </div>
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

      {validTransitions.length > 0 && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold">Change Status</h2>
          <form onSubmit={handleStatusChange} className="mt-2 flex items-end gap-3">
            <Select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-48"
              id="change-status"
            >
              <option value="">Select…</option>
              {validTransitions.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ")}
                </option>
              ))}
            </Select>
            <Button
              type="submit"
              disabled={!newStatus || updateStatusMutation.isPending}
            >
              {updateStatusMutation.isPending ? "Updating..." : "Update"}
            </Button>
          </form>
          {updateStatusMutation.error && (
            <p className="mt-2 text-sm text-red-600">{updateStatusMutation.error.message}</p>
          )}
        </div>
      )}

      <div className="mt-6">
        <h2 className="text-lg font-semibold">Post Public Comment</h2>
        <p className="text-xs text-neutral-500">This comment will be visible to the customer.</p>
        <form onSubmit={handlePublicComment} className="mt-2 space-y-2">
          <Textarea
            value={publicComment}
            onChange={(e) => setPublicComment(e.target.value)}
            placeholder="Write a public comment…"
            rows={3}
            id="public-comment"
          />
          <Button
            type="submit"
            disabled={!publicComment.trim() || addCommentMutation.isPending}
          >
            {addCommentMutation.isPending ? "Posting..." : "Post Comment"}
          </Button>
        </form>
      </div>

      <div className="mt-6">
        <h2 className="text-lg font-semibold">Post Internal Note</h2>
        <p className="text-xs text-neutral-500">
          This note is only visible to admins — customers will never see it.
        </p>
        <form onSubmit={handleInternalNote} className="mt-2 space-y-2">
          <Textarea
            value={internalNote}
            onChange={(e) => setInternalNote(e.target.value)}
            placeholder="Write an internal note…"
            rows={3}
            id="internal-note"
          />
          <Button
            type="submit"
            variant="secondary"
            disabled={!internalNote.trim() || addCommentMutation.isPending}
          >
            {addCommentMutation.isPending ? "Posting..." : "Post Internal Note"}
          </Button>
        </form>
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

      <h2 className="mt-8 text-lg font-semibold">Comments & Notes</h2>
      {request.comments.length === 0 ? (
        <p className="mt-2 text-sm text-neutral-500">No comments or notes yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {request.comments.map((comment) => (
            <li
              key={comment.id}
              className="rounded-md border border-neutral-200 p-3"
            >
              <div className="flex items-center gap-2 text-xs text-neutral-500">
                <Badge variant={visibilityVariant(comment.visibility)}>
                  {comment.visibility}
                </Badge>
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
        <Link href="/admin/requests" className="text-sm text-blue-600 underline">
          ← Back to Queue
        </Link>
      </div>
    </main>
  );
}
