import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { MarketingLanding } from "@/components/marketing/marketing-landing";

export default async function HomePage() {
  const { userId } = await auth();

  if (userId) {
    redirect("/onboarding");
  }

  return <MarketingLanding />;
}
