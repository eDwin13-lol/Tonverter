import { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Info,
  Settings,
  X,
} from 'lucide-react';

interface TutorialModalProps {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  onOpenSettings?: () => void;
}

const SECTIONS = [
  { id: 'tut-overview', label: 'Overview' },
  { id: 'tut-part-1', label: '1. Origin URL' },
  { id: 'tut-part-2', label: '2. Cloud Project' },
  { id: 'tut-part-3', label: '3. Enable APIs' },
  { id: 'tut-part-4', label: '4. Consent Screen' },
  { id: 'tut-part-5', label: '5. Client ID' },
  { id: 'tut-part-6', label: '6. API Key' },
  { id: 'tut-part-7', label: '7. Enter Keys' },
  { id: 'tut-part-8', label: '8. Connect Drive' },
  { id: 'tut-part-9', label: '9. Convert Videos' },
  { id: 'tut-troubleshooting', label: 'Troubleshooting' },
] as const;

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const ENV_SNIPPET = `VITE_GOOGLE_CLIENT_ID=1234567890-abc.apps.googleusercontent.com
VITE_GOOGLE_API_KEY=AIzaSy...
VITE_GOOGLE_APP_ID=123456789012`;

function CopySnippet({ value, multiline = false }: { value: string; multiline?: boolean }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div className="mt-2 flex items-start justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2">
      <code
        className={`min-w-0 flex-1 font-mono text-xs text-indigo-300 ${
          multiline ? 'whitespace-pre-wrap break-all' : 'break-all'
        }`}
      >
        {value}
      </code>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`Copy ${multiline ? 'snippet' : value}`}
        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-100"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3 text-emerald-400" />
            Copied
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            Copy
          </>
        )}
      </button>
    </div>
  );
}

function Callout({
  variant = 'tip',
  children,
}: {
  variant?: 'tip' | 'important';
  children: React.ReactNode;
}) {
  const isImportant = variant === 'important';
  return (
    <div
      className={`mt-3 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
        isImportant
          ? 'border-amber-500/25 bg-amber-500/10 text-amber-200'
          : 'border-indigo-500/25 bg-indigo-500/10 text-indigo-200'
      }`}
    >
      {isImportant ? (
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
      ) : (
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
      )}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

function SectionHeading({ id, badge, title }: { id: string; badge?: string; title: string }) {
  return (
    <h2
      id={id}
      className="flex scroll-mt-4 items-center gap-2 border-b border-zinc-800 pb-2 text-sm font-semibold text-zinc-100"
    >
      {badge && (
        <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-semibold text-indigo-300 ring-1 ring-indigo-500/30">
          {badge}
        </span>
      )}
      <span>{title}</span>
    </h2>
  );
}

export function TutorialModal({ dialogRef, onOpenSettings }: TutorialModalProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const pressedOutsideRef = useRef(false);
  const [consentUi, setConsentUi] = useState<'new' | 'classic'>('new');
  const [activeSection, setActiveSection] = useState<string>(SECTIONS[0].id);

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  const closeTutorial = () => {
    dialogRef.current?.close();
  };

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const scrollToSection = (sectionId: string) => {
    setActiveSection(sectionId);
    const container = contentRef.current;
    const target = container?.querySelector<HTMLElement>(`#${sectionId}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOpenSettingsClick = () => {
    closeTutorial();
    onOpenSettings?.();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="tutorial-modal-title"
      {...({ closedby: 'any' } as Record<string, string>)}
      onPointerDown={(e) => {
        if (dialogRef.current) {
          pressedOutsideRef.current = isOutsideDialog(e, dialogRef.current);
        }
      }}
      onPointerUp={(e) => {
        if (
          !('closedBy' in HTMLDialogElement.prototype) &&
          dialogRef.current &&
          pressedOutsideRef.current &&
          isOutsideDialog(e, dialogRef.current)
        ) {
          closeTutorial();
        }
        pressedOutsideRef.current = false;
      }}
      className="m-auto w-[min(94vw,60rem)] rounded-2xl border border-zinc-800 bg-zinc-900 p-0 text-zinc-100 shadow-2xl"
    >
      <div className="flex max-h-[88vh] flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-zinc-800 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h1 id="tutorial-modal-title" className="text-base font-semibold text-zinc-100">
                Tonverter Setup &amp; Usage Tutorial
              </h1>
              <p className="text-xs text-zinc-400">
                Step-by-step guide to connecting Google Drive and converting videos
              </p>
            </div>
          </div>

          <button
            type="button"
            autoFocus
            onClick={closeTutorial}
            aria-label="Close tutorial"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: Sidebar nav + scrollable guide */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Quick-jump navigation */}
          <nav
            aria-label="Tutorial sections"
            className="flex shrink-0 gap-1 overflow-x-auto border-b border-zinc-800 bg-zinc-950/60 p-2.5 md:w-48 md:flex-col md:overflow-x-visible md:overflow-y-auto md:border-b-0 md:border-r md:p-3"
          >
            {SECTIONS.map((section) => {
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => scrollToSection(section.id)}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium whitespace-nowrap transition md:w-full ${
                    isActive
                      ? 'bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/30'
                      : 'text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-200'
                  }`}
                >
                  {section.label}
                </button>
              );
            })}
          </nav>

          {/* Guide content */}
          <div
            ref={contentRef}
            className="min-h-0 flex-1 space-y-8 overflow-y-auto px-5 py-5 text-xs leading-relaxed text-zinc-300 sm:px-6"
          >
            {/* Overview */}
            <section className="space-y-3">
              <SectionHeading id="tut-overview" title="What You Will Get at the End" />
              <p>
                This beginner-friendly guide walks you through{' '}
                <strong className="text-zinc-100">
                  every single click, menu, button position, and field
                </strong>{' '}
                required to connect <strong className="text-zinc-100">Tonverter</strong> to your
                Google Drive. You only need to do the Google Cloud setup{' '}
                <strong className="text-zinc-100">once</strong> — it is completely free for personal
                use (no credit card required for Google Drive API / Google Picker API).
              </p>

              <div className="overflow-x-auto rounded-xl border border-zinc-800">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-950 text-zinc-400">
                      <th className="px-3 py-2 font-medium">Value</th>
                      <th className="px-3 py-2 font-medium">Looks Like</th>
                      <th className="px-3 py-2 font-medium">Required?</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80">
                    <tr>
                      <td className="px-3 py-2 font-medium text-zinc-100">OAuth 2.0 Client ID</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-indigo-300">
                        1234567890-abc123def.apps.googleusercontent.com
                      </td>
                      <td className="px-3 py-2">Yes (for Google Picker &amp; uploading back)</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-medium text-zinc-100">Google Picker API Key</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-indigo-300">
                        AIzaSyB1234567890abcdef...
                      </td>
                      <td className="px-3 py-2">Yes (for Picker &amp; public Drive links)</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-medium text-zinc-100">
                        Google Cloud Project Number (App ID)
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-indigo-300">
                        123456789012
                      </td>
                      <td className="px-3 py-2">Optional (recommended for Google Picker)</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <Callout variant="tip">
                <strong className="text-indigo-100">Tip:</strong> Open a blank Notepad/Notes window
                so you can temporarily paste these 3 values as you create them.
              </Callout>
            </section>

            {/* Part 1 */}
            <section className="space-y-2.5">
              <SectionHeading
                id="tut-part-1"
                badge="Part 1"
                title="Find Your Tonverter Website Address (Origin)"
              />
              <p>Before going to Google Cloud, you need the exact address where you open Tonverter.</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong className="text-zinc-100">If running Tonverter locally:</strong> Look at
                  your browser&apos;s address bar. It is usually:
                  <CopySnippet value="http://localhost:5173" />
                </li>
                <li>
                  <strong className="text-zinc-100">
                    If deployed online (Vercel, Netlify, GitHub Pages, custom domain):
                  </strong>{' '}
                  Copy the base URL from your browser&apos;s address bar, for example:
                  <CopySnippet value="https://tonverter.vercel.app" />
                </li>
              </ul>
              {currentOrigin && currentOrigin !== 'null' && (
                <div>
                  <p className="mt-2 text-zinc-400">Your current browser origin right now is:</p>
                  <CopySnippet value={currentOrigin} />
                </div>
              )}
              <Callout variant="important">
                <strong className="text-amber-100">Important rule:</strong> Do <strong>NOT</strong>{' '}
                include a trailing slash <code className="rounded bg-zinc-900 px-1">/</code> or
                anything after the port/domain.
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    Correct:{' '}
                    <code className="rounded bg-zinc-900 px-1 text-emerald-300">
                      http://localhost:5173
                    </code>
                  </span>
                  <span>
                    Wrong:{' '}
                    <code className="rounded bg-zinc-900 px-1 text-red-300">
                      http://localhost:5173/
                    </code>
                  </span>
                </div>
              </Callout>
            </section>

            {/* Part 2 */}
            <section className="space-y-2.5">
              <SectionHeading
                id="tut-part-2"
                badge="Part 2"
                title="Create a Google Cloud Project"
              />
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  Open your browser and go to{' '}
                  <a
                    href="https://console.cloud.google.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-indigo-400 underline-offset-2 hover:text-indigo-300 hover:underline"
                  >
                    https://console.cloud.google.com/
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
                <li>
                  Sign in with your Google account (if prompted to agree to Terms of Service, check
                  the box and click <strong className="text-zinc-100">Agree and Continue</strong> in
                  the bottom-right of the popup).
                </li>
                <li>
                  Look at the <strong className="text-zinc-100">top-left blue/white bar</strong> of
                  Google Cloud Console. Right next to the &ldquo;Google Cloud&rdquo; logo, click the{' '}
                  <strong className="text-zinc-100">project dropdown button</strong> (it may say{' '}
                  <em>Select a project</em> or an existing project name).
                </li>
                <li>
                  In the <strong className="text-zinc-100">Select a resource</strong> popup, click{' '}
                  <strong className="text-zinc-100">New Project</strong> in the{' '}
                  <strong className="text-zinc-100">top-right corner</strong>.
                </li>
                <li>
                  On the <strong className="text-zinc-100">New Project</strong> page:
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    <li>
                      <strong className="text-zinc-100">Project name:</strong> Type{' '}
                      <code className="rounded bg-zinc-800 px-1 py-0.5 text-zinc-100">
                        Tonverter
                      </code>{' '}
                      (or any name you like).
                    </li>
                    <li>
                      <strong className="text-zinc-100">Location:</strong> Leave it as{' '}
                      <strong className="text-zinc-100">No organization</strong> (default).
                    </li>
                  </ul>
                </li>
                <li>
                  Click the blue <strong className="text-zinc-100">Create</strong> button below the
                  form.
                </li>
                <li>
                  Wait 5–10 seconds. The notification bell icon in the{' '}
                  <strong className="text-zinc-100">top-right corner</strong> will show a green
                  checkmark when ready.
                </li>
                <li>
                  Click the <strong className="text-zinc-100">project dropdown button</strong> in
                  the top-left bar again and select <strong className="text-zinc-100">Tonverter</strong>.
                </li>
                <li>
                  <strong className="text-zinc-100">Save your Project Number (App ID):</strong> Look
                  at the <strong className="text-zinc-100">Welcome / Project info</strong> card on
                  the left side of the dashboard. Copy the 12-digit{' '}
                  <strong className="text-zinc-100">Project number</strong> (<em>not</em> Project
                  ID) into your Notepad labeled <strong className="text-zinc-100">App ID</strong>.
                  <span className="mt-0.5 block text-zinc-400">
                    (If you don&apos;t see it, click the ☰ Navigation menu → Cloud Overview →
                    Dashboard, and look in the Project info box.)
                  </span>
                </li>
              </ol>
            </section>

            {/* Part 3 */}
            <section className="space-y-3">
              <SectionHeading
                id="tut-part-3"
                badge="Part 3"
                title="Enable the Two Required Google APIs"
              />
              <p>
                Tonverter needs <strong className="text-zinc-100">Google Drive API</strong> and{' '}
                <strong className="text-zinc-100">Google Picker API</strong> turned on.
              </p>

              <div className="space-y-3">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5">
                  <h3 className="text-xs font-semibold text-zinc-100">3A. Enable Google Drive API</h3>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                    <li>
                      Click the <strong className="text-zinc-100">☰ Navigation menu</strong> in the
                      very top-left corner → <strong className="text-zinc-100">APIs &amp; Services</strong>{' '}
                      → <strong className="text-zinc-100">Library</strong>.
                    </li>
                    <li>
                      In the center search bar (<strong className="text-zinc-100">Search for APIs &amp; Services</strong>),
                      type <code className="rounded bg-zinc-800 px-1 py-0.5 text-zinc-100">Google Drive API</code>{' '}
                      and press <strong className="text-zinc-100">Enter</strong>.
                    </li>
                    <li>
                      Click the <strong className="text-zinc-100">Google Drive API</strong> card (by Google).
                    </li>
                    <li>
                      Click the blue <strong className="text-zinc-100">Enable</strong> button near the
                      top-left and wait until it redirects to the overview page.
                    </li>
                  </ol>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5">
                  <h3 className="text-xs font-semibold text-zinc-100">3B. Enable Google Picker API</h3>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                    <li>
                      Click <strong className="text-zinc-100">☰ Navigation menu</strong> →{' '}
                      <strong className="text-zinc-100">APIs &amp; Services</strong> →{' '}
                      <strong className="text-zinc-100">Library</strong> again.
                    </li>
                    <li>
                      Search for{' '}
                      <code className="rounded bg-zinc-800 px-1 py-0.5 text-zinc-100">
                        Google Picker API
                      </code>{' '}
                      and press <strong className="text-zinc-100">Enter</strong>.
                    </li>
                    <li>
                      Click the <strong className="text-zinc-100">Google Picker API</strong> card (by Google).
                    </li>
                    <li>
                      Click the blue <strong className="text-zinc-100">Enable</strong> button near the
                      top-left and wait for it to finish enabling.
                    </li>
                  </ol>
                </div>
              </div>
            </section>

            {/* Part 4 */}
            <section className="space-y-3">
              <SectionHeading
                id="tut-part-4"
                badge="Part 4"
                title="Set Up the OAuth Consent Screen"
              />
              <p>
                Click the <strong className="text-zinc-100">☰ Navigation menu</strong> →{' '}
                <strong className="text-zinc-100">APIs &amp; Services</strong> →{' '}
                <strong className="text-zinc-100">OAuth consent screen</strong>. Google&apos;s newer
                UI calls this <strong className="text-zinc-100">Google Auth platform</strong>. Choose
                the interface you see below:
              </p>

              <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-1">
                <button
                  type="button"
                  onClick={() => setConsentUi('new')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    consentUi === 'new'
                      ? 'bg-indigo-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  New UI (Google Auth platform)
                </button>
                <button
                  type="button"
                  onClick={() => setConsentUi('classic')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    consentUi === 'classic'
                      ? 'bg-indigo-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Classic UI (OAuth consent screen)
                </button>
              </div>

              {consentUi === 'new' ? (
                <ol className="list-decimal space-y-1.5 pl-5">
                  <li>
                    Click the blue <strong className="text-zinc-100">Get started</strong> button in
                    the center.
                  </li>
                  <li>
                    <strong className="text-zinc-100">Step 1 — App information:</strong> Set App
                    name to <code className="rounded bg-zinc-800 px-1 py-0.5 text-zinc-100">Tonverter</code>,
                    select your Gmail as <strong className="text-zinc-100">User support email</strong>,
                    and click <strong className="text-zinc-100">Next</strong>.
                  </li>
                  <li>
                    <strong className="text-zinc-100">Step 2 — Audience:</strong> Select{' '}
                    <strong className="text-zinc-100">External</strong> (works with any regular{' '}
                    <code className="rounded bg-zinc-800 px-1">@gmail.com</code> account) and click{' '}
                    <strong className="text-zinc-100">Next</strong>.
                  </li>
                  <li>
                    <strong className="text-zinc-100">Step 3 — Contact information:</strong> Type
                    your Gmail address, press <strong className="text-zinc-100">Enter</strong>, and
                    click <strong className="text-zinc-100">Next</strong>.
                  </li>
                  <li>
                    <strong className="text-zinc-100">Step 4 — Finish:</strong> Check{' '}
                    <em>I agree to the Google API Services: User Data Policy</em>, click{' '}
                    <strong className="text-zinc-100">Continue</strong>, then click{' '}
                    <strong className="text-zinc-100">Create</strong>.
                  </li>
                  <li>
                    Click <strong className="text-zinc-100">Audience</strong> in the left sidebar →
                    under <strong className="text-zinc-100">Test users</strong>, click{' '}
                    <strong className="text-zinc-100">+ Add users</strong>.
                  </li>
                  <li>
                    In the right-hand slide-out panel, enter your Gmail address (and any testers, up
                    to 100), press <strong className="text-zinc-100">Enter</strong>, and click{' '}
                    <strong className="text-zinc-100">Save</strong> at the bottom.
                  </li>
                  <li>
                    Click <strong className="text-zinc-100">Data Access</strong> in the left sidebar
                    → click <strong className="text-zinc-100">Add or remove scopes</strong>.
                  </li>
                  <li>
                    Scroll down in the right-hand panel to{' '}
                    <strong className="text-zinc-100">Manually add scopes</strong> and paste:
                    <CopySnippet value={DRIVE_SCOPE} />
                  </li>
                  <li>
                    Click <strong className="text-zinc-100">Add to table</strong> → click{' '}
                    <strong className="text-zinc-100">Update</strong> (bottom-left of panel) → click{' '}
                    <strong className="text-zinc-100">Save</strong> (bottom of Data Access page).
                  </li>
                </ol>
              ) : (
                <ol className="list-decimal space-y-1.5 pl-5">
                  <li>
                    Select the <strong className="text-zinc-100">External</strong> radio button and
                    click the blue <strong className="text-zinc-100">Create</strong> button.
                  </li>
                  <li>
                    <strong className="text-zinc-100">Page 1 (OAuth consent screen):</strong> Set
                    App name to{' '}
                    <code className="rounded bg-zinc-800 px-1 py-0.5 text-zinc-100">Tonverter</code>,
                    select your Gmail for <strong className="text-zinc-100">User support email</strong>,
                    enter your Gmail under{' '}
                    <strong className="text-zinc-100">Developer contact information</strong>, and
                    click <strong className="text-zinc-100">Save and continue</strong>.
                  </li>
                  <li>
                    <strong className="text-zinc-100">Page 2 (Scopes):</strong> Click{' '}
                    <strong className="text-zinc-100">Add or remove scopes</strong> → scroll to{' '}
                    <strong className="text-zinc-100">Manually add scopes</strong> and paste:
                    <CopySnippet value={DRIVE_SCOPE} />
                    Click <strong className="text-zinc-100">Add to table</strong> →{' '}
                    <strong className="text-zinc-100">Update</strong> →{' '}
                    <strong className="text-zinc-100">Save and continue</strong>.
                  </li>
                  <li>
                    <strong className="text-zinc-100">Page 3 (Test users):</strong> Click{' '}
                    <strong className="text-zinc-100">+ Add users</strong>, enter your Gmail address,
                    click <strong className="text-zinc-100">Add</strong>, then{' '}
                    <strong className="text-zinc-100">Save and continue</strong>.
                  </li>
                  <li>
                    <strong className="text-zinc-100">Page 4 (Summary):</strong> Click{' '}
                    <strong className="text-zinc-100">Back to dashboard</strong>.
                  </li>
                </ol>
              )}

              <Callout variant="tip">
                <strong className="text-indigo-100">Why <code>drive.file</code>?</strong> It is
                Google&apos;s safest, most minimal Drive scope. Tonverter can <strong>only</strong>{' '}
                access files you explicitly select with Google Picker and the converted files it
                uploads — it cannot read the rest of your Drive.
              </Callout>
            </section>

            {/* Part 5 */}
            <section className="space-y-2.5">
              <SectionHeading
                id="tut-part-5"
                badge="Part 5"
                title="Create Your OAuth 2.0 Client ID"
              />
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  In the left-hand sidebar, go to:
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    <li>
                      <strong className="text-zinc-100">New UI:</strong> Google Auth platform →{' '}
                      <strong className="text-zinc-100">Clients</strong> →{' '}
                      <strong className="text-zinc-100">+ Create client</strong>
                    </li>
                    <li>
                      <strong className="text-zinc-100">Classic UI:</strong> APIs &amp; Services →{' '}
                      <strong className="text-zinc-100">Credentials</strong> →{' '}
                      <strong className="text-zinc-100">+ Create credentials</strong> →{' '}
                      <strong className="text-zinc-100">OAuth client ID</strong>
                    </li>
                  </ul>
                </li>
                <li>
                  <strong className="text-zinc-100">Application type:</strong> Select{' '}
                  <strong className="text-zinc-100">Web application</strong>.
                </li>
                <li>
                  <strong className="text-zinc-100">Name:</strong> Type{' '}
                  <code className="rounded bg-zinc-800 px-1 py-0.5 text-zinc-100">
                    Tonverter Web
                  </code>
                  .
                </li>
                <li>
                  Scroll down to{' '}
                  <strong className="text-zinc-100">Authorized JavaScript origins</strong> → click{' '}
                  <strong className="text-zinc-100">+ Add URI</strong> and paste your exact origin
                  from Part 1 (no trailing <code className="rounded bg-zinc-800 px-1">/</code>). If
                  you use both local and deployed sites, click{' '}
                  <strong className="text-zinc-100">+ Add URI</strong> again to add both.
                </li>
                <li>
                  <strong className="text-zinc-100">
                    Leave &ldquo;Authorized redirect URIs&rdquo; completely empty.
                  </strong>{' '}
                  Tonverter uses Google Identity Services popup tokens, so no redirect URI is needed.
                </li>
                <li>
                  Scroll to the bottom-left and click the blue{' '}
                  <strong className="text-zinc-100">Create</strong> button.
                </li>
                <li>
                  In the <strong className="text-zinc-100">OAuth client created</strong> popup, copy
                  the <strong className="text-zinc-100">Client ID</strong> (ends in{' '}
                  <code className="rounded bg-zinc-800 px-1">.apps.googleusercontent.com</code>) into
                  your Notepad, then click <strong className="text-zinc-100">OK</strong>.
                </li>
              </ol>
            </section>

            {/* Part 6 */}
            <section className="space-y-3">
              <SectionHeading
                id="tut-part-6"
                badge="Part 6"
                title="Create Your Google Picker API Key"
              />
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>
                  Click <strong className="text-zinc-100">☰ Navigation menu</strong> →{' '}
                  <strong className="text-zinc-100">APIs &amp; Services</strong> →{' '}
                  <strong className="text-zinc-100">Credentials</strong>.
                </li>
                <li>
                  Near the top, click{' '}
                  <strong className="text-zinc-100">+ Create credentials</strong> →{' '}
                  <strong className="text-zinc-100">API key</strong>.
                </li>
                <li>
                  Copy the generated key (starts with{' '}
                  <code className="rounded bg-zinc-800 px-1">AIza...</code>) into your Notepad as{' '}
                  <strong className="text-zinc-100">API Key</strong>, then click{' '}
                  <strong className="text-zinc-100">Close</strong>.
                </li>
              </ol>

              <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5">
                <h3 className="text-xs font-semibold text-zinc-100">
                  Strongly Recommended: Restrict Your API Key
                </h3>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                  <li>
                    On the <strong className="text-zinc-100">Credentials</strong> page, click the
                    name of your new key under <strong className="text-zinc-100">API Keys</strong>{' '}
                    (e.g., <em>API key 1</em>).
                  </li>
                  <li>
                    Under <strong className="text-zinc-100">Application restrictions</strong>, select{' '}
                    <strong className="text-zinc-100">Websites</strong>.
                  </li>
                  <li>
                    Under <strong className="text-zinc-100">Website restrictions</strong>, click{' '}
                    <strong className="text-zinc-100">Add</strong> and paste your URL with{' '}
                    <code className="rounded bg-zinc-800 px-1">/*</code> at the end (e.g.,{' '}
                    <code className="rounded bg-zinc-800 px-1">http://localhost:5173/*</code> or{' '}
                    <code className="rounded bg-zinc-800 px-1">https://your-site.example.com/*</code>
                    ), then click <strong className="text-zinc-100">Done</strong>.
                  </li>
                  <li>
                    Under <strong className="text-zinc-100">API restrictions</strong>, select{' '}
                    <strong className="text-zinc-100">Restrict key</strong> → open{' '}
                    <strong className="text-zinc-100">Select APIs</strong> and check both:
                    <ul className="mt-1 list-disc pl-5">
                      <li>
                        <strong className="text-zinc-100">Google Picker API</strong>
                      </li>
                      <li>
                        <strong className="text-zinc-100">Google Drive API</strong>{' '}
                        <span className="text-zinc-400">
                          (needed for pasting public &ldquo;Anyone with the link&rdquo; Drive URLs)
                        </span>
                      </li>
                    </ul>
                  </li>
                  <li>
                    Click <strong className="text-zinc-100">OK</strong>, then click the blue{' '}
                    <strong className="text-zinc-100">Save</strong> button at the bottom.
                  </li>
                </ol>
              </div>

              <Callout variant="tip">
                It can take <strong className="text-indigo-100">1–5 minutes</strong> for API key
                restrictions to take effect across Google&apos;s servers.
              </Callout>
            </section>

            {/* Part 7 */}
            <section className="space-y-3">
              <SectionHeading
                id="tut-part-7"
                badge="Part 7"
                title="Enter Your Keys into Tonverter"
              />
              <div className="space-y-3">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-zinc-100">
                      Option A: Directly in the Website (Recommended for Beginners)
                    </h3>
                    {onOpenSettings && (
                      <button
                        type="button"
                        onClick={handleOpenSettingsClick}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-indigo-500"
                      >
                        <Settings className="h-3 w-3" />
                        Open Drive Settings
                      </button>
                    )}
                  </div>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-5">
                    <li>
                      In the top-right corner of Tonverter, click either the blue{' '}
                      <strong className="text-zinc-100">Configure Drive Keys</strong> button or the{' '}
                      <strong className="text-zinc-100">gear icon (⚙)</strong>.
                    </li>
                    <li>
                      Fill in the 3 fields from your Notepad:
                      <ul className="mt-1 list-disc space-y-0.5 pl-5">
                        <li>
                          <strong className="text-zinc-100">OAuth 2.0 Client ID</strong> (top box)
                        </li>
                        <li>
                          <strong className="text-zinc-100">Google Picker API Key</strong> (middle
                          box)
                        </li>
                        <li>
                          <strong className="text-zinc-100">
                            Google Cloud Project Number (App ID, optional)
                          </strong>{' '}
                          (bottom box)
                        </li>
                      </ul>
                    </li>
                    <li>
                      Click <strong className="text-zinc-100">Save Credentials</strong> in the
                      bottom-right. Keys are saved safely in your browser&apos;s{' '}
                      <code className="rounded bg-zinc-800 px-1">localStorage</code>.
                    </li>
                  </ol>
                  <p className="mt-2 text-[11px] text-zinc-400">
                    Inside that dialog, <strong className="text-zinc-300">Reset to .env</strong>{' '}
                    clears browser-saved keys and falls back to <code>.env.local</code>, while{' '}
                    <strong className="text-zinc-300">Cancel</strong> closes without saving.
                  </p>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5">
                  <h3 className="text-xs font-semibold text-zinc-100">
                    Option B: Using <code>.env.local</code> (For Developers)
                  </h3>
                  <p className="mt-1.5">
                    Copy <code className="rounded bg-zinc-800 px-1">.env.example</code> to a new
                    file named <code className="rounded bg-zinc-800 px-1">.env.local</code> in the
                    project root, fill in the values, and restart the dev server (
                    <code className="rounded bg-zinc-800 px-1">npm run dev</code>):
                  </p>
                  <CopySnippet value={ENV_SNIPPET} multiline />
                </div>
              </div>
            </section>

            {/* Part 8 */}
            <section className="space-y-2.5">
              <SectionHeading
                id="tut-part-8"
                badge="Part 8"
                title="Connect Your Google Drive Account"
              />
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>
                  In the top-right corner of Tonverter, click the blue{' '}
                  <strong className="text-zinc-100">Connect Google Drive</strong> button (next to
                  the ⚙ gear icon).
                </li>
                <li>
                  In the Google sign-in popup, pick your Google account (it must be listed under{' '}
                  <strong className="text-zinc-100">Test users</strong> from Part 4).
                </li>
                <li>
                  If you see <strong className="text-zinc-100">&ldquo;Google hasn&apos;t verified this app&rdquo;</strong>,
                  this is completely normal for your personal project in Testing mode. Click{' '}
                  <strong className="text-zinc-100">Continue</strong>, then click{' '}
                  <strong className="text-zinc-100">Allow / Continue</strong> on the permissions
                  screen.
                </li>
                <li>
                  You&apos;ll now see a green{' '}
                  <strong className="text-emerald-300">Google Drive Connected</strong> badge and a{' '}
                  <strong className="text-zinc-100">Disconnect</strong> button in the header.
                </li>
              </ol>
            </section>

            {/* Part 9 */}
            <section className="space-y-3">
              <SectionHeading
                id="tut-part-9"
                badge="Part 9"
                title="Convert Videos from Google Drive"
              />
              <p>
                Once connected, look at the <strong className="text-zinc-100">Google Drive Videos</strong>{' '}
                card (on the left on desktop, on top on mobile).
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5">
                  <h3 className="text-xs font-semibold text-zinc-100">
                    Method 1: Pick Videos (Recommended)
                  </h3>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-4">
                    <li>
                      Click <strong className="text-zinc-100">Pick Videos from Google Drive</strong>.
                    </li>
                    <li>
                      Click a video (hold <strong className="text-zinc-100">Ctrl</strong> /{' '}
                      <strong className="text-zinc-100">Cmd</strong> for multiple).
                    </li>
                    <li>
                      Click <strong className="text-zinc-100">Select</strong> in the bottom-left of
                      the popup.
                    </li>
                    <li>
                      Videos enter the <strong className="text-zinc-100">Conversion Queue</strong>{' '}
                      and download, convert, and upload automatically.
                    </li>
                  </ol>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5">
                  <h3 className="text-xs font-semibold text-zinc-100">
                    Method 2: Paste a Public Drive URL
                  </h3>
                  <p className="mt-1.5 text-[11px] text-zinc-400">
                    Works even without OAuth sign-in — only needs your Google Picker API Key.
                  </p>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-4">
                    <li>
                      Click the URL box labeled{' '}
                      <code className="rounded bg-zinc-800 px-1">
                        https://drive.google.com/file/d/...
                      </code>
                      .
                    </li>
                    <li>
                      Paste a Drive link shared as{' '}
                      <strong className="text-zinc-100">Anyone with the link (Viewer)</strong>.
                    </li>
                    <li>
                      Click <strong className="text-zinc-100">Add Link</strong> to start converting.
                    </li>
                  </ol>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5">
                <h3 className="text-xs font-semibold text-zinc-100">Choosing Your Output Format</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>
                    <strong className="text-zinc-100">Target Format:</strong> Choose{' '}
                    <strong className="text-zinc-100">MP4</strong>,{' '}
                    <strong className="text-zinc-100">MOV</strong>,{' '}
                    <strong className="text-zinc-100">MKV</strong>, or{' '}
                    <strong className="text-zinc-100">MP3</strong>.
                  </li>
                  <li>
                    <strong className="text-zinc-100">Speed &amp; Quality Preset:</strong> Choose{' '}
                    <em>Auto / Remux</em>, <em>High Quality</em>, <em>Balanced</em>, or{' '}
                    <em>Compact 720p</em>.
                  </li>
                  <li>
                    <strong className="text-zinc-100">Save converted file to same Google Drive folder:</strong>{' '}
                    Leave checked to upload converted videos back to Google Drive automatically.
                  </li>
                  <li>
                    <strong className="text-zinc-100">Also download to computer:</strong> Check to
                    also save a local copy to your Downloads folder.
                  </li>
                  <li>
                    <strong className="text-zinc-100">Advanced Settings:</strong> Expand for Video
                    Codec, Max Resolution, Frame Rate (FPS), and Audio Bitrate.
                  </li>
                </ul>
              </div>
            </section>

            {/* Troubleshooting */}
            <section className="space-y-3">
              <SectionHeading id="tut-troubleshooting" title="Troubleshooting Common Errors" />
              <div className="overflow-x-auto rounded-xl border border-zinc-800">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-950 text-zinc-400">
                      <th className="w-2/5 px-3 py-2 font-medium">Error / Problem</th>
                      <th className="px-3 py-2 font-medium">What Caused It &amp; How to Fix It</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80">
                    <tr>
                      <td className="px-3 py-2.5 align-top font-medium text-zinc-100">
                        <code>Error 400: redirect_uri_mismatch</code> or{' '}
                        <code>origin_mismatch</code>
                      </td>
                      <td className="px-3 py-2.5">
                        Your website address in{' '}
                        <strong className="text-zinc-100">Authorized JavaScript origins</strong>{' '}
                        (Part 5) does not exactly match the browser address bar. Check{' '}
                        <code>http</code> vs <code>https</code>, port number (<code>:5173</code>),
                        and remove any trailing <code>/</code>.
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 align-top font-medium text-zinc-100">
                        <code>Error 403: access_denied</code> (&ldquo;has not completed the Google
                        verification process&rdquo;)
                      </td>
                      <td className="px-3 py-2.5">
                        Your Google account is not added under{' '}
                        <strong className="text-zinc-100">Test users</strong> (Part 4). Go to{' '}
                        <strong>Google Auth platform → Audience → Test users → + Add users</strong>,
                        add your Gmail, and click <strong>Save</strong>.
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 align-top font-medium text-zinc-100">
                        Google Picker shows a blank error or <code>API key not valid</code>
                      </td>
                      <td className="px-3 py-2.5">
                        Either <strong className="text-zinc-100">Google Picker API</strong> isn&apos;t
                        enabled (Part 3B), or the{' '}
                        <strong className="text-zinc-100">Website restrictions</strong> on your API
                        key don&apos;t include <code>http://localhost:5173/*</code> (Part 6). Wait
                        2–5 minutes after saving key changes.
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 align-top font-medium text-zinc-100">
                        &ldquo;Cannot access this Drive link&rdquo; when pasting a URL
                      </td>
                      <td className="px-3 py-2.5">
                        The file isn&apos;t shared publicly. In Google Drive, right-click the file →{' '}
                        <strong>Share</strong> → under <strong>General access</strong>, choose{' '}
                        <strong>Anyone with the link</strong> (Viewer). Or use{' '}
                        <strong>Pick Videos from Google Drive</strong> instead.
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 align-top font-medium text-zinc-100">
                        Button still says <code>Configure Drive Keys</code>
                      </td>
                      <td className="px-3 py-2.5">
                        Both <strong className="text-zinc-100">OAuth 2.0 Client ID</strong> and{' '}
                        <strong className="text-zinc-100">Google Picker API Key</strong> are
                        required. Click the <strong>⚙ gear icon</strong> in the top-right corner,
                        verify both fields are non-empty, and click{' '}
                        <strong>Save Credentials</strong>.
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 align-top font-medium text-zinc-100">
                        Access token expired
                      </td>
                      <td className="px-3 py-2.5">
                        Google OAuth access tokens expire after about 1 hour. Click{' '}
                        <strong>Connect Google Drive</strong> in the top-right corner to refresh
                        your session, then click the retry button on any failed job in the{' '}
                        <strong>Conversion Queue</strong>.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 px-5 py-3 sm:px-6">
          <span className="text-[11px] text-zinc-500">
            Press <kbd className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-zinc-300">Esc</kbd> or click outside to close
          </span>
          <button
            type="button"
            onClick={closeTutorial}
            className="rounded-lg bg-zinc-800 px-3.5 py-1.5 text-xs font-medium text-zinc-100 transition hover:bg-zinc-700"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
