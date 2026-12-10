import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { OrgConfig } from "../bindings/OrgConfig";
import type { OrgStatusView } from "../bindings/OrgStatusView";
import { GitHubSettings } from "./GitHubSettings";

function account(kind: "organization" | "personal"): OrgConfig {
  return {
    login: "Octocat", kind, apiBase: "https://api.github.com", auth: "ghCli",
    repoScope: { kind: "selected", repos: ["web"] }, addedAt: "2026-01-01T00:00:00Z",
  } as OrgConfig;
}

function render(orgs: OrgConfig[], status: OrgStatusView[] = []) {
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <GitHubSettings orgs={orgs} status={status} />
    </QueryClientProvider>,
  );
}

describe("GitHub account settings", () => {
  it("uses personal terminology and repository-level runner scope", () => {
    const html = render([account("personal")]);
    expect(html).toContain("Copy personal account");
    expect(html).toContain("Remove personal account…");
    expect(html).toContain("Runners are listed for the selected repositories");
    expect(html).not.toContain("whole organization");
  });

  it("keeps organization terminology for legacy accounts without a kind", () => {
    const legacy = { ...account("organization") };
    Reflect.deleteProperty(legacy, "kind");
    const html = render([legacy]);
    expect(html).toContain("Copy organization");
    expect(html).toContain("Remove organization…");
    expect(html).toContain("Runners are listed for the whole organization");
  });

  it("matches status by both account kind and case-insensitive login", () => {
    const status = {
      login: "OCTOCAT", kind: "personal", hasToken: true, auth: "ghCli",
      runnersAsOf: null, jobsAsOf: null, reposScanned: 0, jobsTruncated: false,
      error: "Personal access problem", rateLimit: null, repoScope: { kind: "selected", repos: ["web"] },
    } as OrgStatusView;
    expect(render([account("organization")], [status])).not.toContain("Personal access problem");
    expect(render([account("personal")], [status])).toContain("Personal access problem");
  });
});
