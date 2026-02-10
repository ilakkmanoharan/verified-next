import { redirect } from "next/navigation";

/**
 * Dashboard is rendered at the root (/) when the user is logged in.
 * /dashboard redirects there so header and breadcrumb "Dashboard" links work.
 */
export default function DashboardPage() {
  redirect("/");
}
