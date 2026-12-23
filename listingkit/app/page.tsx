import { redirect } from "next/navigation";

// The landing page goes here in the next phase.
export default function Home() {
  redirect("/create");
}
