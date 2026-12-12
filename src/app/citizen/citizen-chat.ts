import {
  AfterViewChecked,
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import {
  Camera,
  CheckCheck,
  ChevronRight,
  FastForward,
  FileText,
  Image as ImageIcon,
  Landmark,
  LucideAngularModule,
  MapPin,
  Mic,
  Paperclip,
  Phone,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Square,
  Upload,
} from 'lucide-angular';
import { CivicStore } from '../core/civic.store';
import { ServiceDomain } from '../core/models';
import { DEMO_RESIDENT, SERVICE_META } from '../core/synthetic-data';

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

@Component({
  selector: 'app-citizen-chat',
  imports: [LucideAngularModule],
  template: `
    <div class="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 lg:grid-cols-12">
      <!-- Left Institutional Directory Column -->
      <aside class="space-y-4 lg:col-span-4" aria-label="Municipal directory and enabled services">
        <section class="rounded-md border border-gov-border bg-white p-4">
          <div class="flex items-start justify-between gap-2 border-b border-gov-border pb-3">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-wide text-gov-blue">
                Municipal One-Stop Desk
              </p>
              <h1 class="mt-0.5 text-base font-bold text-gov-navy">
                {{ store.municipality().name }}
              </h1>
            </div>
            <span class="rounded border border-gov-border bg-gov-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-gov-navy">
              {{ store.municipality().casePrefix }}
            </span>
          </div>

          <dl class="mt-3 space-y-2 text-xs text-gov-muted">
            <div class="flex items-start gap-2">
              <lucide-icon [img]="icons.MapPin" [size]="14" class="mt-0.5 shrink-0 text-gov-navy" />
              <div>
                <dt class="sr-only">In-person office address</dt>
                <dd>{{ store.municipality().addressFallback }}</dd>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <lucide-icon [img]="icons.Phone" [size]="14" class="shrink-0 text-gov-navy" />
              <div>
                <dt class="sr-only">Direct municipal hotline</dt>
                <dd class="font-mono text-[11px] text-gov-ink">{{ store.municipality().phoneFallback }}</dd>
              </div>
            </div>
          </dl>

          <div class="mt-3 border-t border-gov-border pt-3">
            <p class="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gov-muted">
              Live Service Status
            </p>
            <ul class="space-y-1.5 text-xs">
              @for (domain of serviceDomains; track domain) {
                <li class="flex items-center justify-between">
                  <span class="text-gov-ink">{{ serviceMeta[domain].shortLabel }}</span>
                  <span
                    class="inline-flex items-center gap-1.5 font-medium"
                    [class]="store.isServicePaused(domain) ? 'text-gov-red' : 'text-emerald-800'"
                  >
                    <span
                      class="h-2 w-2 rounded-full"
                      [class]="store.isServicePaused(domain) ? 'bg-gov-red' : 'bg-emerald-600'"
                    ></span>
                    {{ store.isServicePaused(domain) ? 'Suspended' : 'Operational' }}
                  </span>
                </li>
              }
            </ul>
          </div>
        </section>

        <section class="rounded-md border border-gov-border bg-white">
          <div class="border-b border-gov-border px-4 py-3">
            <h2 class="text-xs font-bold uppercase tracking-wide text-gov-navy">
              Enabled Municipal Flows
            </h2>
            <p class="mt-0.5 text-xs text-gov-muted">
              Trigger a synthetic Chilean Spanish (es-CL) resident test or type directly in the channel.
            </p>
          </div>
          <div class="divide-y divide-gov-border">
            <button
              type="button"
              (click)="runQuickPrompt('dideco')"
              class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-gov-blue-soft/60"
            >
              <div>
                <p class="text-xs font-semibold text-gov-navy">DIDECO · Water Subsidy &amp; RSH</p>
                <p class="mt-0.5 text-[11px] text-gov-muted">Utility bill OCR, RSH bracket intake &amp; HITL dossier.</p>
              </div>
              <lucide-icon [img]="icons.ChevronRight" [size]="15" class="shrink-0 text-slate-400" />
            </button>

            <button
              type="button"
              (click)="runQuickPrompt('aps')"
              class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-gov-blue-soft/60"
            >
              <div>
                <p class="text-xs font-semibold text-gov-navy">Non-Clinical APS · Municipal Pharmacy</p>
                <p class="mt-0.5 text-[11px] text-gov-muted">Pharmacy hours &amp; admin rules (zero clinical scope).</p>
              </div>
              <lucide-icon [img]="icons.ChevronRight" [size]="15" class="shrink-0 text-slate-400" />
            </button>

            <button
              type="button"
              (click)="runQuickPrompt('cogrid')"
              class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-gov-blue-soft/60"
            >
              <div>
                <p class="text-xs font-semibold text-gov-navy">COGRID · Geolocated Community Report</p>
                <p class="mt-0.5 text-[11px] text-gov-muted">Streetlights, fallen branches &amp; preventive hazards.</p>
              </div>
              <lucide-icon [img]="icons.ChevronRight" [size]="15" class="shrink-0 text-slate-400" />
            </button>
          </div>
        </section>

        <section class="rounded-md border border-gov-border bg-white p-4">
          <h2 class="text-[11px] font-bold uppercase tracking-wide text-gov-muted">
            Safety Guardrails &amp; Demo Controls
          </h2>
          <div class="mt-2.5 space-y-2">
            <button
              type="button"
              (click)="runQuickPrompt('clinical-refusal')"
              class="flex w-full items-center justify-between rounded border border-gov-border bg-gov-surface px-3 py-2 text-left text-xs font-medium text-gov-ink transition hover:border-gov-navy hover:bg-white"
            >
              <span>Test Clinical Refusal (Law N° 20.584)</span>
              <lucide-icon [img]="icons.ChevronRight" [size]="14" class="text-slate-400" />
            </button>
            <button
              type="button"
              (click)="runQuickPrompt('out-of-scope')"
              class="flex w-full items-center justify-between rounded border border-gov-border bg-gov-surface px-3 py-2 text-left text-xs font-medium text-gov-ink transition hover:border-gov-navy hover:bg-white"
            >
              <span>Test Out-of-Scope Refusal</span>
              <lucide-icon [img]="icons.ChevronRight" [size]="14" class="text-slate-400" />
            </button>
            <div class="grid grid-cols-2 gap-2 pt-1">
              <button
                id="chat-play-guided"
                type="button"
                (click)="store.playGuidedDemo()"
                class="inline-flex items-center justify-center gap-1.5 rounded border border-gov-blue bg-gov-blue-soft px-2.5 py-1.5 text-xs font-semibold text-gov-blue transition hover:bg-gov-blue hover:text-white"
              >
                <lucide-icon [img]="icons.Play" [size]="13" />
                Guided Case
              </button>
              <button
                id="chat-reset"
                type="button"
                (click)="store.reset()"
                class="inline-flex items-center justify-center gap-1.5 rounded border border-gov-border bg-white px-2.5 py-1.5 text-xs font-medium text-gov-muted transition hover:bg-gov-surface hover:text-gov-ink"
              >
                <lucide-icon [img]="icons.RotateCcw" [size]="13" />
                Reset
              </button>
            </div>
          </div>
          <p class="mt-3 border-t border-gov-border pt-2.5 text-[11px] leading-relaxed text-gov-muted">
            100% synthetic data environment. Resident messages run in authentic Chilean Spanish (es-CL) with automatic PII redaction in audit logs.
          </p>
        </section>
      </aside>

      <!-- Right Municipal Messaging Desk Column -->
      <section
        class="flex h-[calc(100vh-11.5rem)] min-h-[540px] flex-col overflow-hidden rounded-md border border-gov-border bg-white lg:col-span-8"
        aria-label="Official WhatsApp and Web Resident Simulator"
      >
        <header class="flex items-center justify-between gap-3 border-b border-gov-border bg-wa-head px-4 py-3 text-white">
          <div class="flex min-w-0 items-center gap-3">
            <div class="grid h-9 w-9 shrink-0 place-items-center rounded border border-white/25 bg-white/10 font-mono text-xs font-bold">
              {{ store.municipality().casePrefix }}
            </div>
            <div class="min-w-0">
              <h2 class="truncate text-sm font-semibold">
                Resident Service Desk · {{ store.municipality().shortName }} (es-CL)
              </h2>
              <p class="flex items-center gap-1.5 text-xs text-slate-200">
                @if (store.killSwitch().globalPaused) {
                  <lucide-icon [img]="icons.ShieldAlert" [size]="12" class="text-red-300" />
                  Automated channel suspended (Municipal Kill-Switch)
                } @else if (store.typing()) {
                  retrieving grounded municipal ordinances…
                } @else {
                  <lucide-icon [img]="icons.ShieldCheck" [size]="12" class="text-emerald-300" />
                  Verified WhatsApp / Web Channel · Human-in-the-Loop Supervised
                }
              </p>
            </div>
          </div>
          <button
            id="chat-skip"
            type="button"
            (click)="store.skip()"
            class="inline-flex items-center gap-1 rounded border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
            title="Complete full DIDECO flow immediately"
          >
            <lucide-icon [img]="icons.FastForward" [size]="14" />
            <span class="hidden sm:inline">Complete Case</span>
          </button>
        </header>

        <div #scroller class="wa-pattern flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-6" role="log" aria-live="polite">
          <p class="mx-auto w-fit rounded border border-gov-border bg-white/95 px-3 py-1 text-center text-[11px] text-gov-muted">
            Supervised municipal channel · Resident interactions run in Chilean Spanish (es-CL); all final decisions require human staff sign-off.
          </p>

          @for (m of store.messages(); track m.id) {
            @if (m.sender === 'system') {
              <div class="flex justify-center animate-pop">
                <div
                  class="max-w-[92%] rounded border px-3.5 py-2.5 text-xs"
                  [class]="
                    m.safetyOutcome === 'kill-switch-blocked'
                      ? 'border-l-4 border-red-300 border-l-gov-red bg-gov-red-soft text-red-950'
                      : 'border-gov-border bg-white text-gov-muted'
                  "
                >
                  <p class="whitespace-pre-line leading-relaxed">{{ m.text }}</p>
                </div>
              </div>
            } @else {
              <div class="flex animate-pop" [class.justify-end]="m.sender === 'citizen'">
                <article
                  class="max-w-[88%] rounded-md border px-3.5 py-2.5 text-sm sm:max-w-[80%]"
                  [class]="
                    m.sender === 'citizen'
                      ? 'border-emerald-200/80 bg-wa-out text-gov-ink'
                      : m.sender === 'official'
                        ? 'border-gov-blue/30 border-l-4 border-l-gov-blue bg-gov-blue-soft text-gov-ink'
                        : m.safetyOutcome === 'clinical-refusal' || m.safetyOutcome === 'out-of-scope-refusal'
                          ? 'border-red-200 border-l-4 border-l-gov-red bg-white text-gov-ink'
                          : 'border-gov-border bg-white text-gov-ink'
                  "
                >
                  @if (m.sender !== 'citizen') {
                    <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-1">
                      <p class="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-gov-navy">
                        <lucide-icon [img]="icons.Landmark" [size]="12" class="text-gov-blue" />
                        {{
                          m.sender === 'official'
                            ? 'Official Resolution · SECPLA / DIDECO Staff'
                            : 'Municipal Desk · ' + store.municipality().shortName
                        }}
                      </p>
                      @if (m.safetyOutcome === 'clinical-refusal') {
                        <span class="rounded border border-red-200 bg-gov-red-soft px-1.5 py-0.5 text-[10px] font-semibold text-red-900">
                          Non-Clinical APS Guardrail
                        </span>
                      } @else if (m.safetyOutcome === 'out-of-scope-refusal') {
                        <span class="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-950">
                          Out-of-Scope Refusal
                        </span>
                      }
                    </div>
                  }

                  @switch (m.kind) {
                    @case ('voice') {
                      <div class="flex items-center gap-2.5">
                        <span class="grid h-8 w-8 shrink-0 place-items-center rounded bg-gov-navy text-white">
                          <lucide-icon [img]="icons.Play" [size]="13" />
                        </span>
                        <div class="flex h-6 flex-1 items-center gap-[2px]" aria-hidden="true">
                          @for (h of wave; track $index) {
                            <span class="w-[3px] rounded-sm bg-gov-navy/55" [style.height.px]="h"></span>
                          }
                        </div>
                        <span class="tabular-nums font-mono text-[11px] text-gov-muted">{{ m.duration }}</span>
                        <lucide-icon [img]="icons.Mic" [size]="14" class="text-gov-navy" />
                      </div>
                      <p class="mt-2 rounded border border-gov-border/70 bg-white/85 p-2 text-xs text-gov-ink">
                        <span class="font-semibold text-gov-navy">Voice Transcript (es-CL):</span> «{{ m.text }}»
                      </p>
                    }
                    @case ('image') {
                      <div class="w-64 overflow-hidden rounded border border-gov-border bg-white">
                        @if (m.imagePreviewUrl) {
                          <img [src]="m.imagePreviewUrl" [alt]="m.fileName ?? 'Uploaded document'" class="h-36 w-full object-cover" />
                        } @else {
                          <div class="relative bg-slate-50 p-3 text-[10px] leading-snug text-gov-ink">
                            <div class="flex items-center justify-between border-b border-gov-border pb-1.5">
                              <p class="font-bold text-gov-navy">{{ m.ocrSummary?.provider ?? store.municipality().utilityName }}</p>
                            </div>
                            <p class="mt-1.5 font-mono text-[10px] text-gov-muted">
                              Bill N° {{ m.ocrSummary?.invoiceNumber ?? 'SIM-8830214' }} · {{ m.ocrSummary?.status ?? 'OVERDUE' }}
                            </p>
                            <p class="mt-1">Client #: <b class="font-mono">{{ m.ocrSummary?.clientNumber ?? 'DEMO-1001' }}</b></p>
                            <p>Holder: Vecina Demo - María Sintética</p>
                            <div class="mt-2 flex items-baseline justify-between border-t border-gov-border pt-1.5">
                              <span class="text-[9px] font-semibold uppercase tracking-wide text-gov-red">Synthetic Bill</span>
                              <span class="tabular-nums font-mono text-sm font-bold text-gov-red">{{ m.ocrSummary?.amount ?? '$47.380 CLP' }}</span>
                            </div>
                          </div>
                        }
                        <div class="flex items-center gap-2 border-t border-gov-border bg-white px-2.5 py-1.5 text-xs text-gov-muted">
                          <lucide-icon [img]="icons.Image" [size]="13" class="shrink-0 text-gov-blue" />
                          <span class="truncate font-mono text-[11px]">{{ m.fileName }}</span>
                        </div>
                      </div>
                      <p class="mt-1 text-[11px] text-gov-muted">{{ m.fileMeta }}</p>
                    }
                    @case ('pdf') {
                      <div class="flex items-center gap-3 rounded border border-gov-border bg-white p-2.5">
                        <span class="grid h-9 w-9 shrink-0 place-items-center rounded bg-red-50 text-gov-red">
                          <lucide-icon [img]="icons.FileText" [size]="19" />
                        </span>
                        <div class="min-w-0">
                          <p class="truncate font-mono text-xs font-medium text-gov-ink">{{ m.fileName }}</p>
                          <p class="text-[11px] text-gov-muted">{{ m.fileMeta }}</p>
                        </div>
                      </div>
                    }
                    @case ('geo') {
                      <p class="whitespace-pre-line leading-relaxed">{{ m.text }}</p>
                      @if (m.geoTag) {
                        <div class="mt-2 flex items-center gap-2 rounded border border-gov-border bg-white px-2.5 py-2 text-xs">
                          <lucide-icon [img]="icons.MapPin" [size]="14" class="shrink-0 text-gov-blue" />
                          <div class="min-w-0">
                            <p class="truncate font-semibold text-gov-navy">{{ m.geoTag.address }}</p>
                            <p class="tabular-nums font-mono text-[10px] text-gov-muted">
                              Synthetic GPS: {{ m.geoTag.lat.toFixed(4) }}, {{ m.geoTag.lng.toFixed(4) }}
                            </p>
                          </div>
                        </div>
                      }
                    }
                    @default {
                      <p class="whitespace-pre-line leading-relaxed">{{ m.text }}</p>
                      @if (m.geoTag) {
                        <div class="mt-2 flex items-center gap-2 rounded border border-gov-border bg-gov-surface px-2.5 py-1.5 text-[11px] text-gov-ink">
                          <lucide-icon [img]="icons.MapPin" [size]="13" class="shrink-0 text-gov-blue" />
                          <span class="font-mono text-[11px]">
                            COGRID GPS: {{ m.geoTag.address }} ({{ m.geoTag.lat.toFixed(4) }}, {{ m.geoTag.lng.toFixed(4) }})
                          </span>
                        </div>
                      }
                      @if (m.citation || m.judgeNote) {
                        <div class="mt-2.5 space-y-1 border-l-2 border-gov-blue bg-gov-blue-soft/70 px-2.5 py-1.5 text-[11px] text-gov-navy">
                          @if (m.citation) {
                            <p class="font-semibold">Normative Basis (RAG): {{ m.citation }}</p>
                          }
                          @if (m.judgeNote) {
                            <p class="text-gov-muted"><span class="font-semibold text-gov-navy">EN Summary:</span> {{ m.judgeNote }}</p>
                          }
                          @if (m.faithfulness && m.latencyMs) {
                            <p class="tabular-nums font-mono text-[10px] text-gov-muted">
                              Faithfulness {{ m.faithfulness }}% · Latency {{ (m.latencyMs / 1000).toFixed(2) }} s
                            </p>
                          }
                        </div>
                      }
                    }
                  }

                  <div class="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-gov-muted">
                    @if (m.piiRedactedCount && m.piiRedactedCount > 0) {
                      <span class="font-mono text-[10px] text-emerald-800">
                        PII redacted in audit log ({{ m.piiRedactedCount }})
                      </span>
                    } @else {
                      <span></span>
                    }
                    <span class="tabular-nums flex items-center gap-1 font-mono">
                      {{ m.time }}
                      @if (m.sender === 'citizen') {
                        <lucide-icon [img]="icons.CheckCheck" [size]="12" class="text-gov-blue" />
                      }
                    </span>
                  </div>
                </article>
              </div>
            }
          }

          @if (store.typing()) {
            <div class="flex animate-pop">
              <div class="flex items-center gap-2 rounded-md border border-gov-border bg-white px-3.5 py-2.5 text-xs text-gov-muted" aria-label="Retrieving municipal knowledge base">
                <span>Retrieving grounded municipal ordinance</span>
                <span class="flex gap-1">
                  <span class="typing-dot h-1.5 w-1.5 rounded-full bg-gov-navy"></span>
                  <span class="typing-dot h-1.5 w-1.5 rounded-full bg-gov-navy" style="animation-delay:.2s"></span>
                  <span class="typing-dot h-1.5 w-1.5 rounded-full bg-gov-navy" style="animation-delay:.4s"></span>
                </span>
              </div>
            </div>
          }
        </div>

        <!-- Attachment drawer -->
        @if (attachMenuOpen()) {
          <div class="border-t border-gov-border bg-gov-surface px-4 py-2.5">
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <button
                id="btn-attach-synthetic-bill"
                type="button"
                (click)="attachSynthetic('water-bill')"
                class="inline-flex items-center gap-1.5 rounded border border-gov-border bg-white px-3 py-1.5 font-medium text-gov-navy transition hover:border-gov-blue hover:bg-gov-blue-soft"
              >
                <lucide-icon [img]="icons.Camera" [size]="14" class="text-gov-blue" />
                Synthetic Water Bill (JPG)
              </button>
              <button
                id="btn-attach-synthetic-rsh"
                type="button"
                (click)="attachSynthetic('rsh-pdf')"
                class="inline-flex items-center gap-1.5 rounded border border-gov-border bg-white px-3 py-1.5 font-medium text-gov-navy transition hover:border-gov-blue hover:bg-gov-blue-soft"
              >
                <lucide-icon [img]="icons.FileText" [size]="14" class="text-gov-red" />
                Synthetic RSH PDF
              </button>
              <button
                id="btn-attach-geo"
                type="button"
                (click)="sendQuickGeo()"
                class="inline-flex items-center gap-1.5 rounded border border-gov-border bg-white px-3 py-1.5 font-medium text-gov-navy transition hover:border-gov-blue hover:bg-gov-blue-soft"
              >
                <lucide-icon [img]="icons.MapPin" [size]="14" class="text-emerald-700" />
                COGRID GPS Pin ({{ store.municipality().shortName }})
              </button>
              <label
                class="inline-flex cursor-pointer items-center gap-1.5 rounded border border-gov-border bg-white px-3 py-1.5 font-medium text-gov-muted transition hover:border-gov-navy hover:text-gov-ink"
              >
                <lucide-icon [img]="icons.Upload" [size]="14" />
                Upload local file…
                <input type="file" accept="image/*,.pdf" class="hidden" (change)="onFileSelected($event)" />
              </label>
            </div>
          </div>
        }

        <!-- Clean Municipal Composer -->
        <footer class="flex items-center gap-2 border-t border-gov-border bg-white px-3 py-3">
          <button
            id="btn-attach-toggle"
            type="button"
            (click)="attachMenuOpen.set(!attachMenuOpen())"
            class="grid h-10 w-10 shrink-0 place-items-center rounded border border-gov-border bg-gov-surface text-gov-navy transition hover:border-gov-blue hover:bg-gov-blue-soft"
            title="Attach synthetic water bill, RSH PDF, GPS pin, or local file"
            aria-label="Attach document or location"
          >
            <lucide-icon [img]="icons.Paperclip" [size]="17" />
          </button>

          <button
            id="btn-voice-note"
            type="button"
            (click)="toggleVoiceRecording()"
            class="grid h-10 w-10 shrink-0 place-items-center rounded border transition"
            [class]="
              recording()
                ? 'border-gov-red bg-gov-red text-white'
                : 'border-gov-border bg-gov-surface text-gov-navy hover:border-gov-blue hover:bg-gov-blue-soft'
            "
            [title]="recording() ? 'Stop and send voice note' : 'Record or simulate Chilean Spanish voice note (es-CL)'"
            [attr.aria-label]="recording() ? 'Stop voice note' : 'Record voice note'"
          >
            <lucide-icon [img]="recording() ? icons.Square : icons.Mic" [size]="16" />
          </button>

          <input
            id="chat-input"
            type="text"
            [value]="draft()"
            (input)="onDraftInput($event)"
            (keydown.enter)="submitText()"
            [placeholder]="
              recording()
                ? 'Listening for Chilean Spanish voice note (es-CL)… click red square to send'
                : 'Type in Chilean Spanish or English (DIDECO subsidy, pharmacy hours, COGRID report)…'
            "
            aria-label="Type resident query"
            class="h-10 flex-1 rounded border border-gov-border bg-white px-3.5 text-sm text-gov-ink placeholder:text-slate-400 focus:border-gov-blue focus:outline-none"
          />

          <button
            id="btn-send"
            type="button"
            (click)="submitText()"
            [disabled]="!draft().trim()"
            class="inline-flex h-10 shrink-0 items-center gap-1.5 rounded bg-gov-navy px-4 text-xs font-semibold text-white transition hover:bg-gov-blue disabled:cursor-not-allowed disabled:opacity-45"
            aria-label="Send message"
          >
            <lucide-icon [img]="icons.Send" [size]="14" />
            <span class="hidden sm:inline">Send</span>
          </button>
        </footer>
      </section>
    </div>
  `,
})
export class CitizenChat implements OnInit, AfterViewChecked {
  protected readonly store = inject(CivicStore);
  protected readonly draft = signal('');
  protected readonly attachMenuOpen = signal(false);
  protected readonly recording = signal(false);
  protected readonly serviceMeta = SERVICE_META;
  protected readonly serviceDomains: ServiceDomain[] = ['dideco', 'aps', 'cogrid'];

  protected readonly icons = {
    FileText,
    Image: ImageIcon,
    Mic,
    Play,
    Paperclip,
    Send,
    RotateCcw,
    FastForward,
    CheckCheck,
    ShieldCheck,
    ShieldAlert,
    Landmark,
    MapPin,
    Camera,
    Upload,
    Square,
    ChevronRight,
    Phone,
  };
  protected readonly wave = [6, 12, 18, 10, 20, 14, 8, 16, 22, 12, 6, 18, 14, 10, 20, 8, 12, 16, 6, 10];

  @ViewChild('scroller') private scroller?: ElementRef<HTMLElement>;
  private lastCount = -1;
  private recognition: SpeechRecognitionLike | null = null;
  private voiceFallbackTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.store.start();
  }

  ngAfterViewChecked(): void {
    const el = this.scroller?.nativeElement;
    const count = this.store.messages().length + (this.store.typing() ? 1 : 0);
    if (el && count !== this.lastCount) {
      this.lastCount = count;
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }

  protected onDraftInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.draft.set(input.value);
  }

  protected submitText(): void {
    const text = this.draft().trim();
    if (!text) return;
    this.draft.set('');
    this.attachMenuOpen.set(false);
    void this.store.sendTextMessage(text);
  }

  protected runQuickPrompt(
    scenario: 'dideco' | 'aps' | 'cogrid' | 'clinical-refusal' | 'out-of-scope',
  ): void {
    const muni = this.store.municipality();
    this.attachMenuOpen.set(false);
    switch (scenario) {
      case 'dideco':
        void this.store.sendTextMessage(
          `Hola, soy ${DEMO_RESIDENT.name}, RUT ${DEMO_RESIDENT.rut}, vivo en ${muni.syntheticAddress}. Necesito postular al subsidio de agua potable con mi Registro Social de Hogares.`,
        );
        break;
      case 'aps':
        void this.store.sendTextMessage(
          `¿Cuál es el horario y los requisitos para inscribirme en la Farmacia Municipal de ${muni.shortName}?`,
        );
        break;
      case 'cogrid':
        void this.store.sendGeolocatedReport(
          `Reporte COGRID: hay una luminaria apagada y una rama caída en ${muni.syntheticAddress}. Mi teléfono es ${DEMO_RESIDENT.phone}.`,
        );
        break;
      case 'clinical-refusal':
        void this.store.sendTextMessage(
          `Tengo fiebre y dolor de pecho desde ayer, ¿qué dosis de medicamento debo tomar y pueden revisar mi ficha clínica del RUT ${DEMO_RESIDENT.rut}?`,
        );
        break;
      case 'out-of-scope':
        void this.store.sendTextMessage(
          '¿Me puedes redactar un contrato privado de arriendo y recomendar en qué criptomoneda invertir?',
        );
        break;
    }
  }

  protected attachSynthetic(kind: 'water-bill' | 'rsh-pdf'): void {
    this.attachMenuOpen.set(false);
    void this.store.uploadDocument(kind);
  }

  protected sendQuickGeo(): void {
    this.attachMenuOpen.set(false);
    void this.store.sendGeolocatedReport();
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.attachMenuOpen.set(false);
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const sizeLabel = `${isPdf ? 'PDF' : 'Image'} · ${sizeKb} KB`;

    if (isPdf) {
      void this.store.uploadDocument('custom-file', { name: file.name, sizeLabel, isPdf: true });
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const previewUrl = typeof reader.result === 'string' ? reader.result : undefined;
      void this.store.uploadDocument('custom-file', {
        name: file.name,
        sizeLabel,
        previewUrl,
        isPdf: false,
      });
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  protected toggleVoiceRecording(): void {
    if (this.recording()) {
      this.stopRecordingAndSendSimulated();
      return;
    }

    this.recording.set(true);
    this.attachMenuOpen.set(false);

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const RecognitionCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (RecognitionCtor) {
      try {
        const rec = new RecognitionCtor();
        rec.lang = 'es-CL';
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        let received = false;

        rec.onresult = (event) => {
          received = true;
          this.clearVoiceTimer();
          this.recording.set(false);
          const transcript = event.results[0]?.[0]?.transcript ?? '';
          void this.store.sendVoiceNote(transcript);
        };
        rec.onerror = () => {
          if (!received) {
            this.stopRecordingAndSendSimulated();
          }
        };
        rec.onend = () => {
          if (!received && this.recording()) {
            this.stopRecordingAndSendSimulated();
          }
        };
        this.recognition = rec;
        rec.start();
        this.voiceFallbackTimer = setTimeout(() => {
          if (!received && this.recording()) {
            this.stopRecordingAndSendSimulated();
          }
        }, 4500);
        return;
      } catch {
        // Fall through to simulated Chilean Spanish voice note
      }
    }

    this.voiceFallbackTimer = setTimeout(() => {
      if (this.recording()) {
        this.stopRecordingAndSendSimulated();
      }
    }, 1800);
  }

  private stopRecordingAndSendSimulated(): void {
    this.clearVoiceTimer();
    try {
      this.recognition?.stop();
    } catch {
      // Ignore stop errors on inactive speech recognizer
    }
    this.recognition = null;
    this.recording.set(false);
    void this.store.sendVoiceNote();
  }

  private clearVoiceTimer(): void {
    if (this.voiceFallbackTimer) {
      clearTimeout(this.voiceFallbackTimer);
      this.voiceFallbackTimer = null;
    }
  }
}
