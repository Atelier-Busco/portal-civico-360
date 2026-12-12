import { Component, inject, input, signal } from '@angular/core';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpenCheck,
  Check,
  Eye,
  FileText,
  Image as ImageIcon,
  Lock,
  LucideAngularModule,
  MapPin,
  MessageSquareWarning,
  Send,
  X,
} from 'lucide-angular';
import { CivicStore } from '../core/civic.store';
import { CaseDocument, DossierCase } from '../core/models';
import { DEMO_RESIDENT, MUNICIPALITIES, SERVICE_META } from '../core/synthetic-data';
import { StatusBadge } from '../shared/status-badge';

@Component({
  selector: 'app-case-detail',
  imports: [LucideAngularModule, StatusBadge],
  template: `
    <div class="mb-4">
      <button
        id="btn-back"
        type="button"
        (click)="store.select(null)"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-gov-blue hover:underline"
      >
        <lucide-icon [img]="icons.ArrowLeft" [size]="15" />
        Back to Dossier Queue
      </button>
    </div>

    <!-- Official Electronic Dossier Header Sheet -->
    <header class="mb-5 rounded-md border border-gov-border bg-white">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-gov-border bg-gov-surface px-5 py-2.5 text-xs">
        <div class="flex flex-wrap items-center gap-3">
          <span class="font-mono font-bold text-gov-navy">DOSSIER {{ c().id }}</span>
          <span class="h-3.5 w-px bg-gov-border" aria-hidden="true"></span>
          <span class="font-medium text-gov-muted">{{ municipalityName() }}</span>
          <span class="h-3.5 w-px bg-gov-border" aria-hidden="true"></span>
          <span class="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-800">
            <lucide-icon [img]="icons.Lock" [size]="12" />
            PII redacted in audit log ({{ c().piiRedactedCount }})
          </span>
        </div>
        <app-status-badge [status]="c().status" />
      </div>

      <div class="grid gap-4 px-5 py-4 sm:grid-cols-4">
        <div class="sm:col-span-2">
          <p class="text-[11px] font-semibold uppercase tracking-wide text-gov-muted">Resident (100% Synthetic)</p>
          <h1 class="mt-0.5 text-lg font-bold text-gov-navy">{{ c().citizen }}</h1>
          <p class="font-mono text-xs text-gov-muted">{{ c().rut }} · {{ c().address }}</p>
        </div>
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-wide text-gov-muted">Unit &amp; Procedure</p>
          <p class="mt-0.5 text-xs font-semibold text-gov-ink">{{ serviceMeta[c().domain].shortLabel }}</p>
          <p class="text-xs text-gov-muted">{{ c().procedure }}</p>
        </div>
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-wide text-gov-muted">Intake &amp; Priority</p>
          <p class="mt-0.5 font-mono text-xs font-semibold text-gov-ink">{{ c().receivedAt }}</p>
          <p class="text-xs text-gov-muted">{{ c().priority }} priority</p>
        </div>
      </div>
    </header>

    @if (c().status === 'Approved') {
      <div class="mb-5 flex items-center gap-2 rounded border border-emerald-300 border-l-4 border-l-emerald-700 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950" role="status">
        <lucide-icon [img]="icons.Check" [size]="16" class="text-emerald-700" />
        Resolution recorded: Dossier approved by municipal staff (HITL). {{ c().fromChat ? 'Official notification delivered to the Resident Desk.' : '' }}
      </div>
    }
    @if (c().status === 'Info Requested' && c().officialNote) {
      <div class="mb-5 rounded border border-slate-300 border-l-4 border-l-gov-navy bg-white px-4 py-3 text-xs text-gov-ink" role="status">
        <b class="text-gov-navy">Additional information requested from resident:</b> {{ c().officialNote }}
      </div>
    }
    @if (c().status === 'Escalated') {
      <div class="mb-5 flex items-center gap-2 rounded border border-red-300 border-l-4 border-l-gov-red bg-gov-red-soft px-4 py-3 text-xs text-red-950" role="status">
        <lucide-icon [img]="icons.AlertTriangle" [size]="16" class="text-gov-red" />
        <span><b>Escalated to SECPLA / DIDECO Lead:</b> {{ c().officialNote }}</span>
      </div>
    }

    <div class="grid gap-5 lg:grid-cols-12">
      <div class="space-y-5 lg:col-span-8">
        <!-- Pre-ingested dossier fields -->
        <section class="rounded-md border border-gov-border bg-white" aria-labelledby="h-fields">
          <div class="border-b border-gov-border bg-gov-surface px-4 py-2.5">
            <h2 id="h-fields" class="text-xs font-bold uppercase tracking-wide text-gov-navy">
              Pre-Assembled Dossier Fields
            </h2>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="border-b border-gov-border text-[11px] uppercase text-gov-muted">
                <tr>
                  <th class="px-4 py-2 font-semibold">Field</th>
                  <th class="px-4 py-2 font-semibold">Extracted Value</th>
                  <th class="px-4 py-2 font-semibold">Document Source</th>
                  <th class="px-4 py-2 text-right font-semibold">Confidence</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gov-border">
                @for (f of c().fields; track f.label) {
                  <tr>
                    <td class="px-4 py-2.5 text-gov-muted">{{ f.label }}</td>
                    <td class="px-4 py-2.5 font-semibold text-gov-ink">{{ f.value }}</td>
                    <td class="px-4 py-2.5 font-mono text-[11px] text-gov-muted">{{ f.source }}</td>
                    <td
                      class="tabular-nums px-4 py-2.5 text-right font-mono font-semibold"
                      [class]="f.confidence >= 90 ? 'text-emerald-800' : 'text-amber-800'"
                    >
                      {{ f.confidence }}%
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        @if (c().geoTag; as geo) {
          <section class="rounded-md border border-gov-border bg-white p-4">
            <h2 class="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-gov-navy">
              <lucide-icon [img]="icons.MapPin" [size]="14" class="text-gov-blue" />
              COGRID Geolocation (Synthetic Coordinates)
            </h2>
            <p class="text-xs font-semibold text-gov-ink">{{ geo.address }}</p>
            <p class="tabular-nums mt-0.5 font-mono text-xs text-gov-muted">
              Latitude: {{ geo.lat.toFixed(4) }} · Longitude: {{ geo.lng.toFixed(4) }}
            </p>
          </section>
        }

        <!-- Attached documents -->
        <section class="rounded-md border border-gov-border bg-white" aria-labelledby="h-docs">
          <div class="border-b border-gov-border bg-gov-surface px-4 py-2.5">
            <h2 id="h-docs" class="text-xs font-bold uppercase tracking-wide text-gov-navy">
              Attached Evidence (100% Synthetic)
            </h2>
          </div>
          <div class="grid gap-3 p-4 sm:grid-cols-2">
            @for (d of c().documents; track d.name) {
              <button
                type="button"
                (click)="previewDoc.set(d)"
                class="flex items-center gap-3 rounded border border-gov-border bg-gov-surface/50 p-3 text-left transition hover:border-gov-blue hover:bg-gov-blue-soft/50"
              >
                <span class="grid h-10 w-10 shrink-0 place-items-center rounded border border-gov-border bg-white text-gov-navy">
                  <lucide-icon
                    [img]="d.type === 'pdf' ? icons.FileText : d.type === 'geo' ? icons.MapPin : icons.Image"
                    [size]="18"
                  />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate font-mono text-xs font-medium text-gov-ink">{{ d.name }}</span>
                  <span class="block text-[11px] text-gov-muted">{{ d.detail }}</span>
                </span>
                <lucide-icon [img]="icons.Eye" [size]="15" class="shrink-0 text-slate-400" />
              </button>
            }
          </div>
        </section>
      </div>

      <!-- Right Governance & Human Decision Column -->
      <aside class="space-y-5 lg:col-span-4">
        <section class="rounded-md border border-gov-border bg-white p-4" aria-labelledby="h-rag">
          <h2 id="h-rag" class="text-xs font-bold uppercase tracking-wide text-gov-navy">
            Normative Grounding &amp; Evaluation
          </h2>
          <div class="mt-3 flex items-baseline justify-between">
            <span class="text-xs text-gov-muted">RAG Faithfulness</span>
            <span class="tabular-nums font-mono text-2xl font-bold text-gov-navy">{{ c().ragConfidence }}%</span>
          </div>
          <div
            class="mt-2 h-1.5 overflow-hidden rounded bg-slate-200"
            role="progressbar"
            [attr.aria-valuenow]="c().ragConfidence"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label="RAG Faithfulness"
          >
            <div class="h-full bg-gov-blue" [style.width.%]="c().ragConfidence"></div>
          </div>

          @if (c().decree) {
            <div class="mt-4 border-l-2 border-gov-blue bg-gov-blue-soft/70 p-2.5 text-xs text-gov-navy">
              <p class="flex items-center gap-1.5 font-semibold">
                <lucide-icon [img]="icons.BookOpenCheck" [size]="13" />
                Cited Municipal Ordinance
              </p>
              <p class="mt-1 text-[11px] leading-relaxed text-gov-ink">{{ c().decree }}</p>
            </div>
          }

          @if (c().vulnerability > 0) {
            <div class="mt-4 border-t border-gov-border pt-3">
              <div class="mb-1 flex justify-between text-xs">
                <span class="text-gov-muted">Vulnerability Index (RSH)</span>
                <b class="tabular-nums font-mono text-gov-ink">{{ c().vulnerability }}%</b>
              </div>
              <div class="h-1.5 overflow-hidden rounded bg-slate-200">
                <div class="h-full bg-gov-navy" [style.width.%]="c().vulnerability"></div>
              </div>
            </div>
          }
        </section>

        <section class="rounded-md border border-gov-border bg-white p-4" aria-labelledby="h-actions">
          <h2 id="h-actions" class="text-xs font-bold uppercase tracking-wide text-gov-navy">
            Staff Resolution (Human-in-the-Loop)
          </h2>
          <p class="mt-1 text-[11px] text-gov-muted">
            Automated assistance only pre-assembles dossiers. Every final municipal decision requires human staff sign-off.
          </p>

          @if (asking()) {
            <div class="mt-3">
              <label for="note" class="mb-1 block text-xs font-semibold text-gov-navy">
                Message to resident
              </label>
              <textarea
                id="note"
                rows="4"
                #note
                class="w-full rounded border border-gov-border p-2 text-xs text-gov-ink focus:border-gov-blue focus:outline-none"
                placeholder="e.g., Please attach an updated synthetic proof of residence."
              ></textarea>
              <div class="mt-2 flex gap-2">
                <button
                  id="btn-send-info"
                  type="button"
                  (click)="send(note.value)"
                  class="inline-flex flex-1 items-center justify-center gap-1.5 rounded bg-gov-navy px-3 py-2 text-xs font-semibold text-white transition hover:bg-gov-blue"
                >
                  <lucide-icon [img]="icons.Send" [size]="14" />
                  Send Request
                </button>
                <button
                  type="button"
                  (click)="asking.set(false)"
                  class="rounded border border-gov-border bg-white px-3 py-2 text-xs font-medium text-gov-muted hover:bg-gov-surface"
                >
                  Cancel
                </button>
              </div>
            </div>
          } @else {
            <div class="mt-3 space-y-2">
              <button
                id="btn-approve"
                type="button"
                [disabled]="c().status === 'Approved'"
                (click)="store.approve(c().id)"
                class="flex w-full items-center justify-center gap-2 rounded bg-gov-navy px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-gov-blue disabled:cursor-not-allowed disabled:opacity-45"
              >
                <lucide-icon [img]="icons.Check" [size]="16" />
                Approve Resolution
              </button>
              <button
                id="btn-reject"
                type="button"
                [disabled]="c().status === 'Approved'"
                (click)="asking.set(true)"
                class="flex w-full items-center justify-center gap-2 rounded border border-gov-border bg-white px-4 py-2 text-xs font-semibold text-gov-navy transition hover:border-gov-navy hover:bg-gov-surface disabled:cursor-not-allowed disabled:opacity-45"
              >
                <lucide-icon [img]="icons.MessageSquareWarning" [size]="15" />
                Request Additional Info
              </button>
              <button
                id="btn-escalate"
                type="button"
                [disabled]="c().status === 'Approved' || c().status === 'Escalated'"
                (click)="store.escalate(c().id)"
                class="flex w-full items-center justify-center gap-2 rounded border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-gov-red transition hover:bg-gov-red-soft disabled:cursor-not-allowed disabled:opacity-45"
              >
                <lucide-icon [img]="icons.AlertTriangle" [size]="15" />
                Escalate to SECPLA Lead
              </button>
            </div>
          }
        </section>
      </aside>
    </div>

    @if (previewDoc(); as doc) {
      <div
        class="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="'Preview of ' + doc.name"
        (click)="previewDoc.set(null)"
      >
        <div class="w-full max-w-md animate-pop rounded-md border border-gov-border bg-white p-5 shadow-xl" (click)="$event.stopPropagation()">
          <div class="mb-3 flex items-center justify-between border-b border-gov-border pb-2">
            <h3 class="truncate font-mono text-xs font-semibold text-gov-navy">{{ doc.name }}</h3>
            <button type="button" (click)="previewDoc.set(null)" aria-label="Close" class="rounded p-1 hover:bg-gov-surface">
              <lucide-icon [img]="icons.X" [size]="16" />
            </button>
          </div>
          <div class="space-y-2 rounded border border-gov-border bg-gov-surface p-4 text-xs text-gov-ink">
            @if (doc.previewUrl) {
              <img [src]="doc.previewUrl" [alt]="doc.name" class="max-h-60 w-full rounded object-contain" />
            } @else if (doc.type === 'image') {
              <p class="font-bold text-gov-navy">{{ utilityName() }}</p>
              <p class="font-mono text-[11px] text-gov-muted">Bill N° {{ demoResident.invoiceNumber }} · OVERDUE</p>
              <p>Client #: <b class="font-mono">{{ demoResident.clientNumber }}</b></p>
              <p>Holder: {{ c().citizen }} (<span class="font-mono">{{ c().rut }}</span>)</p>
              <p>Address: {{ c().address }}</p>
              <p class="tabular-nums pt-1 font-mono text-base font-bold text-gov-red">Amount Due: {{ demoResident.debtAmount }}</p>
            } @else if (doc.type === 'geo') {
              <p class="font-bold text-gov-navy">COGRID GEOLOCATED RECORD (SYNTHETIC)</p>
              <p>Address: {{ c().geoTag?.address ?? c().address }}</p>
              <p class="tabular-nums font-mono">
                Coordinates: {{ c().geoTag?.lat?.toFixed(4) }}, {{ c().geoTag?.lng?.toFixed(4) }}
              </p>
            } @else {
              <p class="font-bold text-gov-navy">SOCIAL REGISTRY OF HOUSEHOLDS (SYNTHETIC RSH)</p>
              <p>Holder: {{ c().citizen }}</p>
              <p>RUT: <span class="font-mono">{{ c().rut }}</span></p>
              <p>Address: {{ c().address }}</p>
              <p>Socioeconomic Bracket: <b>40%</b></p>
              <p>Valid Through: 2027-03-31</p>
            }
            <p class="border-t border-gov-border pt-2 text-[10px] text-gov-muted">
              Simulated document preview using 100% synthetic data (zero real PII or clinical records).
            </p>
          </div>
        </div>
      </div>
    }
  `,
})
export class CaseDetail {
  readonly c = input.required<DossierCase>({ alias: 'case' });
  protected readonly store = inject(CivicStore);
  protected readonly asking = signal(false);
  protected readonly previewDoc = signal<CaseDocument | null>(null);
  protected readonly serviceMeta = SERVICE_META;
  protected readonly demoResident = DEMO_RESIDENT;
  protected readonly icons = {
    ArrowLeft,
    FileText,
    Image: ImageIcon,
    Check,
    MessageSquareWarning,
    Eye,
    X,
    BookOpenCheck,
    Send,
    MapPin,
    Lock,
    AlertTriangle,
  };

  protected municipalityName(): string {
    return MUNICIPALITIES[this.c().municipalityId].name;
  }

  protected utilityName(): string {
    return MUNICIPALITIES[this.c().municipalityId].utilityName;
  }

  protected send(note: string): void {
    this.store.requestInfo(this.c().id, note);
    this.asking.set(false);
  }
}
