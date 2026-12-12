import { Component, inject, signal } from '@angular/core';
import {
  Building2,
  Landmark,
  LayoutDashboard,
  LucideAngularModule,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-angular';
import { CitizenChat } from './citizen/citizen-chat';
import { CivicStore } from './core/civic.store';
import { MunicipalityId } from './core/models';
import { MUNICIPALITIES } from './core/synthetic-data';
import { OfficialDashboard } from './official/official-dashboard';

type View = 'ciudadano' | 'funcionario';

@Component({
  selector: 'app-root',
  imports: [LucideAngularModule, CitizenChat, OfficialDashboard],
  template: `
    <div class="sticky top-0 z-40">
      <div class="gov-tricolor-bar" aria-hidden="true"></div>

      <!-- Institutional Digital State Top Bar -->
      <header class="bg-gov-navy text-white">
        <div class="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div class="flex items-center gap-3">
            <div
              class="grid h-9 w-9 shrink-0 place-items-center rounded border text-xs font-bold tracking-wider"
              [class]="
                store.municipalityId() === 'san-miguel'
                  ? 'border-sky-300/40 bg-gov-blue text-white'
                  : 'border-emerald-300/40 bg-emerald-800 text-white'
              "
              aria-hidden="true"
            >
              {{ store.municipality().casePrefix }}
            </div>
            <div class="leading-tight">
              <div class="flex items-center gap-2">
                <p class="text-sm font-bold tracking-tight text-white">Portal Cívico 360</p>
                <span class="hidden rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-200 md:inline">
                  Demo Environment · 100% Synthetic Data
                </span>
              </div>
              <p class="hidden text-[11px] text-slate-300 sm:block">
                Municipal Resident Desk &amp; Human-in-the-Loop Governance System
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <label class="flex items-center gap-2 rounded border border-white/20 bg-gov-navy-light px-2.5 py-1.5 text-xs text-white">
              <lucide-icon [img]="icons.Building2" [size]="14" class="text-sky-300" />
              <span class="sr-only">Select municipality</span>
              <select
                id="municipality-selector"
                [value]="store.municipalityId()"
                (change)="onMunicipalityChange($event)"
                class="cursor-pointer bg-gov-navy-light font-medium text-white focus:outline-none"
              >
                @for (m of municipalityList; track m.id) {
                  <option [value]="m.id" class="bg-gov-navy text-white">{{ m.name }}</option>
                }
              </select>
            </label>
          </div>
        </div>
      </header>

      <!-- Secondary Sub-Header Navigation Bar -->
      <nav class="border-b border-gov-border bg-white" aria-label="Primary navigation">
        <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <div class="flex items-center gap-1" role="tablist" aria-label="Switch workspace view">
            <button
              id="tab-ciudadano"
              type="button"
              role="tab"
              [attr.aria-selected]="view() === 'ciudadano'"
              (click)="view.set('ciudadano')"
              class="inline-flex items-center gap-2 border-b-2 px-3 py-3 text-xs font-semibold transition sm:px-4 sm:text-sm"
              [class]="
                view() === 'ciudadano'
                  ? 'border-gov-blue text-gov-navy'
                  : 'border-transparent text-gov-muted hover:border-slate-300 hover:text-gov-ink'
              "
            >
              <lucide-icon [img]="icons.MessageSquare" [size]="15" />
              Resident Desk (WhatsApp / Web)
            </button>
            <button
              id="tab-funcionario"
              type="button"
              role="tab"
              [attr.aria-selected]="view() === 'funcionario'"
              (click)="view.set('funcionario')"
              class="inline-flex items-center gap-2 border-b-2 px-3 py-3 text-xs font-semibold transition sm:px-4 sm:text-sm"
              [class]="
                view() === 'funcionario'
                  ? 'border-gov-blue text-gov-navy'
                  : 'border-transparent text-gov-muted hover:border-slate-300 hover:text-gov-ink'
              "
            >
              <lucide-icon [img]="icons.LayoutDashboard" [size]="15" />
              Municipal Backoffice (SECPLA / DIDECO)
              @if (store.pendingCount() > 0) {
                <span class="tabular-nums rounded bg-gov-blue-soft px-1.5 py-0.5 font-mono text-[11px] font-semibold text-gov-blue">
                  {{ store.pendingCount() }}
                </span>
              }
            </button>
          </div>

          <div class="hidden items-center gap-3 text-xs sm:flex">
            <span class="text-gov-muted">{{ store.municipality().region }}</span>
            <span class="h-3.5 w-px bg-gov-border" aria-hidden="true"></span>
            @if (store.anyKillSwitchActive()) {
              <span class="inline-flex items-center gap-1.5 font-semibold text-gov-red" role="status">
                <lucide-icon [img]="icons.ShieldAlert" [size]="14" />
                Kill-Switch active
              </span>
            } @else {
              <span class="inline-flex items-center gap-1.5 font-medium text-emerald-800">
                <lucide-icon [img]="icons.ShieldCheck" [size]="14" />
                Services operational · HITL oversight
              </span>
            }
          </div>
        </div>
      </nav>

      @if (store.anyKillSwitchActive()) {
        <div class="border-b border-red-200 bg-gov-red-soft px-4 py-1.5 text-center text-xs font-medium text-red-900" role="alert">
          Operational Control: Municipal Kill-Switch active in {{ store.municipality().shortName }}. Queries in suspended flows route directly to human staff.
        </div>
      }
    </div>

    <main>
      @if (view() === 'ciudadano') {
        <app-citizen-chat />
      } @else {
        <app-official-dashboard />
      }
    </main>
  `,
})
export class App {
  protected readonly store = inject(CivicStore);
  protected readonly view = signal<View>('ciudadano');
  protected readonly municipalityList = Object.values(MUNICIPALITIES);
  protected readonly icons = {
    Landmark,
    MessageSquare,
    LayoutDashboard,
    Building2,
    ShieldCheck,
    ShieldAlert,
  };

  protected onMunicipalityChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const value = select.value as MunicipalityId;
    if (value === 'san-miguel' || value === 'rengo') {
      this.store.setMunicipality(value);
    }
  }
}
