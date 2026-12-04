"use client";
import {useFunctionAccess} from "./function-access-context";
import { useEffect, useState } from "react";
type Status = { email: string; gmail: boolean; calendar: boolean; drive: boolean; ai: boolean; oauthConfigured: boolean };
export function WorkspaceConnection() {
  const allowed=useFunctionAccess(),messagesEnabled=allowed("communications"),calendarEnabled=allowed("calendar");
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");
  // The outcome of a Google connection, shown once after the round trip and
  // then dropped from the address so it never comes back on a reload.
  const [outcome, setOutcome] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  useEffect(() => {
    if(!messagesEnabled&&!calendarEnabled)return;
    const controller = new AbortController();
    const announce = () => {
      const address = new URL(window.location.href);
      const result = address.searchParams.get("gmail");
      if (!result) return;
      const problem = address.searchParams.get("workspace_error");
      const connectedAs = address.searchParams.get("connected_as");
      setOutcome(result === "error" && problem
        ? { kind: "error", text: problem }
        : { kind: "ok", text: connectedAs ? `Google connected as ${connectedAs}. Case email will go from that address; it differs from your CRM sign-in email.` : "Google connected. Gmail and Calendar are ready to use." });
      for (const key of ["workspace_error", "gmail", "connected_as"]) address.searchParams.delete(key);
      window.history.replaceState(window.history.state, "", address.toString());
    };
    announce();
    void fetch("/api/crm/workspace-connection", { cache: "no-store", signal: controller.signal }).then(async response => {
      const body = await response.json(); if (!response.ok) throw new Error(body.error);
      if (!controller.signal.aborted) setStatus(body);
    }).catch(reason => { if (!controller.signal.aborted) setError(reason.message || "Connections could not be checked."); });
    return () => controller.abort();
  }, [messagesEnabled,calendarEnabled]);
  if(!messagesEnabled&&!calendarEnabled)return null;
  return <div className="workspaceConnection" aria-label="Your workspace connections"><div><strong>{status?.email || "Your workspace"}</strong><span>{status ? `Gmail: ${status.gmail ? "connected" : "connect required"} · Calendar: ${status.calendar ? "connected" : "connect required"} · Shared Drive: ${status.drive ? "configured" : "setup required"} · Copilot: ${status.ai ? "configured" : "setup required"}` : error ? "Connection status unavailable" : "Checking connections…"}</span>{error && <p role="alert">{error}</p>}{outcome && <p role={outcome.kind === "error" ? "alert" : "status"} className={`connectionOutcome ${outcome.kind}`}>{outcome.text} <button type="button" className="textButton" onClick={() => setOutcome(null)}>Dismiss</button></p>}</div>{status?.oauthConfigured && <a href={messagesEnabled?(calendarEnabled?"/api/auth/gmail/start?workspace=1":"/api/auth/gmail/start"):"/api/auth/calendar/start"}>{messagesEnabled?(calendarEnabled?"Connect Gmail & Calendar":"Connect Gmail"):"Connect Calendar"}</a>}</div>;
}
