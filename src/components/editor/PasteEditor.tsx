"use client";
import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { LANGUAGES, detectLanguage } from "@/lib/languages";
import { Icon } from "../Icon";
import { Popover } from "./Popover";
import { RichEditor } from "./RichEditor";

type Format = "code" | "rich";
type Vis = "PUBLIC" | "UNLISTED" | "PRIVATE";

type Initial = {
  title?: string;
  filename?: string;
  language?: string;
  content?: string;
  format?: Format;
  description?: string;
  tags?: string;
  visibility?: Vis;
  earning?: boolean;
  burnAfterRead?: boolean;
  folder?: string;
  hasPassword?: boolean;
};

type Loaded = { title: string; content: string; format: Format; language?: string; filename?: string };

type Props = {
  action: (state: { error?: string } | undefined, form: FormData) => Promise<{ error?: string } | undefined>;
  loggedIn: boolean;
  initial?: Initial;
  folders?: string[];
  templates?: { id: string; title: string }[];
  expiryOptions: { id: string; label: string }[];
  mode: "create" | "edit";
  /** Editing through an edit code: owner-only settings are hidden. */
  viaEditCode?: boolean;
  cloneAction?: (input: string) => Promise<{ error?: string; data?: Loaded & { source: string } }>;
  loadTemplateAction?: (id: string) => Promise<{ error?: string; data?: Loaded }>;
};

const FORMAT_KEY = "pastify:format";
const VIS_LABEL: Record<Vis, string> = { PUBLIC: "Public", UNLISTED: "Unlisted", PRIVATE: "Private" };
const VIS_HINT: Record<Vis, string> = {
  PUBLIC: "Listed on Explore and your profile.",
  UNLISTED: "Only people with the link can open it.",
  PRIVATE: "Only you can open it.",
};

/**
 * The paste editor: a writing card (format, file name, template and import in its header)
 * beside a settings panel. Values go to the server as ordinary form fields.
 */
export function PasteEditor({ action, loggedIn, initial = {}, folders = [], templates = [], expiryOptions, mode, viaEditCode, cloneAction, loadTemplateAction }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [format, setFormat] = useState<Format>(initial.format ?? "rich");
  const [content, setContent] = useState(initial.content ?? "");
  const [richKey, setRichKey] = useState(0);
  const [title, setTitle] = useState(initial.title ?? "");
  const [filename, setFilename] = useState(initial.filename ?? "");
  const [language, setLanguage] = useState(initial.language ?? "auto");
  const [visibility, setVisibility] = useState<Vis>(initial.visibility ?? "PUBLIC");
  const [earning, setEarning] = useState(initial.earning ?? loggedIn);
  const [burn, setBurn] = useState(initial.burnAfterRead ?? false);
  const [expiry, setExpiry] = useState(mode === "create" ? "never" : "");
  const [password, setPassword] = useState("");
  const [removePassword, setRemovePassword] = useState(false);
  const [editCode, setEditCode] = useState("");
  const [folder, setFolder] = useState(initial.folder ?? "");
  const [tags, setTags] = useState(initial.tags ?? "");
  const [description, setDescription] = useState(initial.description ?? "");
  const [toolMsg, setToolMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cloneInput = useRef<HTMLInputElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const ownerSettings = loggedIn && !viaEditCode;
  const earningBlocked = !loggedIn || visibility === "PRIVATE" || burn;

  // New pastes remember the last format used.
  useEffect(() => {
    if (mode !== "create" || initial.format) return;
    try {
      const saved = localStorage.getItem(FORMAT_KEY);
      if (saved === "rich" || saved === "code") setFormat(saved);
    } catch {}
  }, [mode, initial.format]);

  function switchFormat(f: Format) {
    if (f === format) return;
    if (content && f === "code") {
      const div = document.createElement("div");
      div.innerHTML = content.replace(/<\/(p|h1|h2|h3|li|blockquote|pre)>/g, "\n").replace(/<br\s*\/?>/g, "\n");
      setContent((div.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim());
    } else if (f === "rich") {
      if (content) {
        const esc = content.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        setContent(esc.split("\n").map((l) => `<p>${l}</p>`).join(""));
      }
      setRichKey((k) => k + 1);
    }
    setFormat(f);
    try {
      localStorage.setItem(FORMAT_KEY, f);
    } catch {}
  }

  function load(d: Loaded) {
    setFormat(d.format);
    setContent(d.content);
    setRichKey((k) => k + 1);
    if (!title) setTitle(d.title);
    if (d.filename) setFilename(d.filename);
    if (d.language) setLanguage(d.language);
  }

  const lines = useMemo(() => Math.max(1, content.split("\n").length), [content]);
  const detected = detectLanguage(filename);

  const earnOn = earning && !earningBlocked;
  const earnHint = !loggedIn ? "Sign in to earn from views." : visibility === "PRIVATE" || burn ? "Not available for private or burn-after-read pastes." : "An ad shows beside your paste. You earn per unique view.";

  return (
    <form
      action={formAction}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          e.currentTarget.requestSubmit();
        }
      }}
      className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]"
    >
      {/* Every setting is sent as a plain field. */}
      <input type="hidden" name="format" value={format} />
      {format === "rich" && <input type="hidden" name="content" value={content} />}
      <input type="hidden" name="visibility" value={visibility} />
      <input type="hidden" name="expiry" value={expiry} />
      <input type="hidden" name="burnAfterRead" value={burn ? "true" : "false"} />
      {!viaEditCode && <input type="hidden" name="earning" value={earnOn ? "true" : "false"} />}
      {password && <input type="hidden" name="password" value={password} />}
      {removePassword && <input type="hidden" name="removePassword" value="on" />}
      {editCode && <input type="hidden" name="editCode" value={editCode} />}
      {ownerSettings && (
        <>
          <input type="hidden" name="folder" value={folder} />
          <input type="hidden" name="tags" value={tags} />
          <input type="hidden" name="description" value={description} />
        </>
      )}
      {format === "code" && (
        <>
          <input type="hidden" name="filename" value={filename} />
          <input type="hidden" name="language" value={language} />
        </>
      )}

      {/* ── Writing area ── */}
      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface-2/60 px-3 py-2">
          <div className="inline-flex rounded-lg bg-ink/60 p-0.5 text-xs font-medium" role="tablist" aria-label="Paste format">
            {(["rich", "code"] as const).map((f) => (
              <button key={f} type="button" role="tab" aria-selected={format === f} onClick={() => switchFormat(f)} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 ${format === f ? "bg-surface-3 text-paper" : "text-muted hover:text-paper"}`}>
                <Icon name={f === "rich" ? "book" : "code"} size={13} /> {f === "rich" ? "Rich text" : "Code"}
              </button>
            ))}
          </div>
          {format === "code" && (
            <>
              <input value={filename} onChange={(e) => setFilename(e.target.value)} placeholder="filename.ext" aria-label="File name" className="input !w-32 !rounded-md !py-1 font-mono text-xs" />
              <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Language" className="input !w-32 !rounded-md !py-1 text-xs">
                <option value="auto">Auto{detected ? ` · ${LANGUAGES.find((l) => l.id === detected)?.label}` : ""}</option>
                {LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
              </select>
            </>
          )}
          <div className="ml-auto flex items-center gap-0.5">
            {loggedIn && !viaEditCode && loadTemplateAction ? (
              <Popover label="Insert template" width="w-64" align="right" trigger={<><Icon name="template" size={14} /> <span className="hidden sm:inline">Template</span></>}>
                {(close) => (
                  <div className="space-y-1">
                    {templates.length ? (
                      templates.map((t) => (
                        <button key={t.id} type="button" className="menu-item" onClick={async () => {
                          const r = await loadTemplateAction(t.id);
                          if (r.error) return setToolMsg(r.error);
                          load(r.data!);
                          close();
                        }}>
                          <Icon name="template" size={14} className="text-muted" /> {t.title}
                        </button>
                      ))
                    ) : (
                      <p className="px-1 py-1 text-sm text-muted">No templates yet.</p>
                    )}
                    <div className="divider my-1" />
                    <Link href="/dashboard/templates?new" className="menu-item text-rose"><Icon name="plus" size={14} /> New template…</Link>
                  </div>
                )}
              </Popover>
            ) : (
              !viaEditCode && (
                <span title="Sign in to use templates" className="inline-flex cursor-not-allowed items-center gap-1.5 px-2 py-1 text-sm text-faint">
                  <Icon name="template" size={14} /> <span className="hidden sm:inline">Template</span>
                </span>
              )
            )}
            {cloneAction && (
              <Popover label="Import from a link" width="w-80" align="right" trigger={<><Icon name="link" size={14} /> <span className="hidden sm:inline">Import</span></>}>
                {(close) => (
                  <div className="space-y-2">
                    <label className="label" htmlFor="opt-clone">Paste link or ID</label>
                    <div className="flex gap-2">
                      <input id="opt-clone" ref={cloneInput} placeholder="pastebin.com/abc123" className="input !py-1.5 font-mono text-sm" />
                      <button type="button" disabled={busy} className="btn btn-secondary btn-sm" onClick={async () => {
                        setBusy(true);
                        const r = await cloneAction(cloneInput.current?.value ?? "");
                        setBusy(false);
                        if (r.error) return setToolMsg(r.error);
                        load(r.data!);
                        setToolMsg(`Imported from ${r.data!.source}.`);
                        close();
                      }}>
                        {busy ? "…" : "Import"}
                      </button>
                    </div>
                    <p className="text-xs text-muted">Pastify, Pastebin, Rentry, GitHub Gist, paste.ee and dpaste. Replaces what&apos;s in the editor.</p>
                  </div>
                )}
              </Popover>
            )}
          </div>
        </div>

        <div className="px-5 pt-5">
          <input
            id="title"
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder={filename || "Untitled paste"}
            aria-label="Title"
            className="w-full bg-transparent text-xl font-semibold tracking-tight outline-none placeholder:text-faint"
          />
        </div>

        <div className="min-h-[34vh] px-5 pb-5 pt-2 sm:min-h-[52vh]">
          {format === "rich" ? (
            <RichEditor key={richKey} value={content} onChange={setContent} />
          ) : (
            <div className="mt-2 flex max-h-[64vh] min-h-[32vh] overflow-hidden rounded-lg border border-line bg-[#0e0913] sm:min-h-[48vh]">
              <div ref={gutter} className="select-none overflow-hidden py-4 pl-3 pr-3 text-right font-mono text-[13.5px] leading-[1.7] text-faint" aria-hidden>
                {Array.from({ length: lines }, (_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <textarea
                name="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Tab") return;
                  e.preventDefault();
                  const t = e.currentTarget;
                  const { selectionStart: st, selectionEnd: end } = t;
                  setContent(content.slice(0, st) + "  " + content.slice(end));
                  requestAnimationFrame(() => t.setSelectionRange(st + 2, st + 2));
                }}
                onScroll={(e) => {
                  if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop;
                }}
                spellCheck={false}
                placeholder="Paste or type code…"
                aria-label="Paste content"
                className="min-h-[32vh] flex-1 resize-none bg-transparent py-4 pr-4 font-mono text-[13.5px] leading-[1.7] outline-none placeholder:text-faint focus-visible:outline-none sm:min-h-[48vh]"
                wrap="off"
                required
              />
            </div>
          )}
        </div>
      </section>

      {/* ── Settings panel ── */}
      <aside className="space-y-4 rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-[76px]">
        <p className="text-sm font-semibold">Paste settings</p>

        <div>
          <p className="label">Who can see it</p>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-ink/60 p-1" role="radiogroup" aria-label="Visibility">
            {(["PUBLIC", "UNLISTED", "PRIVATE"] as const).map((v) => (
              <button key={v} type="button" role="radio" aria-checked={visibility === v} disabled={v === "PRIVATE" && !loggedIn} title={v === "PRIVATE" && !loggedIn ? "Sign in to make private pastes." : VIS_HINT[v]} onClick={() => setVisibility(v)} className={`rounded-md py-1.5 text-xs font-medium disabled:opacity-40 ${visibility === v ? "bg-surface-3 text-paper" : "text-muted hover:text-paper"}`}>
                {VIS_LABEL[v]}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-faint">{VIS_HINT[visibility]}</p>
        </div>

        <div>
          <label className="label" htmlFor="opt-expiry">Expires</label>
          <select id="opt-expiry" value={expiry} onChange={(e) => setExpiry(e.target.value)} className="input !py-2 text-sm">
            {mode === "edit" && <option value="">Keep current</option>}
            {expiryOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="opt-password">Password <span className="font-normal text-faint">(optional)</span></label>
          <input id="opt-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className="input !py-2 text-sm" placeholder={initial.hasPassword ? "Leave blank to keep" : "None"} />
          {initial.hasPassword && (
            <label className="mt-1.5 flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" checked={removePassword} onChange={(e) => setRemovePassword(e.target.checked)} className="accent-[#D13BD0]" /> Remove password
            </label>
          )}
        </div>

        <div className="space-y-1 border-t border-line pt-3">
          <Switch on={burn} onChange={() => setBurn((b) => !b)} label="Burn after read" hint="Deleted after the first view." />
          {!viaEditCode && <Switch on={earnOn} disabled={earningBlocked} onChange={() => setEarning((v) => !v)} label="Earn from views" hint={earnHint} accent />}
        </div>

        {(!viaEditCode && (mode === "create" || loggedIn)) || ownerSettings ? (
          <details className="group border-t border-line pt-3">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm text-muted hover:text-paper">
              More options <Icon name="chevron" size={12} className="transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-3 space-y-3">
              {!viaEditCode && (mode === "create" || loggedIn) && (
                <div>
                  <label className="label" htmlFor="opt-editcode">Edit code</label>
                  <input id="opt-editcode" value={editCode} onChange={(e) => setEditCode(e.target.value)} minLength={6} maxLength={64} autoComplete="off" className="input !py-2 font-mono text-sm" placeholder={loggedIn ? (mode === "edit" ? "Leave blank to keep" : "Optional") : "We make one if empty"} />
                  <p className="mt-1 text-[11px] text-faint">{loggedIn ? "Lets someone edit without your account." : "Needed to edit later without an account. Shown once after you create."}</p>
                </div>
              )}
              {ownerSettings && (
                <>
                  <div>
                    <label className="label" htmlFor="opt-folder">Folder</label>
                    <input id="opt-folder" list="folders" value={folder} onChange={(e) => setFolder(e.target.value)} maxLength={60} className="input !py-2 text-sm" placeholder="None" />
                    <datalist id="folders">{folders.map((f) => <option key={f} value={f} />)}</datalist>
                  </div>
                  <div>
                    <label className="label" htmlFor="opt-tags">Tags</label>
                    <input id="opt-tags" value={tags} onChange={(e) => setTags(e.target.value)} className="input !py-2 text-sm" placeholder="roblox, config, lua" />
                  </div>
                  <div>
                    <label className="label" htmlFor="opt-desc">Description</label>
                    <textarea id="opt-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3} className="input resize-none text-sm" placeholder="Shown in link previews." />
                  </div>
                </>
              )}
            </div>
          </details>
        ) : null}

        <div className="border-t border-line pt-4">
          <button className="btn btn-primary w-full !py-2.5" disabled={pending}>
            {pending ? "Saving…" : mode === "create" ? "Create paste" : "Save changes"}
          </button>
          <p className="mt-2 text-center text-[11px] text-faint"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> works too</p>
          {(state?.error || toolMsg) && <p className={`mt-2 text-center text-sm ${state?.error ? "text-bad" : "text-muted"}`}>{state?.error ?? toolMsg}</p>}
        </div>
      </aside>
    </form>
  );
}

function Switch({ on, onChange, label, hint, disabled, accent }: { on: boolean; onChange: () => void; label: string; hint: string; disabled?: boolean; accent?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={onChange} className="flex w-full items-start gap-3 rounded-md py-1.5 text-left disabled:cursor-not-allowed disabled:opacity-45">
      <span className={`mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${on ? (accent ? "bg-gradient" : "bg-paper/80") : "bg-surface-3"}`}>
        <span className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${on ? "translate-x-4" : ""} ${on && !accent ? "!bg-ink" : ""}`} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm">{label}</span>
        <span className="block text-[11px] text-faint">{hint}</span>
      </span>
    </button>
  );
}
