import { Component, computed, inject, input } from '@angular/core';
import { ChevronRight, LucideAngularModule, MapPin } from 'lucide-angular';
import { CivicStore } from '../core/civic.store';
import { ServiceDomain } from '../core/models';
import { SERVICE_META } from '../core/synthetic-data';
import { StatusBadge } from '../shared/status-badge';

@Component({
  selector: 'app-case-table',
  imports: [LucideAngularModule, StatusBadge],
  template: `
    <div class="overflow-x-auto rounded-md border border-gov-border bg-white">
      <table class="w-full min-w-[780px] text-left text-sm">
        <caption class="sr-only">Pre-assembled municipal dossiers pending Human-in-the-Loop review</caption>
        <thead class="border-b border-gov-border bg-gov-surface text-[11px] font-semibold uppercase tracking-wide text-gov-muted">
          <tr>
            <th scope="col" class="px-4 py-2.5">Folio</th>
            <th scope="col" class="px-4 py-2.5">Unit</th>
            <th scope="col" class="px-4 py-2.5">Resident (Synthetic)</th>
            <th scope="col" class="px-4 py-2.5">Procedure / Report</th>
            <th scope="col" class="px-4 py-2.5">Received</th>
            <th scope="col" class="px-4 py-2.5 text-right">RAG Grounding</th>
            <th scope="col" class="px-4 py-2.5">Status</th>
            <th scope="col" class="px-3 py-2.5"><span class="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gov-border">
          @for (c of filteredCases(); track c.id) {
            <tr
              [id]="'row-' + c.id"
              tabindex="0"
              (click)="store.select(c.id)"
              (keydown.enter)="store.select(c.id)"
              class="cursor-pointer transition hover:bg-gov-blue-soft/60 focus-visible:bg-gov-blue-soft/60"
              [class.bg-gov-blue-soft/35]="c.fromChat"
            >
              <td class="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-gov-navy">
                <div>{{ c.id }}</div>
                @if (c.fromChat) {
                  <span class="mt-1 inline-block rounded border border-gov-blue/30 bg-gov-blue-soft px-1.5 py-0.5 font-sans text-[10px] font-semibold text-gov-blue">
                    Live Channel
                  </span>
                }
              </td>
              <td class="whitespace-nowrap px-4 py-3">
                <span class="inline-block rounded border border-gov-border bg-gov-surface px-2 py-0.5 text-[11px] font-semibold text-gov-navy">
                  {{ serviceMeta[c.domain].shortLabel }}
                </span>
              </td>
              <td class="px-4 py-3">
                <p class="text-xs font-semibold text-gov-ink">{{ c.citizen }}</p>
                <p class="tabular-nums font-mono text-[11px] text-gov-muted">{{ c.rut }}</p>
              </td>
              <td class="px-4 py-3">
                <p class="text-xs font-medium text-gov-ink">{{ c.procedure }}</p>
                @if (c.geoTag) {
                  <p class="tabular-nums mt-0.5 flex items-center gap-1 font-mono text-[10px] text-gov-muted">
                    <lucide-icon [img]="icons.MapPin" [size]="11" class="text-gov-blue" />
                    {{ c.geoTag.lat.toFixed(4) }}, {{ c.geoTag.lng.toFixed(4) }}
                  </p>
                }
              </td>
              <td class="whitespace-nowrap px-4 py-3 font-mono text-xs text-gov-muted">{{ c.receivedAt }}</td>
              <td
                class="tabular-nums whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-semibold"
                [class]="c.ragConfidence >= 90 ? 'text-emerald-800' : 'text-amber-800'"
              >
                {{ c.ragConfidence }}%
              </td>
              <td class="whitespace-nowrap px-4 py-3"><app-status-badge [status]="c.status" /></td>
              <td class="px-3 py-3 text-slate-400"><lucide-icon [img]="icons.ChevronRight" [size]="16" /></td>
            </tr>
          } @empty {
            <tr>
              <td colspan="8" class="px-4 py-8 text-center text-xs text-gov-muted">
                No dossiers match this filter in {{ store.municipality().name }}.
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    @if (!store.flowDone()) {
      <p class="mt-2.5 text-xs text-gov-muted">
        Pre-assembled dossiers submitted from the Resident Desk (DIDECO or COGRID) appear here immediately with the “Live Channel” tag.
      </p>
    }
  `,
})
export class CaseTable {
  readonly domainFilter = input<'all' | ServiceDomain>('all');
  protected readonly store = inject(CivicStore);
  protected readonly serviceMeta = SERVICE_META;
  protected readonly icons = { ChevronRight, MapPin };

  protected readonly filteredCases = computed(() => {
    const filter = this.domainFilter();
    const list = this.store.activeMunicipalityCases();
    return filter === 'all' ? list : list.filter((c) => c.domain === filter);
  });
}
