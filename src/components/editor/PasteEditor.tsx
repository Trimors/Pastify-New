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
 * The paste editor: a big title, the content, then one row of options and one of tools.
 * Every setting is a small menu, and the values go to the server as ordinary form fields.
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
  const expiryLabel = expiryOptions.find((o) => o.id === expiry)?.label ?? "Keep current";

  return (
    <form
      action={formAction}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          e.currentTarget.requestSubmit();
        }
      }}
    >
      {/* Every setting is sent as a plain field. */}
      <input type="hidden" name="format" value={format} />
      {format === "rich" && <input type="hidden" name="content" value={content} />}
      <input type="hidden" name="visibility" value={visibility} />
      <input type="hidden" name="expiry" value={expiry} />
      <input type="hidden" name="burnAfterRead" value={burn ? "true" : "false"} />
      {!viaEditCode && <input type="hidden" name="earning" value={earning && !earningBlocked ? "true" : "false"} />}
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

      <input
        id="title"
        name="title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={120}
        placeholder={filename || "Title"}
        aria-label="Title"
        className="w-full bg-transparent text-[1.75rem] font-medium tracking-tight outline-none placeholder:text-faint"
      />

      <div className="mt-3 min-h-[28vh] sm:min-h-[46vh]">
        {format === "rich" ? (
          <RichEditor key={richKey} value={content} onChange={setContent} />
        ) : (
          <div className="flex max-h-[62vh] min-h-[28vh] sm:min-h-[46vh] overflow-hidden rounded-lg border border-line bg-[#0e0913]">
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
                const { selectionStart: s, selectionEnd: end } = t;
                setContent(content.slice(0, s) + "  " + content.slice(end));
                requestAnimationFrame(() => t.setSelectionRange(s + 2, s + 2));
              }}
              onScroll={(e) => {
                if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop;
              }}
              spellCheck={false}
              placeholder="Paste or type code…"
              aria-label="Paste content"
              className="min-h-[28vh] sm:min-h-[46vh] flex-1 resize-none bg-transparent py-4 pr-4 font-mono text-[13.5px] leading-[1.7] outline-none placeholder:text-faint focus-visible:outline-none"
              wrap="off"
              required
            />
          </div>
        )}
      </div>

      {/* ── Options and tools ── */}
      <div className="mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-line pb-5">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
            <span className="hidden w-16 shrink-0 text-sm text-faint sm:inline">Options</span>

            {!viaEditCode && (mode === "create" || loggedIn) && (
              <Popover label="Edit code" active={!!editCode} up trigger={<><Icon name="pencil" size={14} /> Edit code</>}>
                {() => (
                  <div className="space-y-2">
                    <label className="label" htmlFor="opt-editcode">Custom edit code (optional)</label>
                    <input id="opt-editcode" value={editCode} onChange={(e) => setEditCode(e.target.value)} minLength={6} maxLength={64} autoComplete="off" className="input font-mono text-sm" placeholder={loggedIn ? (mode === "edit" ? "Leave blank to keep" : "Optional") : "We make one if empty"} />
                    <p className="text-xs text-muted">{loggedIn ? "Lets someone edit without your account." : "Needed to edit later without an account. We show it once after you create the paste."}</p>
                  </div>
                )}
              </Popover>
            )}

            <Popover label="Visibility" active={visibility !== "PUBLIC"} up trigger={<><Icon name="eye" size={14} /> {VIS_LABEL[visibility]} <Icon name="chevron" size={12} /></>}>
              {(close) => (
                <div className="space-y-1">
                  {(["PUBLIC", "UNLISTED", "PRIVATE"] as const).map((v) => (
                    <button key={v} type="button" disabled={v === "PRIVATE" && !loggedIn} onClick={() => { setVisibility(v); close(); }} className="menu-item disabled:opacity-40">
                      <span className="w-4">{visibility === v && <Icon name="check" size={14} className="text-rose" />}</span>
                      <span>
                        <span className="block">{VIS_LABEL[v]}</span>
                        <span className="block text-xs text-muted">{v === "PRIVATE" && !loggedIn ? "Sign in to make private pastes." : VIS_HINT[v]}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </Popover>

            <Popover label="Expiry" active={expiry !== "never" && expiry !== ""} up width="w-52" trigger={<><Icon name="clock" size={14} /> {expiry === "never" ? "Never expires" : expiryLabel} <Icon name="chevron" size={12} /></>}>
              {(close) => (
                <div className="space-y-0.5">
                  {mode === "edit" && (
                    <button type="button" onClick={() => { setExpiry(""); close(); }} className="menu-item">
                      <span className="w-4">{expiry === "" && <Icon name="check" size={14} className="text-rose" />}</span> Keep current
                    </button>
                  )}
                  {expiryOptions.map((o) => (
                    <button key={o.id} type="button" onClick={() => { setExpiry(o.id); close(); }} className="menu-item">
                      <span className="w-4">{expiry === o.id && <Icon name="check" size={14} className="text-rose" />}</span> {o.label}
                    </button>
                  ))}
                </div>
              )}
            </Popover>

            <Popover label="Password" active={!!password || (!!initial.hasPassword && !removePassword)} up trigger={<><Icon name="lock" size={14} /> {password ? "Password set" : initial.hasPassword && !removePassword ? "Password on" : "Password"}</>}>
              {() => (
                <div className="space-y-2">
                  <label className="label" htmlFor="opt-password">Password</label>
                  <input id="opt-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className="input" placeholder={initial.hasPassword ? "Leave blank to keep" : "Optional"} />
                  {initial.hasPassword && (
                    <label className="flex items-center gap-2 text-xs text-muted">
                      <input type="checkbox" checked={removePassword} onChange={(e) => setRemovePassword(e.target.checked)} className="accent-[#D13BD0]" /> Remove password
                    </label>
                  )}
                </div>
              )}
            </Popover>

            <button type="button" onClick={() => setBurn((b) => !b)} aria-pressed={burn} className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm hover:bg-surface-2 ${burn ? "text-paper" : "text-muted hover:text-paper"}`}>
              <Icon name="flame" size={14} className={burn ? "text-warn" : ""} /> Burn after read
            </button>

            {!viaEditCode && (
              <button
                type="button"
                disabled={earningBlocked}
                onClick={() => setEarning((v) => !v)}
                aria-pressed={earning && !earningBlocked}
                title={!loggedIn ? "Sign in to earn from views" : visibility === "PRIVATE" || burn ? "Not available for private or burn-after-read pastes" : "Shows an ad beside your paste. You earn per unique view."}
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-45 ${earning && !earningBlocked ? "text-rose" : "text-muted hover:text-paper"}`}
              >
                <Icon name="dollar" size={14} /> Earning {earning && !earningBlocked ? "on" : "off"}
              </button>
            )}

            {ownerSettings && (
              <Popover label="More options" active={!!(folder || tags || description)} up width="w-72" trigger={<><Icon name="folder" size={14} /> More</>}>
                {() => (
                  <div className="space-y-3">
                    <div>
                      <label className="label" htmlFor="opt-folder">Folder</label>
                      <input id="opt-folder" list="folders" value={folder} onChange={(e) => setFolder(e.target.value)} maxLength={60} className="input" placeholder="None" />
                      <datalist id="folders">{folders.map((f) => <option key={f} value={f} />)}</datalist>
                    </div>
                    <div>
                      <label className="label" htmlFor="opt-tags">Tags</label>
                      <input id="opt-tags" value={tags} onChange={(e) => setTags(e.target.value)} className="input" placeholder="roblox, config, lua" />
                    </div>
                    <div>
                      <label className="label" htmlFor="opt-desc">Description</label>
                      <textarea id="opt-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3} className="input resize-none" placeholder="Shown in link previews." />
                    </div>
                  </div>
                )}
              </Popover>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
            <span className="hidden w-16 shrink-0 text-sm text-faint sm:inline">Tools</span>

            {loggedIn && !viaEditCode && loadTemplateAction ? (
              <Popover label="Insert template" up width="w-64" trigger={<><Icon name="template" size={14} /> Insert template</>}>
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
                    <Link href="/dashboard/templates?new" className="menu-item text-rose"><Icon name="plus" size={14} /> Create new template…</Link>
                  </div>
                )}
              </Popover>
            ) : (
              !viaEditCode && (
                <span title="Sign in to use templates" className="inline-flex cursor-not-allowed items-center gap-1.5 px-2 py-1 text-sm text-faint">
                  <Icon name="template" size={14} /> Insert template
                </span>
              )
            )}

            {cloneAction && (
              <Popover label="Clone from paste" up width="w-80" trigger={<><Icon name="copy" size={14} /> Clone</>}>
                {(close) => (
                  <div className="space-y-2">
                    <label className="label" htmlFor="opt-clone">Paste URL or ID</label>
                    <div className="flex gap-2">
                      <input id="opt-clone" ref={cloneInput} placeholder="pastebin.com/abc123" className="input !py-1.5 font-mono text-sm" />
                      <button type="button" disabled={busy} className="btn btn-secondary btn-sm" onClick={async () => {
                        setBusy(true);
                        const r = await cloneAction(cloneInput.current?.value ?? "");
                        setBusy(false);
                        if (r.error) return setToolMsg(r.error);
                        load(r.data!);
                        setToolMsg(`Cloned from ${r.data!.source}.`);
                        close();
                      }}>
                        {busy ? "…" : "Clone"}
                      </button>
                    </div>
                    <p className="text-xs text-muted">Pastify, Pastebin, Rentry, GitHub Gist, paste.ee and dpaste. Replaces the editor content.</p>
                  </div>
                )}
              </Popover>
            )}

            <div className="ml-1 inline-flex rounded-md border border-line p-0.5 text-xs font-medium" role="tablist" aria-label="Paste format">
              {(["rich", "code"] as const).map((f) => (
                <button key={f} type="button" role="tab" aria-selected={format === f} onClick={() => switchFormat(f)} className={`rounded px-2 py-1 ${format === f ? "bg-surface-3 text-paper" : "text-muted hover:text-paper"}`}>
                  {f === "rich" ? "Rich text" : "Code"}
                </button>
              ))}
            </div>

            {format === "code" && (
              <>
                <input value={filename} onChange={(e) => setFilename(e.target.value)} placeholder="filename.ext" aria-label="File name" className="input ml-1 !w-36 !py-1 font-mono text-xs" />
                <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Language" className="input !w-36 !py-1 text-xs">
                  <option value="auto">Auto{detected ? ` · ${LANGUAGES.find((l) => l.id === detected)?.label}` : ""}</option>
                  {LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                </select>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <button className="btn btn-primary" disabled={pending}>
            {pending ? "Saving…" : mode === "create" ? "Create paste" : "Save changes"}
          </button>
          <span className="hidden text-[11px] text-faint sm:block"><kbd>Ctrl</kbd> <kbd>Enter</kbd></span>
        </div>
      </div>

      {(state?.error || toolMsg) && (
        <p className={`mt-3 text-sm ${state?.error ? "text-bad" : "text-muted"}`}>{state?.error ?? toolMsg}</p>
      )}
    </form>
  );
}
