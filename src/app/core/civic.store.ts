import { Injectable, computed, signal } from '@angular/core';
import {
  AuditLogEntry,
  ChatMessage,
  DossierCase,
  EvalMetrics,
  KillSwitchState,
  MunicipalityId,
  ServiceDomain,
} from './models';
import { redactPii } from './pii-redactor';
import { detectServiceDomain, evaluateResidentQuery } from './rag-engine';
import {
  DEMO_RESIDENT,
  MUNICIPALITIES,
  SERVICE_META,
  buildInitialAuditLogs,
  buildSeedCases,
} from './synthetic-data';

interface TelemetrySample {
  latencyMs: number;
  faithfulness: number;
  escalatedOrRefused: boolean;
}

@Injectable({ providedIn: 'root' })
export class CivicStore {
  readonly municipalityId = signal<MunicipalityId>('san-miguel');
  readonly municipality = computed(() => MUNICIPALITIES[this.municipalityId()]);

  readonly killSwitch = signal<KillSwitchState>({
    globalPaused: false,
    services: {
      dideco: false,
      aps: false,
      cogrid: false,
    },
    updatedAt: '09:00',
  });

  readonly anyKillSwitchActive = computed(() => {
    const ks = this.killSwitch();
    return ks.globalPaused || ks.services.dideco || ks.services.aps || ks.services.cogrid;
  });

  readonly messages = signal<ChatMessage[]>([]);
  readonly typing = signal(false);
  readonly flowDone = signal(false);
  readonly cases = signal<DossierCase[]>(buildSeedCases());
  readonly selectedId = signal<string | null>(null);
  readonly auditLogs = signal<AuditLogEntry[]>(buildInitialAuditLogs());

  private readonly telemetry = signal<TelemetrySample[]>([
    { latencyMs: 890, faithfulness: 97, escalatedOrRefused: false },
    { latencyMs: 420, faithfulness: 100, escalatedOrRefused: true },
    { latencyMs: 960, faithfulness: 95, escalatedOrRefused: false },
    { latencyMs: 840, faithfulness: 96, escalatedOrRefused: false },
  ]);

  readonly activeMunicipalityCases = computed(() =>
    this.cases().filter((c) => c.municipalityId === this.municipalityId()),
  );

  readonly activeMunicipalityAuditLogs = computed(() =>
    this.auditLogs().filter((entry) => entry.municipalityId === this.municipalityId()),
  );

  readonly selected = computed(
    () => this.cases().find((c) => c.id === this.selectedId()) ?? null,
  );

  readonly pendingCount = computed(
    () =>
      this.activeMunicipalityCases().filter(
        (c) => c.status === 'Pending' || c.status === 'In Review' || c.status === 'Escalated',
      ).length,
  );

  readonly evalMetrics = computed<EvalMetrics>(() => {
    const samples = this.telemetry();
    const total = samples.length || 1;
    const faithfulnessAvg = Number(
      (samples.reduce((acc, s) => acc + s.faithfulness, 0) / total).toFixed(1),
    );
    const avgLatencyMs = Math.round(samples.reduce((acc, s) => acc + s.latencyMs, 0) / total);
    const escalatedCount =
      samples.filter((s) => s.escalatedOrRefused).length +
      this.cases().filter((c) => c.status === 'Escalated').length;
    const escalationRatePct = Number(
      Math.min(100, (escalatedCount / (total + 2)) * 100).toFixed(1),
    );
    const logs = this.auditLogs();
    const safetyRefusalsCount = logs.filter(
      (l) =>
        l.safetyOutcome === 'clinical-refusal' ||
        l.safetyOutcome === 'out-of-scope-refusal' ||
        l.safetyOutcome === 'kill-switch-blocked',
    ).length;
    const piiTokensRedactedCount = logs.reduce((acc, l) => acc + l.piiTokensMasked, 0);

    return {
      faithfulnessAvg,
      avgLatencyMs,
      escalationRatePct,
      safetyRefusalsCount,
      piiTokensRedactedCount,
      totalQueries: samples.length,
    };
  });

  private seq = 0;
  private auditSeq = 1004;
  private caseSeq = 481;
  private runId = 0;
  private started = false;
  private activeChatDossierId: string | null = null;

  start(): void {
    if (this.started) return;
    this.started = true;
    this.seedWelcomeMessage();
  }

  setMunicipality(id: MunicipalityId): void {
    if (this.municipalityId() === id) return;
    this.municipalityId.set(id);
    this.selectedId.set(null);
    const muni = MUNICIPALITIES[id];
    this.appendMessage({
      sender: 'system',
      kind: 'text',
      text: `Municipality context switched to ${muni.name}. Local RAG knowledge base and dossier queue synchronized (100% synthetic data).`,
    });
    this.logAudit({
      municipalityId: id,
      actor: 'staff',
      domain: 'governance',
      action: `Municipality context switched: ${muni.shortName}`,
      redactedSummary: `Operator switched active municipal tenant to ${muni.name}.`,
      piiTokensMasked: 0,
    });
  }

  toggleGlobalKillSwitch(): void {
    const next = !this.killSwitch().globalPaused;
    const now = this.nowTime();
    this.killSwitch.update((ks) => ({
      ...ks,
      globalPaused: next,
      updatedAt: now,
      reason: next ? 'Global preventive pause triggered from Municipal Kill-Switch' : undefined,
    }));
    this.logAudit({
      municipalityId: this.municipalityId(),
      actor: 'staff',
      domain: 'governance',
      action: next ? 'GLOBAL KILL-SWITCH ACTIVATED' : 'Global Kill-Switch deactivated',
      redactedSummary: next
        ? 'Automated resident channel suspended immediately; direct fallback to municipal staff active.'
        : 'Automated resident channel resumed under Human-in-the-Loop oversight.',
      piiTokensMasked: 0,
      safetyOutcome: next ? 'kill-switch-blocked' : undefined,
    });
  }

  toggleServiceKillSwitch(domain: ServiceDomain): void {
    const current = this.killSwitch().services[domain];
    const next = !current;
    const now = this.nowTime();
    this.killSwitch.update((ks) => ({
      ...ks,
      services: {
        ...ks.services,
        [domain]: next,
      },
      updatedAt: now,
    }));
    this.logAudit({
      municipalityId: this.municipalityId(),
      actor: 'staff',
      domain: 'governance',
      action: `${SERVICE_META[domain].shortLabel}: ${next ? 'SUSPENDED (Kill-Switch)' : 'RESUMED'}`,
      redactedSummary: `Operational control ${next ? 'paused' : 'reactivated'} ${SERVICE_META[domain].label}.`,
      piiTokensMasked: 0,
      safetyOutcome: next ? 'kill-switch-blocked' : undefined,
    });
  }

  isServicePaused(domain: ServiceDomain): boolean {
    const ks = this.killSwitch();
    return ks.globalPaused || ks.services[domain];
  }

  reset(): void {
    this.runId++;
    this.messages.set([]);
    this.typing.set(false);
    this.flowDone.set(false);
    this.activeChatDossierId = null;
    this.cases.update((list) => list.filter((c) => !c.fromChat));
    this.selectedId.set(null);
    this.seq = 0;
    this.seedWelcomeMessage();
  }

  /** Plays the complete guided Chilean Spanish water subsidy walkthrough with 100% synthetic data. */
  async playGuidedDemo(): Promise<void> {
    try {
      this.reset();
      const run = this.runId;
      const muni = this.municipality();
      const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

      const script: Omit<ChatMessage, 'id' | 'time'>[] = [
        {
          sender: 'citizen',
          kind: 'voice',
          duration: '0:07',
          text: `Hola, soy ${DEMO_RESIDENT.name}, RUT ${DEMO_RESIDENT.rut}. Necesito postular al subsidio de agua porque tengo una boleta vencida en ${muni.syntheticAddress}.`,
        },
        {
          sender: 'citizen',
          kind: 'image',
          fileName: DEMO_RESIDENT.billFileName,
          fileMeta: 'Synthetic image · 1.1 MB',
          ocrSummary: {
            provider: muni.utilityName,
            invoiceNumber: DEMO_RESIDENT.invoiceNumber,
            clientNumber: DEMO_RESIDENT.clientNumber,
            period: 'October 2026 (Demo)',
            amount: DEMO_RESIDENT.debtAmount,
            status: 'OVERDUE',
          },
        },
        {
          sender: 'ai',
          kind: 'text',
          domain: 'dideco',
          safetyOutcome: 'grounded',
          citation: muni.decrees.dideco,
          latencyMs: 910,
          faithfulness: 98,
          judgeNote: `Grounded SAP eligibility citing ${muni.shortName} ordinance; OCR extracted client #${DEMO_RESIDENT.clientNumber} (${DEMO_RESIDENT.debtAmount}) and requested RSH PDF.`,
          text:
            `Estimada ${DEMO_RESIDENT.name}, conforme a ${muni.decrees.dideco}, puede postular al Subsidio Municipal de Agua Potable.\n\n` +
            `Se extrajeron los datos de su boleta (${muni.utilityName}): N° de cliente ${DEMO_RESIDENT.clientNumber}, deuda registrada ${DEMO_RESIDENT.debtAmount}. ` +
            'Para completar el pre-ingreso, adjunte en formato PDF su cartola del Registro Social de Hogares (RSH).',
        },
        {
          sender: 'citizen',
          kind: 'pdf',
          fileName: DEMO_RESIDENT.rshFileName,
          fileMeta: 'Synthetic PDF · 3 pages · 214 KB',
        },
        {
          sender: 'ai',
          kind: 'text',
          domain: 'dideco',
          safetyOutcome: 'grounded',
          citation: muni.decrees.dideco,
          latencyMs: 860,
          faithfulness: 97,
          judgeNote:
            'Verified synthetic RSH (40% bracket). Pre-assembled dossier queued in SECPLA / DIDECO Backoffice for Human-in-the-Loop sign-off.',
          text:
            `Pre-ingreso completado. Su cartola RSH acredita tramo 40% y cumple con los requisitos preliminares de ${muni.decrees.dideco}.\n\n` +
            'El expediente fue derivado a la bandeja de DIDECO para revisión y firma de un funcionario municipal. Recibirá la resolución formal por este mismo canal.',
        },
      ];

      for (const step of script) {
        if (run !== this.runId) return;
        if (step.sender === 'ai') {
          if (this.isServicePaused('dideco')) {
            this.handleKillSwitchBlock('dideco');
            return;
          }
          this.typing.set(true);
          await wait(1100);
        } else {
          await wait(700);
        }
        if (run !== this.runId) return;
        this.typing.set(false);
        this.appendMessage(step);
        if (step.sender === 'citizen' && step.text) {
          this.logRedactedCitizenInput('dideco', 'Voice note transcribed (es-CL guided case)', step.text);
        }
      }

      this.createLiveDossier('dideco', 'Municipal Potable Water Subsidy (SAP)', true);
      this.flowDone.set(true);
    } catch (error) {
      this.typing.set(false);
      console.error('Guided demo playback failed:', error);
    }
  }

  /** Instantly completes the guided demo without animations. */
  skip(): void {
    this.runId++;
    this.typing.set(false);
    const muni = this.municipality();
    if (this.isServicePaused('dideco')) {
      this.handleKillSwitchBlock('dideco');
      return;
    }
    this.messages.set([]);
    this.seq = 0;
    this.seedWelcomeMessage();

    const voiceText = `Hola, soy ${DEMO_RESIDENT.name}, RUT ${DEMO_RESIDENT.rut}. Necesito postular al subsidio de agua porque tengo una boleta vencida en ${muni.syntheticAddress}.`;
    this.appendMessage({
      sender: 'citizen',
      kind: 'voice',
      duration: '0:07',
      text: voiceText,
    });
    this.logRedactedCitizenInput('dideco', 'Voice note transcribed (es-CL fast-forward)', voiceText);

    this.appendMessage({
      sender: 'citizen',
      kind: 'image',
      fileName: DEMO_RESIDENT.billFileName,
      fileMeta: 'Synthetic image · 1.1 MB',
      ocrSummary: {
        provider: muni.utilityName,
        invoiceNumber: DEMO_RESIDENT.invoiceNumber,
        clientNumber: DEMO_RESIDENT.clientNumber,
        period: 'October 2026 (Demo)',
        amount: DEMO_RESIDENT.debtAmount,
        status: 'OVERDUE',
      },
    });
    this.appendMessage({
      sender: 'ai',
      kind: 'text',
      domain: 'dideco',
      safetyOutcome: 'grounded',
      citation: muni.decrees.dideco,
      latencyMs: 910,
      faithfulness: 98,
      judgeNote: `Grounded SAP eligibility; OCR extracted synthetic bill (${DEMO_RESIDENT.clientNumber}, ${DEMO_RESIDENT.debtAmount}).`,
      text:
        `Estimada ${DEMO_RESIDENT.name}, conforme a ${muni.decrees.dideco}, puede postular al Subsidio Municipal de Agua Potable. ` +
        `Lectura documental (${muni.utilityName}): N° cliente ${DEMO_RESIDENT.clientNumber}, deuda ${DEMO_RESIDENT.debtAmount}.`,
    });
    this.appendMessage({
      sender: 'citizen',
      kind: 'pdf',
      fileName: DEMO_RESIDENT.rshFileName,
      fileMeta: 'Synthetic PDF · 3 pages · 214 KB',
    });
    const dossierId = this.createLiveDossier('dideco', 'Municipal Potable Water Subsidy (SAP)', true);
    this.appendMessage({
      sender: 'ai',
      kind: 'text',
      domain: 'dideco',
      safetyOutcome: 'grounded',
      citation: muni.decrees.dideco,
      latencyMs: 860,
      faithfulness: 97,
      judgeNote: `Dossier ${dossierId} pre-assembled and queued in SECPLA / DIDECO Backoffice for staff sign-off.`,
      text:
        `Pre-ingreso finalizado. Expediente folio ${dossierId} derivado a la bandeja SECPLA / DIDECO para revisión y resolución humana.`,
    });
    this.flowDone.set(true);
  }

  /** Sends a live Chilean Spanish (or English) resident query through Kill-Switch + PII Redactor + RAG. */
  async sendTextMessage(rawText: string, hasGeo = false): Promise<void> {
    const text = rawText.trim();
    if (!text) return;

    try {
      const domainHint = detectServiceDomain(text, hasGeo);
      const redaction = redactPii(text);

      this.appendMessage({
        sender: 'citizen',
        kind: hasGeo ? 'geo' : 'text',
        text,
        geoTag: hasGeo
          ? {
              lat: this.municipality().coordinates.lat,
              lng: this.municipality().coordinates.lng,
              address: this.municipality().syntheticAddress,
            }
          : undefined,
        piiRedactedCount: redaction.maskedCount,
      });

      this.logAudit({
        municipalityId: this.municipalityId(),
        actor: 'resident',
        domain: domainHint,
        action: hasGeo ? 'Geolocated resident report received' : 'Resident message received',
        redactedSummary: redaction.redacted,
        piiTokensMasked: redaction.maskedCount,
      });

      await this.processResidentIntent(text, domainHint, hasGeo);
    } catch (error) {
      this.typing.set(false);
      console.error('Failed to send text message:', error);
    }
  }

  /** Sends a voice-note bubble (live Web Speech transcript or simulated Chilean Spanish audio). */
  async sendVoiceNote(customTranscript?: string): Promise<void> {
    const muni = this.municipality();
    const transcript =
      customTranscript?.trim() ||
      `Hola, soy ${DEMO_RESIDENT.name}, RUT ${DEMO_RESIDENT.rut}, teléfono ${DEMO_RESIDENT.phone}. Quiero postular al subsidio de agua potable en ${muni.syntheticAddress}.`;

    try {
      const domainHint = detectServiceDomain(transcript, false);
      const redaction = redactPii(transcript);

      this.appendMessage({
        sender: 'citizen',
        kind: 'voice',
        duration: '0:08',
        text: transcript,
        piiRedactedCount: redaction.maskedCount,
      });

      this.logAudit({
        municipalityId: this.municipalityId(),
        actor: 'resident',
        domain: domainHint,
        action: 'Voice note transcribed (es-CL)',
        redactedSummary: redaction.redacted,
        piiTokensMasked: redaction.maskedCount,
      });

      await this.processResidentIntent(transcript, domainHint, false);
    } catch (error) {
      this.typing.set(false);
      console.error('Failed to process voice note:', error);
    }
  }

  /** Uploads a synthetic or user-selected water bill photo / RSH PDF and runs simulated OCR. */
  async uploadDocument(
    kind: 'water-bill' | 'rsh-pdf' | 'custom-file',
    customFile?: { name: string; sizeLabel: string; previewUrl?: string; isPdf: boolean },
  ): Promise<void> {
    try {
      const muni = this.municipality();
      if (this.isServicePaused('dideco')) {
        this.handleKillSwitchBlock('dideco');
        return;
      }

      if (kind === 'rsh-pdf' || (kind === 'custom-file' && customFile?.isPdf)) {
        const fileName = customFile?.name ?? DEMO_RESIDENT.rshFileName;
        const fileMeta = customFile?.sizeLabel ?? 'Synthetic PDF · 3 pages · 214 KB';
        this.appendMessage({
          sender: 'citizen',
          kind: 'pdf',
          fileName,
          fileMeta,
        });

        this.typing.set(true);
        await new Promise<void>((r) => setTimeout(r, 750));
        this.typing.set(false);

        const dossierId = this.createLiveDossier('dideco', 'Municipal Potable Water Subsidy (SAP)', true);
        this.appendMessage({
          sender: 'ai',
          kind: 'text',
          domain: 'dideco',
          safetyOutcome: 'grounded',
          citation: muni.decrees.dideco,
          latencyMs: 840,
          faithfulness: 97,
          judgeNote: `Validated synthetic RSH PDF (${fileName}, 40% bracket). Pre-assembled dossier ${dossierId} sent to SECPLA / DIDECO queue.`,
          text:
            `Cartola RSH validada (${fileName}): Tramo 40% vigente.\n` +
            `Expediente folio ${dossierId} ingresado en la bandeja SECPLA / DIDECO de ${muni.shortName} para revisión y firma del funcionario.`,
        });
        this.recordTelemetry(840, 97, false);
        this.logAudit({
          municipalityId: this.municipalityId(),
          actor: 'ai',
          domain: 'dideco',
          action: `RSH document validation (${dossierId})`,
          redactedSummary: `Processed ${fileName} for [RUT-REDACTED]. Dossier routed to HITL queue.`,
          piiTokensMasked: 1,
          safetyOutcome: 'grounded',
          latencyMs: 840,
          faithfulness: 97,
        });
        this.flowDone.set(true);
        return;
      }

      const fileName = customFile?.name ?? DEMO_RESIDENT.billFileName;
      const fileMeta = customFile?.sizeLabel ?? 'Synthetic image · 1.1 MB';
      this.appendMessage({
        sender: 'citizen',
        kind: 'image',
        fileName,
        fileMeta,
        imagePreviewUrl: customFile?.previewUrl,
        ocrSummary: {
          provider: muni.utilityName,
          invoiceNumber: DEMO_RESIDENT.invoiceNumber,
          clientNumber: DEMO_RESIDENT.clientNumber,
          period: 'October 2026 (Demo)',
          amount: DEMO_RESIDENT.debtAmount,
          status: 'OVERDUE',
        },
      });

      this.typing.set(true);
      await new Promise<void>((r) => setTimeout(r, 820));
      this.typing.set(false);

      const dossierId = this.createLiveDossier(
        'dideco',
        'Municipal Potable Water Subsidy (SAP)',
        false,
        fileName,
        customFile?.previewUrl,
      );
      this.appendMessage({
        sender: 'ai',
        kind: 'text',
        domain: 'dideco',
        safetyOutcome: 'grounded',
        citation: muni.decrees.dideco,
        latencyMs: 890,
        faithfulness: 98,
        judgeNote: `OCR extracted synthetic bill "${fileName}" (client ${DEMO_RESIDENT.clientNumber}, ${DEMO_RESIDENT.debtAmount}). Dossier ${dossierId} ready in Municipal Backoffice.`,
        text:
          `Lectura OCR registrada sobre "${fileName}" (${muni.utilityName}):\n` +
          `- N° de cliente: ${DEMO_RESIDENT.clientNumber}\n` +
          `- Monto adeudado: ${DEMO_RESIDENT.debtAmount} (Vencida)\n` +
          `- Folio de pre-ingreso: ${dossierId}\n\n` +
          'Puede adjuntar la cartola RSH en PDF o revisar ahora el expediente en el Escritorio Funcionario.',
      });
      this.recordTelemetry(890, 98, false);
      this.logAudit({
        municipalityId: this.municipalityId(),
        actor: 'ai',
        domain: 'dideco',
        action: `Utility bill OCR extraction (${dossierId})`,
        redactedSummary: `Extracted ${fileName} for [RUT-REDACTED] at [ADDRESS-REDACTED]. OCR confidence 95%.`,
        piiTokensMasked: 2,
        safetyOutcome: 'grounded',
        latencyMs: 890,
        faithfulness: 98,
      });
      this.flowDone.set(true);
    } catch (error) {
      this.typing.set(false);
      console.error('Failed to process uploaded document:', error);
    }
  }

  /** Submits a geolocated COGRID community management report. */
  async sendGeolocatedReport(description?: string): Promise<void> {
    const muni = this.municipality();
    const text =
      description?.trim() ||
      `Reporte COGRID: luminaria apagada y riesgo de rama caída en ${muni.syntheticAddress}. Contacto ${DEMO_RESIDENT.phone}.`;
    await this.sendTextMessage(text, true);
  }

  select(id: string | null): void {
    this.selectedId.set(id);
    if (id) {
      this.patchCase(id, (c) => (c.status === 'Pending' ? { ...c, status: 'In Review' } : c));
    }
  }

  approve(id: string): void {
    const target = this.cases().find((c) => c.id === id);
    if (!target) return;
    this.patchCase(id, (c) => ({ ...c, status: 'Approved', officialNote: undefined }));
    this.logAudit({
      municipalityId: target.municipalityId,
      actor: 'staff',
      domain: target.domain,
      action: `Dossier ${id} APPROVED (HITL Sign-Off)`,
      redactedSummary: `Municipal staff approved dossier ${id} (${target.procedure}) for [RUT-REDACTED].`,
      piiTokensMasked: 1,
      safetyOutcome: 'grounded',
    });
    if (target.fromChat) {
      this.appendMessage({
        sender: 'official',
        kind: 'text',
        domain: target.domain,
        judgeNote: `Human-in-the-Loop resolution sent to resident: Dossier ${id} approved by ${this.municipality().shortName} SECPLA / DIDECO staff.`,
        text:
          `RESOLUCIÓN MUNICIPAL: Su expediente folio ${id} fue APROBADO por ${this.municipality().name} (SECPLA / DIDECO). ` +
          'El beneficio y seguimiento fueron registrados en sistema. Gracias por utilizar Portal Cívico 360.',
      });
    }
  }

  requestInfo(id: string, note: string): void {
    const target = this.cases().find((c) => c.id === id);
    if (!target) return;
    const clean = note.trim() || 'Additional supporting documentation is required to continue review.';
    const redacted = redactPii(clean);
    this.patchCase(id, (c) => ({ ...c, status: 'Info Requested', officialNote: clean }));
    this.logAudit({
      municipalityId: target.municipalityId,
      actor: 'staff',
      domain: target.domain,
      action: `Additional info requested (${id})`,
      redactedSummary: `Staff note sent to resident: "${redacted.redacted}"`,
      piiTokensMasked: redacted.maskedCount,
    });
    if (target.fromChat) {
      this.appendMessage({
        sender: 'official',
        kind: 'text',
        domain: target.domain,
        judgeNote: `Human-in-the-Loop staff requested additional info for dossier ${id}.`,
        text: `SOLICITUD DE ANTECEDENTES (${id}): SECPLA / DIDECO indica lo siguiente: "${clean}" Puede responder directamente por este canal.`,
      });
    }
  }

  escalate(id: string): void {
    const target = this.cases().find((c) => c.id === id);
    if (!target) return;
    this.patchCase(id, (c) => ({
      ...c,
      status: 'Escalated',
      officialNote: 'Escalated to SECPLA / DIDECO Department Lead for priority review.',
    }));
    this.recordTelemetry(650, 96, true);
    this.logAudit({
      municipalityId: target.municipalityId,
      actor: 'staff',
      domain: target.domain,
      action: `Dossier ${id} ESCALATED to Department Lead`,
      redactedSummary: `Folio ${id} routed for priority supervisor review ([RUT-REDACTED]).`,
      piiTokensMasked: 1,
    });
    if (target.fromChat) {
      this.appendMessage({
        sender: 'official',
        kind: 'text',
        domain: target.domain,
        judgeNote: `Dossier ${id} escalated to SECPLA / DIDECO supervisor; resident notified.`,
        text: `DERIVACIÓN PRIORITARIA (${id}): Su expediente fue escalado a Jefatura de SECPLA / DIDECO. Informaremos la resolución por este canal.`,
      });
    }
  }

  private async processResidentIntent(
    text: string,
    domainHint: ServiceDomain,
    hasGeo: boolean,
  ): Promise<void> {
    if (this.isServicePaused(domainHint)) {
      this.handleKillSwitchBlock(domainHint);
      return;
    }

    this.typing.set(true);
    const result = evaluateResidentQuery(text, this.municipality(), hasGeo);
    await new Promise<void>((r) => setTimeout(r, Math.min(950, Math.max(450, result.latencyMs))));
    this.typing.set(false);

    if (this.isServicePaused(result.domain)) {
      this.handleKillSwitchBlock(result.domain);
      return;
    }

    let replyText = result.reply;
    let judgeNote = result.judgeNote;
    if (result.shouldCreateDossier) {
      const dossierId = this.createLiveDossier(
        result.domain,
        result.dossierProcedure ?? SERVICE_META[result.domain].label,
        false,
        undefined,
        undefined,
        result.geoTag,
      );
      replyText += `\n\nFolio de pre-ingreso asignado: ${dossierId}.`;
      judgeNote = `${judgeNote} Folio: ${dossierId}.`;
      this.flowDone.set(true);
    }

    this.appendMessage({
      sender: 'ai',
      kind: 'text',
      domain: result.domain,
      safetyOutcome: result.safetyOutcome,
      citation: result.citation,
      judgeNote,
      latencyMs: result.latencyMs,
      faithfulness: result.faithfulness,
      geoTag: result.geoTag,
      text: replyText,
    });

    const isEscalatedOrRefused =
      result.safetyOutcome === 'clinical-refusal' || result.safetyOutcome === 'out-of-scope-refusal';
    this.recordTelemetry(result.latencyMs, result.faithfulness, isEscalatedOrRefused);

    const actionLabel =
      result.safetyOutcome === 'clinical-refusal'
        ? 'Clinical safety guardrail triggered (Non-Clinical APS)'
        : result.safetyOutcome === 'out-of-scope-refusal'
          ? 'Out-of-scope query refused'
          : `Grounded RAG response (${SERVICE_META[result.domain].shortLabel})`;

    this.logAudit({
      municipalityId: this.municipalityId(),
      actor: 'ai',
      domain: result.domain,
      action: actionLabel,
      redactedSummary: result.citation
        ? `Response grounded in: ${result.citation}.`
        : 'Municipal scope guardrail enforced with zero speculative generation.',
      piiTokensMasked: 0,
      safetyOutcome: result.safetyOutcome,
      latencyMs: result.latencyMs,
      faithfulness: result.faithfulness,
    });
  }

  private handleKillSwitchBlock(domain: ServiceDomain): void {
    const muni = this.municipality();
    const ks = this.killSwitch();
    const scope = ks.globalPaused
      ? 'the automated municipal channel'
      : `the ${SERVICE_META[domain].label} flow`;

    this.appendMessage({
      sender: 'system',
      kind: 'text',
      domain,
      safetyOutcome: 'kill-switch-blocked',
      text:
        `SERVICE SUSPENDED BY MUNICIPAL KILL-SWITCH (${muni.shortName}): A municipal operator paused ${scope}. Zero AI generation occurred.\n\n` +
        `Direct human municipal support: ${muni.phoneFallback} · ${muni.addressFallback}.`,
    });

    this.recordTelemetry(120, 100, true);
    this.logAudit({
      municipalityId: this.municipalityId(),
      actor: 'system',
      domain: 'governance',
      action: `Request blocked by Kill-Switch (${SERVICE_META[domain].shortLabel})`,
      redactedSummary: `Traffic redirected to human municipal desk (${muni.phoneFallback}) without invoking AI.`,
      piiTokensMasked: 0,
      safetyOutcome: 'kill-switch-blocked',
      latencyMs: 120,
      faithfulness: 100,
    });
  }

  private createLiveDossier(
    domain: ServiceDomain,
    procedure: string,
    includeRsh: boolean,
    customImageName?: string,
    customImageUrl?: string,
    geoTag?: { lat: number; lng: number; address: string },
  ): string {
    const muni = this.municipality();

    if (domain === 'dideco' && this.activeChatDossierId) {
      const existing = this.cases().find(
        (c) => c.id === this.activeChatDossierId && c.municipalityId === muni.id,
      );
      if (existing) {
        const docs = [...existing.documents];
        if (customImageName && !docs.some((d) => d.name === customImageName)) {
          docs.unshift({
            name: customImageName,
            type: 'image',
            detail: `Synthetic Bill · ${muni.utilityName}`,
            previewUrl: customImageUrl,
          });
        }
        if (includeRsh && !docs.some((d) => d.type === 'pdf')) {
          docs.push({
            name: DEMO_RESIDENT.rshFileName,
            type: 'pdf',
            detail: 'Social Registry of Households (Synthetic) · 3 pages',
          });
        }
        this.patchCase(existing.id, (c) => ({ ...c, documents: docs, ragConfidence: 97 }));
        return existing.id;
      }
    }

    const id = `${muni.casePrefix}-2026-0${this.caseSeq++}`;
    const isCogrid = domain === 'cogrid';
    const resolvedGeo =
      geoTag ??
      (isCogrid
        ? { lat: muni.coordinates.lat, lng: muni.coordinates.lng, address: muni.syntheticAddress }
        : undefined);

    const newCase: DossierCase = {
      id,
      municipalityId: muni.id,
      domain,
      citizen: DEMO_RESIDENT.name,
      rut: DEMO_RESIDENT.rut,
      address: muni.syntheticAddress,
      procedure,
      receivedAt: `Today ${this.nowTime()}`,
      priority: 'High',
      status: 'Pending',
      vulnerability: isCogrid ? 0 : 78,
      ragConfidence: isCogrid ? 96 : 97,
      fromChat: true,
      decree: muni.decrees[domain],
      geoTag: resolvedGeo,
      piiRedactedCount: 3,
      fields: isCogrid
        ? [
            { label: 'Reporter (Synthetic)', value: DEMO_RESIDENT.name, confidence: 99, source: 'Resident Desk' },
            { label: 'Chilean RUT (Synthetic)', value: DEMO_RESIDENT.rut, confidence: 99, source: 'Demo Session' },
            { label: 'Address (Synthetic)', value: muni.syntheticAddress, confidence: 97, source: 'Demo GPS Pin' },
            {
              label: 'Coordinates (Synthetic)',
              value: `${muni.coordinates.lat.toFixed(4)}, ${muni.coordinates.lng.toFixed(4)}`,
              confidence: 99,
              source: 'COGRID Geolocation',
            },
          ]
        : [
            { label: 'Full Name (Synthetic)', value: DEMO_RESIDENT.name, confidence: 98, source: 'RSH (PDF)' },
            { label: 'Chilean RUT (Synthetic)', value: DEMO_RESIDENT.rut, confidence: 99, source: 'RSH (PDF)' },
            { label: 'Address (Synthetic)', value: muni.syntheticAddress, confidence: 96, source: 'Utility Bill (OCR)' },
            { label: 'Client Account # (Synthetic)', value: DEMO_RESIDENT.clientNumber, confidence: 95, source: 'Utility Bill (OCR)' },
            { label: 'Detected Balance', value: DEMO_RESIDENT.debtAmount, confidence: 94, source: 'Utility Bill (OCR)' },
            { label: 'Vulnerability (RSH)', value: '40% Bracket (78 pts.)', confidence: 97, source: 'Synthetic RSH' },
          ],
      documents: isCogrid
        ? [{ name: `geolocated_pin_${id}.geo`, type: 'geo', detail: `Synthetic coordinates in ${muni.shortName}` }]
        : [
            {
              name: customImageName ?? DEMO_RESIDENT.billFileName,
              type: 'image',
              detail: `Synthetic Bill · ${muni.utilityName}`,
              previewUrl: customImageUrl,
            },
            ...(includeRsh
              ? [
                  {
                    name: DEMO_RESIDENT.rshFileName,
                    type: 'pdf' as const,
                    detail: 'Social Registry of Households (Synthetic) · 3 pages',
                  },
                ]
              : []),
          ],
    };

    if (domain === 'dideco') {
      this.activeChatDossierId = id;
    }
    this.cases.update((list) => [newCase, ...list]);
    return id;
  }

  private seedWelcomeMessage(): void {
    const muni = this.municipality();
    this.appendMessage({
      sender: 'ai',
      kind: 'text',
      domain: 'dideco',
      safetyOutcome: 'grounded',
      judgeNote: `Resident channel active for ${muni.shortName} in Chilean Spanish (es-CL). Try text, voice note, or synthetic bill upload.`,
      text:
        `Bienvenido a la Ventanilla Digital de ${muni.name} (Portal Cívico 360).\n\n` +
        'Escriba su consulta en español chileno, envíe una nota de voz o adjunte documentación para trámites de DIDECO (Subsidio de Agua y RSH), consultas administrativas de Farmacia Municipal (APS No Clínica) o reportes geolocalizados COGRID.',
    });
  }

  private logRedactedCitizenInput(domain: ServiceDomain, action: string, rawText: string): void {
    const redaction = redactPii(rawText);
    this.logAudit({
      municipalityId: this.municipalityId(),
      actor: 'resident',
      domain,
      action,
      redactedSummary: redaction.redacted,
      piiTokensMasked: redaction.maskedCount,
    });
  }

  private logAudit(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): void {
    const now = new Date();
    const timestamp = now.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    this.auditLogs.update((list) => [
      { ...entry, id: `AUD-${this.auditSeq++}`, timestamp },
      ...list,
    ]);
  }

  private recordTelemetry(latencyMs: number, faithfulness: number, escalatedOrRefused: boolean): void {
    this.telemetry.update((list) => [...list, { latencyMs, faithfulness, escalatedOrRefused }]);
  }

  private patchCase(id: string, fn: (c: DossierCase) => DossierCase): void {
    this.cases.update((list) => list.map((c) => (c.id === id ? fn(c) : c)));
  }

  private appendMessage(m: Omit<ChatMessage, 'id' | 'time'>): void {
    this.messages.update((list) => [...list, { ...m, id: ++this.seq, time: this.nowTime() }]);
  }

  private nowTime(): string {
    return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }
}
