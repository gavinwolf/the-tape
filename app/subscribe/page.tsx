import { Suspense } from "react";
import SubscribeForm from "./SubscribeForm";

export default function SubscribePage() {
  return (
    <Suspense fallback={<main style={{ padding: 60, textAlign: "center" }}>Loading…</main>}>
      <SubscribeForm />
    </Suspense>
  );
}
