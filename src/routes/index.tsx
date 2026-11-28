import { createFileRoute } from "@tanstack/react-router";
import { OpticShell } from "@/components/optic-shell";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <OpticShell />;
}
