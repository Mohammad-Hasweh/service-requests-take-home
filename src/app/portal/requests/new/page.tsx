
"use client";

import { useState } from "react";
import { api } from "~/trpc/react";
import { useRouter } from "next/navigation";
import { Button } from "~/components/ui/button";
import { Select } from "~/components/ui/select";
import { Textarea } from "~/components/ui/textarea";
import Link from "next/link";


export default function NewRequestPage(): React.ReactElement {
  const router = useRouter();

  const [type, setType] = useState("outage");
  const [priority, setPriority] = useState("medium");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const utils = api.useUtils();

  const createMutation = api.serviceRequests.create.useMutation({
    onSuccess: async () => {
      await utils.serviceRequests.listMine.invalidate();
      router.push("/portal/requests");
    },
    onError: (err) => {
      setFormError(err.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (description.length < 10) {
      setFormError("Description must be at least 10 characters.");
      return;
    }
    if (description.length > 2000) {
      setFormError("Description must be at most 2000 characters.");
      return;
    }
    createMutation.mutate({
      type: type as "outage" | "billing" | "start_service" | "stop_service" | "other",
      priority: priority as "low" | "medium" | "high",
      description,
    });
  };

  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-2xl font-semibold">Submit a New Request</h1>
      <p className="mt-2 text-sm text-neutral-600">
        Fill out the form below to submit a service request.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm font-medium">
          Request Type
          <Select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="mt-1"
            id="request-type"
          >
            <option value="outage">Outage</option>
            <option value="billing">Billing</option>
            <option value="start_service">Start Service</option>
            <option value="stop_service">Stop Service</option>
            <option value="other">Other</option>
          </Select>
        </label>

        <label className="block text-sm font-medium">
          Priority
          <Select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="mt-1"
            id="request-priority"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </Select>
        </label>

        <label className="block text-sm font-medium">
          Description
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your issue in detail (10–2000 characters)..."
            rows={5}
            className="mt-1"
            id="request-description"
          />
          <span className="mt-1 block text-xs text-neutral-400">
            {description.length}/2000 characters
          </span>
        </label>

        {formError && (
          <p className="text-sm text-red-600" role="alert">
            {formError}
          </p>
        )}

        <Button
          type="submit"
          disabled={createMutation.isPending}
          className="w-full"
        >
          {createMutation.isPending ? "Submitting..." : "Submit Request"}
        </Button>
      </form>

      <div className="mt-6">
        <Link href="/portal" className="text-sm text-blue-600 underline">
          ← Back to Portal
        </Link>
      </div>
    </main>
  );
}
