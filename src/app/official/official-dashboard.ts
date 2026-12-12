import { Component, inject, signal } from '@angular/core';
import {
  Inbox,
  Lock,
  LucideAngularModule,
  Power,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-angular';
import { CivicStore } from '../core/civic.store';
import { ServiceDomain } from '../core/models';
import { MUNICIPALITIES, SERVICE_META } from '../core/synthetic-data';
import { CaseDetail } from './case-detail';
import { CaseTable } from './case-table';

type DashboardTab = 'dossiers' | 'governance' | 'audit';

@Component({
  selector: 'app-official-dashboard',
  imports: [LucideAngularModule, CaseTable, CaseDetail],
  template: `
    <div class="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row">
      <!-- Left Municipal Backoffice Sidebar -->
      <aside class="w-full shrink-0 space-y-4 lg:w-64" aria-label="Municipal backoffice menu">
        <div class="rounded-md border border-gov-border bg-white p-4">
          <p class="text-[10px] font-bold uppercase tracking-wider text-gov-blue">
            Municipal Backoffice
          </p>
          <p class="mt-0.5 text-sm font-bold text-gov-navy">
            SECPLA / DIDECO
          </p>
          <p class="text-xs text-gov-muted">{{ store.municipality().name }}</p>
          <div class="mt-3 flex items-center gap-2 border-t border-gov-border pt-2.5 text-[11px] text-gov-muted">
            <lucide-icon [img]="icons.UserCheck" [size]="14" class="text-gov-navy" />
            <span>Operator: Demo Staff Officer</span>
          </div>
        </div>

        <nav class="rounded-md border border-gov-border bg-white p-1.5" aria-label="Backoffice modules">
          <button
            id="subtab-dossiers"
            type="button"
            (click)="switchTab('dossiers')"
            class="flex w-full items-center justify-between rounded px-3 py-2.5 text-left text-xs font-semibold transition"
            [class]="
              activeTab() === 'dossiers'
                ? 'bg-gov-navy text-white'
                : 'text-gov-ink hover:bg-gov-surface'
            "
          >
            <span class="inline-flex items-center gap-2">
              <lucide-icon [img]="icons.Inbox" [size]="15" />
              Dossier Queue (HITL)
            </span>
            <span
              class="tabular-nums rounded px-1.5 py-0.5 font-mono text-[10px]"
              [class]="activeTab() === 'dossiers' ? 'bg-white/20 text-white' : 'bg-gov-surface text-gov-muted'"
            >
              {{ store.activeMunicipalityCases().length }}
            </span>
          </button>

          <button
            id="subtab-governance"
            type="button"
            (click)="switchTab('governance')"
            class="mt-1 flex w-full items-center justify-between rounded px-3 py-2.5 text-left text-xs font-semibold transition"
            [class]="
              activeTab() === 'governance'
                ? 'bg-gov-navy text-white'
                : 'text-gov-ink hover:bg-gov-surface'
            "
          >
            <span class="inline-flex items-center gap-2">
              <lucide-icon [img]="icons.Power" [size]="15" />
              Municipal Kill-Switch
            </span>
            @if (store.anyKillSwitchActive()) {
              <span class="h-2 w-2 rounded-full bg-gov-red" aria-label="Active"></span>
            }
          </button>

          <button
            id="subtab-audit"
            type="button"
            (click)="switchTab('audit')"
            class="mt-1 flex w-full items-center justify-between rounded px-3 py-2.5 text-left text-xs font-semibold transition"
            [class]="
              activeTab() === 'audit'
                ? 'bg-gov-navy text-white'
                : 'text-gov-ink hover:bg-gov-surface'
            "
          >
            <span class="inline-flex items-center gap-2">
              <lucide-icon [img]="icons.ScrollText" [size]="15" />
              PII Audit Trail
            </span>
            <span
              class="tabular-nums rounded px-1.5 py-0.5 font-mono text-[10px]"
              [class]="activeTab() === 'audit' ? 'bg-white/20 text-white' : 'bg-gov-surface text-gov-muted'"
            >
              {{ store.auditLogs().length }}
            </span>
          </button>
        </nav>

        <div class="rounded-md border border-gov-border bg-white p-4">
          <p class="text-[10px] font-bold uppercase tracking-wider text-gov-muted">
            Service Status
          </p>
          <ul class="mt-2.5 space-y-2 text-xs">
            @for (domain of serviceDomains; track domain) {
              <li class="flex items-center justify-between">
                <span class="font-medium text-gov-ink">{{ serviceMeta[domain].shortLabel }}</span>
                <span
                  class="inline-flex items-center gap-1.5 text-[11px] font-semibold"
                  [class]="store.isServicePaused(domain) ? 'text-gov-red' : 'text-emerald-800'"
                >
                  <span
                    class="h-1.5 w-1.5 rounded-full"
                    [class]="store.isServicePaused(domain) ? 'bg-gov-red' : 'bg-emerald-600'"
                  ></span>
                  {{ store.isServicePaused(domain) ? 'Paused' : 'Active' }}
                </span>
              </li>
            }
          </ul>
        </div>
      </aside>

      <!-- Main Administrative Workspace -->
      <section class="min-w-0 flex-1" aria-label="SECPLA and DIDECO operational workspace">
        @if (store.selected(); as selectedCase) {
          <app-case-detail [case]="selectedCase" />
        } @else {
          <!-- Architectural Evaluation Metrics Strip -->
          <div class="mb-5 grid grid-cols-2 divide-y divide-gov-border rounded-md border border-gov-border bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            <div class="p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-gov-muted">RAG Faithfulness</p>
              <p class="tabular-nums mt-1 font-mono text-2xl font-bold text-gov-navy">
                {{ store.evalMetrics().faithfulnessAvg }}%
              </p>
              <p class="mt-0.5 text-[11px] text-gov-muted">Grounded ordinance citations</p>
            </div>

            <div class="p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-gov-muted">Avg Latency</p>
              <p class="tabular-nums mt-1 font-mono text-2xl font-bold text-gov-navy">
                {{ (store.evalMetrics().avgLatencyMs / 1000).toFixed(2) }} s
              </p>
              <p class="mt-0.5 text-[11px] text-gov-muted">{{ store.evalMetrics().totalQueries }} evaluated queries</p>
            </div>

            <div class="p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-gov-muted">HITL Escalation</p>
              <p class="tabular-nums mt-1 font-mono text-2xl font-bold text-gov-navy">
                {{ store.evalMetrics().escalationRatePct }}%
              </p>
              <p class="mt-0.5 text-[11px] text-gov-muted">Human handoff or guardrail</p>
            </div>

            <div class="p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-gov-muted">Privacy &amp; Safety</p>
              <p class="tabular-nums mt-1 font-mono text-2xl font-bold text-emerald-800">
                {{ store.evalMetrics().piiTokensRedactedCount }}
                <span class="text-xs font-medium text-gov-muted">
                  PII · {{ store.evalMetrics().safetyRefusalsCount }} blocks
                </span>
              </p>
              <p class="mt-0.5 text-[11px] text-gov-muted">Tokens masked in audit trail</p>
            </div>
          </div>

          <!-- TAB 1: Dossiers Registry -->
          @if (activeTab() === 'dossiers') {
            <div class="mb-3 flex flex-wrap items-end justify-between gap-3 border-b border-gov-border pb-2">
              <div>
                <h1 class="text-lg font-bold text-gov-navy">
                  Pre-Assembled Dossier Queue · {{ store.municipality().shortName }}
                </h1>
                <p class="text-xs text-gov-muted">
                  Human-in-the-Loop municipal review queue. Staff inspect grounded citations and sign off on every case.
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Filter by service unit">
                @for (f of domainFilters; track f.id) {
                  <button
                    type="button"
                    (click)="domainFilter.set(f.id)"
                    class="rounded px-2.5 py-1 text-xs font-semibold transition"
                    [class]="
                      domainFilter() === f.id
                        ? 'bg-gov-blue text-white'
                        : 'text-gov-muted hover:bg-white hover:text-gov-navy'
                    "
                  >
                    {{ f.label }}
                  </button>
                }
              </div>
            </div>

            <app-case-table [domainFilter]="domainFilter()" />
          }

          <!-- TAB 2: Operational Control (Municipal Kill-Switch) -->
          @if (activeTab() === 'governance') {
            <div class="space-y-4">
              <div class="border-b border-gov-border pb-2">
                <h1 class="text-lg font-bold text-gov-navy">
                  Operational Control · Municipal Kill-Switch
                </h1>
                <p class="text-xs text-gov-muted">
                  Immediately pause or suspend any automated flow in {{ store.municipality().name }} and fall back to human municipal channels.
                </p>
              </div>

              <div
                class="rounded-md border p-5"
                [class]="
                  store.killSwitch().globalPaused
                    ? 'border-red-300 border-l-4 border-l-gov-red bg-gov-red-soft'
                    : 'border-gov-border bg-white'
                "
              >
                <div class="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p class="text-[11px] font-bold uppercase tracking-wide text-gov-muted">
                      Master Channel Switch
                    </p>
                    <h2 class="mt-0.5 text-base font-bold text-gov-navy">
                      Global Kill-Switch — {{ store.municipality().name }}
                    </h2>
                    <p class="mt-1 text-xs text-gov-muted">
                      Halts all AI responses across WhatsApp/Web immediately without redeployment. Direct human fallback:
                      <span class="font-mono text-gov-ink">{{ store.municipality().phoneFallback }}</span>.
                    </p>
                    <p class="mt-1 font-mono text-[11px] text-gov-muted">
                      Last updated: {{ store.killSwitch().updatedAt }}
                    </p>
                  </div>
                  <button
                    id="btn-killswitch-global"
                    type="button"
                    (click)="store.toggleGlobalKillSwitch()"
                    class="rounded px-4 py-2.5 text-xs font-semibold transition"
                    [class]="
                      store.killSwitch().globalPaused
                        ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                        : 'bg-gov-red text-white hover:bg-red-800'
                    "
                  >
                    {{ store.killSwitch().globalPaused ? 'Resume Municipal Channel' : 'Suspend All Flows Now' }}
                  </button>
                </div>
              </div>

              <div class="grid gap-4 md:grid-cols-3">
                @for (domain of serviceDomains; track domain) {
                  <div
                    class="flex flex-col justify-between rounded-md border p-4"
                    [class]="
                      store.isServicePaused(domain)
                        ? 'border-red-300 bg-gov-red-soft/70'
                        : 'border-gov-border bg-white'
                    "
                  >
                    <div>
                      <div class="mb-2 flex items-center justify-between gap-2">
                        <span class="font-mono text-[11px] font-bold uppercase text-gov-navy">
                          {{ serviceMeta[domain].shortLabel }}
                        </span>
                        <span
                          class="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold"
                          [class]="
                            store.isServicePaused(domain)
                              ? 'border-red-300 bg-white text-gov-red'
                              : 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          "
                        >
                          <lucide-icon
                            [img]="store.isServicePaused(domain) ? icons.ShieldAlert : icons.ShieldCheck"
                            [size]="11"
                          />
                          {{ store.isServicePaused(domain) ? 'Suspended' : 'Operational' }}
                        </span>
                      </div>
                      <h3 class="text-xs font-bold text-gov-ink">{{ serviceMeta[domain].label }}</h3>
                      <p class="mt-1 text-xs leading-relaxed text-gov-muted">{{ serviceMeta[domain].description }}</p>
                    </div>

                    <button
                      [id]="'btn-killswitch-' + domain"
                      type="button"
                      [disabled]="store.killSwitch().globalPaused"
                      (click)="store.toggleServiceKillSwitch(domain)"
                      class="mt-4 w-full rounded px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-45"
                      [class]="
                        store.killSwitch().services[domain]
                          ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'border border-red-300 bg-white text-gov-red hover:bg-gov-red-soft'
                      "
                    >
                      {{ store.killSwitch().services[domain] ? 'Resume Flow' : 'Suspend Flow' }}
                    </button>
                  </div>
                }
              </div>
            </div>
          }

          <!-- TAB 3: PII-Redacted Audit Trail -->
          @if (activeTab() === 'audit') {
            <div class="mb-3 flex flex-wrap items-end justify-between gap-2 border-b border-gov-border pb-2">
              <div>
                <h1 class="text-lg font-bold text-gov-navy">PII-Redacted Audit Trail</h1>
                <p class="text-xs text-gov-muted">
                  Immutable log of resident queries, HITL staff decisions, and automatic masking of Chilean RUTs, phone numbers, emails, and addresses.
                </p>
              </div>
              <span class="inline-flex items-center gap-1.5 rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-900">
                <lucide-icon [img]="icons.Lock" [size]="12" />
                {{ store.evalMetrics().piiTokensRedactedCount }} PII tokens redacted
              </span>
            </div>

            <div class="overflow-x-auto rounded-md border border-gov-border bg-white">
              <table class="w-full min-w-[780px] text-left text-xs">
                <thead class="border-b border-gov-border bg-gov-surface text-[11px] uppercase tracking-wide text-gov-muted">
                  <tr>
                    <th class="px-4 py-2.5">Time / ID</th>
                    <th class="px-4 py-2.5">Municipality</th>
                    <th class="px-4 py-2.5">Event</th>
                    <th class="px-4 py-2.5">Redacted Payload (Zero PII)</th>
                    <th class="px-4 py-2.5 text-center">PII</th>
                    <th class="px-4 py-2.5 text-right">Metrics</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gov-border">
                  @for (log of store.auditLogs(); track log.id) {
                    <tr class="hover:bg-gov-surface/60">
                      <td class="tabular-nums whitespace-nowrap px-4 py-3 font-mono text-[11px] text-gov-ink">
                        <div>{{ log.timestamp }}</div>
                        <div class="text-[10px] text-gov-muted">{{ log.id }}</div>
                      </td>
                      <td class="whitespace-nowrap px-4 py-3 font-semibold text-gov-navy">
                        {{ municipalities[log.municipalityId].shortName }}
                      </td>
                      <td class="px-4 py-3">
                        <p class="font-semibold text-gov-ink">{{ log.action }}</p>
                        <span class="font-mono text-[10px] uppercase text-gov-muted">{{ log.actor }} · {{ log.domain }}</span>
                      </td>
                      <td class="max-w-md px-4 py-3 font-mono text-[11px] leading-relaxed text-gov-ink">
                        {{ log.redactedSummary }}
                      </td>
                      <td class="tabular-nums whitespace-nowrap px-4 py-3 text-center">
                        @if (log.piiTokensMasked > 0) {
                          <span class="rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-900">
                            {{ log.piiTokensMasked }}
                          </span>
                        } @else {
                          <span class="font-mono text-slate-400">0</span>
                        }
                      </td>
                      <td class="tabular-nums whitespace-nowrap px-4 py-3 text-right font-mono text-[11px] text-gov-muted">
                        @if (log.latencyMs) {
                          <div>{{ (log.latencyMs / 1000).toFixed(2) }} s</div>
                        }
                        @if (log.faithfulness) {
                          <div class="font-semibold text-emerald-800">{{ log.faithfulness }}%</div>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        }
      </section>
    </div>
  `,
})
export class OfficialDashboard {
  protected readonly store = inject(CivicStore);
  protected readonly activeTab = signal<DashboardTab>('dossiers');
  protected readonly domainFilter = signal<'all' | ServiceDomain>('all');

  protected readonly serviceMeta = SERVICE_META;
  protected readonly municipalities = MUNICIPALITIES;
  protected readonly serviceDomains: ServiceDomain[] = ['dideco', 'aps', 'cogrid'];
  protected readonly domainFilters: { id: 'all' | ServiceDomain; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'dideco', label: 'DIDECO' },
    { id: 'aps', label: 'Non-Clinical APS' },
    { id: 'cogrid', label: 'COGRID' },
  ];

  protected readonly icons = {
    Inbox,
    Lock,
    Power,
    ScrollText,
    ShieldAlert,
    ShieldCheck,
    UserCheck,
  };

  protected switchTab(tab: DashboardTab): void {
    this.store.select(null);
    this.activeTab.set(tab);
  }
}
