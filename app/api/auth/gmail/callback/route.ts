import { appendRefreshCookies, liveSession } from "@/server/supabase-session";
import { cookie, isSecureRequest, readCookie, supabaseRequest } from "@/server/supabase";
import { gmailAccountEmail, gmailExchangeCode, GmailError, GMAIL_SCOPE } from "@/server/gmail";
import { protect } from "@/server/protected-fields";

export const dynamic = "force-dynamic";
const STATE_COOKIE = "maximus_gmail_state";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const redirect = (message = "", connectedAs = "") => {
    const target = new URL("/", url.origin);
    target.searchParams.set("gmail", message ? "error" : "connected");
    if (message) target.searchParams.set("workspace_error", message);
    if (connectedAs) target.searchParams.set("connected_as", connectedAs);
    const headers = new Headers({ Location: target.toString() });
    headers.append("Set-Cookie", cookie(STATE_COOKIE, "", 0, isSecureRequest(request)));
    return new Response(null, { status: 302, headers });
  };
  try {
    const session = await liveSession(request);
    const respond = (message = "", connectedAs = "") => appendRefreshCookies(redirect(message, connectedAs), session.refreshed, request);
    if (session.identity.role === "client") return respond("Google workspace is available to staff only.");
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const expected = readCookie(request, STATE_COOKIE);
    if (!state || !expected || state !== expected || !state.startsWith(`${session.identity.profileId}.`)) return respond("The Google connection request expired. Please connect again.");
    if (!code || url.searchParams.has("error")) return respond(googleRefusal(url.searchParams.get("error")));
    const workspace = state.split(".")[1] === "workspace";
    const tokens = await gmailExchangeCode({ code, redirectUri: `${url.origin}/api/auth/gmail/callback` });
    const email = (await gmailAccountEmail(tokens.access_token)).trim().toLowerCase();
    // The Google account need not share the CRM sign-in address: an officer
    // may sign in to the CRM with one address and send from the agency's
    // Workspace mailbox. The person proved they own the account by signing in
    // to it at Google, and the address is recorded and shown on Integrations.
    const differentAddress = email !== session.identity.email.trim().toLowerCase();
    if (!tokens.refresh_token) return respond("Google did not provide continuing access. Please reconnect and approve the requested permissions.");
    const scopes = new Set((tokens.scope ?? "").split(/\s+/));
    const gmailGranted = GMAIL_SCOPE.split(" ").filter(scope => !scope.endsWith("userinfo.email")).every(scope => scopes.has(scope));
    const calendarGranted = scopes.has("https://www.googleapis.com/auth/calendar.events");
    const providers = [...(gmailGranted ? ["gmail"] : []), ...(workspace && calendarGranted ? ["google_calendar"] : [])];
    if (!providers.length) return respond("No Gmail or Calendar permissions were granted. Please connect again and approve the services you need.");
    const tokenReference = await protect(tokens.refresh_token);
    // Each provider row stays owned by the authenticated profile. Never use
    // an admin token to attach a mailbox using only a supplied email address.
    // One mailbox belongs to one member of staff: a colleague's connected
    // address cannot be attached to this profile as well.
    const takenBy = await supabaseRequest<{ profile_id: string | null; provider: string }[]>(`/rest/v1/mailbox_connections?select=profile_id,provider&email=eq.${encodeURIComponent(email)}&active=is.true`, { method: "GET" }, session.accessToken).catch(() => []);
    if (takenBy.some((row) => row.profile_id && row.profile_id !== session.identity.profileId)) return respond(`${email} is already connected by another member of staff. Each Google account can be connected to one CRM account.`);
    for (const provider of providers) {
      const existing = await supabaseRequest<{ id: string }[]>(`/rest/v1/mailbox_connections?select=id&profile_id=eq.${session.identity.profileId}&provider=eq.${provider}&limit=1`, { method: "GET" }, session.accessToken);
      await supabaseRequest(existing[0] ? `/rest/v1/mailbox_connections?id=eq.${existing[0].id}&profile_id=eq.${session.identity.profileId}` : "/rest/v1/mailbox_connections", {
        method: existing[0] ? "PATCH" : "POST", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ ...(existing[0] ? {} : { id: crypto.randomUUID(), organisation_id: session.identity.organisationId, profile_id: session.identity.profileId, provider, connection_type: "personal" }), email, token_reference: tokenReference, active: true }),
      }, session.accessToken);
    }
    if (!gmailGranted || (workspace && !calendarGranted)) return respond(`Connected ${providers.join(" and ").replace("google_calendar", "Calendar")} as ${email}. Reconnect to approve the remaining Google permissions.`);
    return respond("", differentAddress ? email : "");
  } catch (error) {
    return redirect(exchangeFailure(error));
  }
}

/** Google sends an error code instead of a code when it, or the person, stopped the consent. Each one has a different fix. */
function googleRefusal(code: string | null): string {
  switch (code) {
    case "access_denied":
      return "Google did not complete the connection. If you pressed Cancel, connect again. If Google said the app is unverified or blocked, the Google Cloud project must list your address as a test user, or its consent screen must be set to Internal for your Workspace.";
    case "admin_policy_enforced":
      return "Your Google Workspace administrator has blocked this app. Ask them to allow it under Google Admin > Security > API controls, then connect again.";
    case "org_internal":
      return "This app's consent screen is set to Internal for a different Google Workspace. Sign in with an account from that Workspace, or ask the administrator to set the consent screen to External.";
    case "invalid_scope":
      return "Google refused the permissions this app asks for (Gmail send, Gmail read, Calendar). Enable the Gmail and Calendar APIs in the Google Cloud project and add those scopes to its consent screen.";
    default:
      return "Google connection was not completed. You can continue using the CRM and connect later.";
  }
}

/** The token exchange failed after consent: the client id, secret or redirect URI does not match what Google has. */
function exchangeFailure(error: unknown): string {
  if (error instanceof GmailError) {
    if (error.status === 401 || error.status === 400)
      return "Google refused the connection after consent. Check that the OAuth client secret is correct and that this site's /api/auth/gmail/callback address is listed under the client's authorised redirect URIs.";
    return `Google refused the connection (HTTP ${error.status}). Please try again in a moment.`;
  }
  return "Your Google connection could not be completed. Please reconnect; your CRM account remains available.";
}
