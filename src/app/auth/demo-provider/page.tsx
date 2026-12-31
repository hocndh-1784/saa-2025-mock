import { notFound } from "next/navigation";

import { isDemoProviderEnabled } from "@/features/auth/auth-mode";
import { demoAccountEmails } from "@/features/auth/demo-accounts";
import { readDemoProviderLock } from "@/features/auth/read-demo-provider-lock";

import { demoSignIn } from "./demo-sign-in-action";

const choiceButton = "rounded-(--saa-radius-8) border border-(--saa-color-divider) px-4 py-2 text-left";

/**
 * Stands in for the Google account chooser on a developer machine. It is a
 * utility page with no design behind it, and it answers 404 unless the demo
 * lock is fully open.
 */
export default async function DemoProviderPage() {
  if (!isDemoProviderEnabled(await readDemoProviderLock())) {
    notFound();
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
      <h1 className="text-(length:--saa-type-22-size) leading-(--saa-type-22-line)">Demo sign-in</h1>
      <p role="note" className="border border-(--saa-color-divider) p-4">
        Local stand-in for the Google account chooser. Every account below is synthetic and exists only in the local
        Supabase stack. This page does not exist outside demo mode.
      </p>

      <form action={demoSignIn} className="flex flex-col gap-6">
        <div className="flex gap-3">
          <button type="submit" name="choice" value="cancel" className={choiceButton}>
            Cancel
          </button>
          <button type="submit" name="choice" value="simulate-failure" className={choiceButton}>
            Simulate failure
          </button>
        </div>

        <ul className="grid list-none grid-cols-2 gap-3 p-0">
          {demoAccountEmails.map((email) => (
            <li key={email}>
              <button type="submit" name="choice" value={email} className={`${choiceButton} w-full`}>
                {email}
              </button>
            </li>
          ))}
        </ul>
      </form>
    </main>
  );
}
