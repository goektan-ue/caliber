import { DemoShell } from "@/components/demo-shell";

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background pt-9">
      <DemoShell>{children}</DemoShell>
    </div>
  );
}
