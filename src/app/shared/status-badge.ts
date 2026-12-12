import { Component, input } from '@angular/core';
import { CaseStatus } from '../core/models';

@Component({
  selector: 'app-status-badge',
  template: `
    <span
      class="inline-flex items-center gap-1.5 whitespace-nowrap rounded border px-2 py-0.5 text-[11px] font-semibold"
      [class]="boxClass()"
    >
      <span class="h-1.5 w-1.5 rounded-full" [class]="dotClass()" aria-hidden="true"></span>
      {{ status() }}
    </span>
  `,
})
export class StatusBadge {
  readonly status = input.required<CaseStatus>();

  protected boxClass(): string {
    const map: Record<CaseStatus, string> = {
      Pending: 'border-amber-300 bg-amber-50 text-amber-950',
      'In Review': 'border-sky-300 bg-sky-50 text-sky-950',
      Approved: 'border-emerald-300 bg-emerald-50 text-emerald-950',
      'Info Requested': 'border-slate-300 bg-slate-100 text-slate-900',
      Escalated: 'border-red-300 bg-red-50 text-red-950',
    };
    return map[this.status()];
  }

  protected dotClass(): string {
    const map: Record<CaseStatus, string> = {
      Pending: 'bg-amber-600',
      'In Review': 'bg-gov-blue',
      Approved: 'bg-emerald-600',
      'Info Requested': 'bg-slate-600',
      Escalated: 'bg-gov-red',
    };
    return map[this.status()];
  }
}
