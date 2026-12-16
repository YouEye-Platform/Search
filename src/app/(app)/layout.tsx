import { getPageSession } from "@/lib/auth/page-session";
import { createApiClient } from "@/lib/api";
import { InstallBanner } from "@/components/pwa/install-banner";
import { AppHeader } from "@/lib/components/layout";
import { HeaderSearchBar } from "@/components/header-search-bar";
import { LaunchRequirementsBanner } from "@/components/launch-requirements-banner";
import { Search } from "lucide-react";

/**
 * The app's own pages: the header (and the phone's bar) above them. The embeds (`src/app/embed/`) are outside this
 * group, so the server never sends them the header or the overlay frames its buttons load. The URLs are the same: a
 * folder in parentheses is not part of the path.
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getPageSession("ye-search").catch(() => null);

  let launchRequirements = null;
  if (session) {
    const api = createApiClient("ye-search");
    launchRequirements = await api.getLaunchRequirements(session.userId, process.env.SEARCH_EXTERNAL_URL || process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL);
  }

  return (
    <>
      {session && (
        <>
          <AppHeader
            appId="ye-search"
            appName="Search"
            appIcon={<Search className="h-5 w-5" />}
            navItems={[]}
          >
            <HeaderSearchBar />
          </AppHeader>
          <LaunchRequirementsBanner requirements={launchRequirements} />
        </>
      )}
      <main>{children}</main>
      <InstallBanner appName="Search" />
    </>
  );
}
