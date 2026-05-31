import { env } from "@/config/env";
import { TopNav } from "@/components/layout/top-nav";
import { SecretsDashboard } from "@/components/secrets/secrets-dashboard";

export default function Page() {
  return (
    <div className="min-h-screen">
      <TopNav vaultName={env.AZURE_KEY_VAULT_NAME} />
      <main className="mx-auto max-w-[1280px] px-6 py-8">
        <SecretsDashboard />
      </main>
    </div>
  );
}
