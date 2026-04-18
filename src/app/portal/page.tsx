
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "~/server/auth";


export default async function PortalPage(): Promise<React.ReactElement> {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-semibold">Customer Portal</h1>

      <p className="mt-2 text-neutral-600">
        Signed in as {session.user.email} ({session.user.role}).
      </p>

      <div className="mt-6 space-y-3">
        <Link
          href="/portal/requests/new"
          className="block rounded-md bg-blue-600 px-4 py-3 text-center text-sm font-medium text-white hover:bg-blue-700 transition"
        >
          Submit a New Request
        </Link>

        <Link
          href="/portal/requests"
          className="block rounded-md border border-neutral-300 px-4 py-3 text-center text-sm font-medium text-neutral-700 hover:bg-neutral-50 transition"
        >
          View My Requests
        </Link>

        <Link
          href="/"
          className="block mt-4 text-center text-sm text-neutral-500 hover:text-neutral-900 transition underline"
        >
          ← Back to Home
        </Link>
      </div>
    </main>
  );
}
