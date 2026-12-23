import type { Metadata } from "next";
import { LoginForm } from "@/components/forms";
import { SimplePage } from "@/components/simple-page";

export const metadata: Metadata = { title: "Sign in" };

export default function Login() {
  return <SimplePage><h1 className="mb-5">Sign in</h1><LoginForm /></SimplePage>;
}
