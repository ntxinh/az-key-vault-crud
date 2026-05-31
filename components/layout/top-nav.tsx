export function TopNav({ vaultName }: { vaultName: string }) {
  return (
    <header className="flex h-16 items-center justify-between border-b border-hairline-dark px-6">
      <div className="flex items-center gap-3">
        <span className="text-xl font-bold tracking-tight text-primary">VAULT</span>
        <span className="text-sm text-muted">{vaultName}</span>
      </div>
    </header>
  );
}
