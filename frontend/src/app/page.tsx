import { redirect } from "next/navigation";

// Middleware sends logged-in users to their dashboard; this is the fallback.
export default function Home() {
  redirect("/login");
}
