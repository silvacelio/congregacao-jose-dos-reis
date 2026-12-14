import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Download,
  FileText,
  History,
  ListChecks,
  Plus,
  Printer,
  Save,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import {
  CircuitVisitReport,
  S61ChecklistMap,
  S61DetailsMap,
  S61QuestionAnswer,
  S61QuestionsMap,
  SecretaryTableRowEntry,
} from '../types';
import {
  buildCircuitVisitPlainText,
  downloadCircuitVisitTxt,
  formatStatDisplay,
  formatVisitDateBr,
  formatVisitPeriodLabel,
  generateCircuitVisitPdf,
  hasS61ChecklistData,
  hasS61QuestionsData,
  hasSecretaryTableData,
  S61_CHECKLIST_SECTIONS,
  S61_QUESTIONS_LIST,
  SECRETARY_TABLE_14_ROWS,
} from '../utils/circuitVisitPdf';

export type CircuitVisitSavePayload = Omit<
  CircuitVisitReport,
  'createdBy' | 'updatedBy' | 'createdAt' | 'updatedAt'
> & {
  isNew: boolean;
};

interface CircuitVisitReportTabProps {
  visits: CircuitVisitReport[];
  onSaveVisit: (payload: CircuitVisitSavePayload) => Promise<CircuitVisitReport | void>;
  onDeleteVisit: (visitId: string) => Promise<void>;
}

interface FormState {
  visitId: string | null;
  visitDate: string;
  periodLabel: string;
  periodLabelTouched: boolean;
  circuitOverseerName: string;
  congregationName: string;
  generalNotes: string;
  midweekAttendance: string;
  weekendAttendance: string;
  avgPublishers: string;
  avgRegularPioneers: string;
  avgAuxiliaryPioneers: string;
  totalPublishers: string;
  totalRegularPioneers: string;
  totalAuxiliaryPioneers: string;
  positivePoints: string;
  suggestionsReceived: string;
  followUpsNeeded: string;
  secretaryTable: Record<string, { count: string; names: string }>;
  s61Checklist: S61ChecklistMap;
  s61Details: S61DetailsMap;
  s61Questions: S61QuestionsMap;
}

const DEFAULT_CONGREGATION = 'Congregação José dos Reis';

function buildEmptySecretaryTableMap(): Record<string, { count: string; names: string }> {
  const map: Record<string, { count: string; names: string }> = {};
  for (const row of SECRETARY_TABLE_14_ROWS) {
    map[row.key] = { count: '', names: '' };
  }
  return map;
}

function hydrateSecretaryTableMap(
  entries?: SecretaryTableRowEntry[]
): Record<string, { count: string; names: string }> {
  const map = buildEmptySecretaryTableMap();
  if (!Array.isArray(entries)) return map;
  for (const entry of entries) {
    if (entry && typeof entry.key === 'string' && map[entry.key]) {
      map[entry.key] = {
        count: entry.count || '',
        names: entry.names || '',
      };
    }
  }
  return map;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createEmptyForm(): FormState {
  const today = getTodayIso();
  return {
    visitId: null,
    visitDate: today,
    periodLabel: formatVisitPeriodLabel(today),
    periodLabelTouched: false,
    circuitOverseerName: '',
    congregationName: DEFAULT_CONGREGATION,
    generalNotes: '',
    midweekAttendance: '',
    weekendAttendance: '',
    avgPublishers: '',
    avgRegularPioneers: '',
    avgAuxiliaryPioneers: '',
    totalPublishers: '',
    totalRegularPioneers: '',
    totalAuxiliaryPioneers: '',
    positivePoints: '',
    suggestionsReceived: '',
    followUpsNeeded: '',
    secretaryTable: buildEmptySecretaryTableMap(),
    s61Checklist: {},
    s61Details: {},
    s61Questions: {},
  };
}

function visitToForm(visit: CircuitVisitReport): FormState {
  const toStr = (n?: number) => (n === undefined || n === null || Number.isNaN(n) ? '' : String(n));
  return {
    visitId: visit.visitId,
    visitDate: visit.visitDate,
    periodLabel: visit.periodLabel || formatVisitPeriodLabel(visit.visitDate),
    periodLabelTouched: true,
    circuitOverseerName: visit.circuitOverseerName || '',
    congregationName: visit.congregationName || DEFAULT_CONGREGATION,
    generalNotes: visit.generalNotes || '',
    midweekAttendance: toStr(visit.midweekAttendance),
    weekendAttendance: toStr(visit.weekendAttendance),
    avgPublishers: toStr(visit.avgPublishers),
    avgRegularPioneers: toStr(visit.avgRegularPioneers),
    avgAuxiliaryPioneers: toStr(visit.avgAuxiliaryPioneers),
    totalPublishers: toStr(visit.totalPublishers),
    totalRegularPioneers: toStr(visit.totalRegularPioneers),
    totalAuxiliaryPioneers: toStr(visit.totalAuxiliaryPioneers),
    positivePoints: visit.positivePoints || '',
    suggestionsReceived: visit.suggestionsReceived || '',
    followUpsNeeded: visit.followUpsNeeded || '',
    secretaryTable: hydrateSecretaryTableMap(visit.secretaryTable),
    s61Checklist: visit.s61Checklist ? { ...visit.s61Checklist } : {},
    s61Details: visit.s61Details ? { ...visit.s61Details } : {},
    s61Questions: visit.s61Questions ? { ...visit.s61Questions } : {},
  };
}

function parseOptionalStat(raw: string): number | undefined {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned) return undefined;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return Math.min(50000, Math.round(num * 100) / 100);
}

function buildSafeVisitId(visitDate: string): string {
  const safeDate = (visitDate || getTodayIso()).replace(/[^0-9-]/g, '').slice(0, 12);
  const suffix = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 5) || '001';
  return `visita_${safeDate}_${suffix}`.slice(0, 64);
}

export const CircuitVisitReportTab: React.FC<CircuitVisitReportTabProps> = ({
  visits,
  onSaveVisit,
  onDeleteVisit,
}) => {
  const sortedVisits = useMemo(
    () => [...visits].sort((a, b) => (b.visitDate || '').localeCompare(a.visitDate || '')),
    [visits]
  );

  const [form, setForm] = useState<FormState>(() =>
    sortedVisits[0] ? visitToForm(sortedVisits[0]) : createEmptyForm()
  );
  const [hasInitializedSelection, setHasInitializedSelection] = useState(sortedVisits.length > 0);
  const [historySearch, setHistorySearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [showSecTableSection, setShowSecTableSection] = useState(true);
  const [showS61ChecklistSection, setShowS61ChecklistSection] = useState(true);
  const [showS61QuestionsSection, setShowS61QuestionsSection] = useState(true);

  // When visits arrive asynchronously after mount and user hasn't started editing, select latest visit
  useEffect(() => {
    if (!hasInitializedSelection && sortedVisits.length > 0 && !form.visitId && !form.circuitOverseerName) {
      setForm(visitToForm(sortedVisits[0]));
      setHasInitializedSelection(true);
    }
  }, [hasInitializedSelection, sortedVisits, form.visitId, form.circuitOverseerName]);

  useEffect(() => {
    const cleanupPrint = () => {
      document.body.classList.remove('printing-circuit-report');
    };
    window.addEventListener('afterprint', cleanupPrint);
    return () => {
      window.removeEventListener('afterprint', cleanupPrint);
      cleanupPrint();
    };
  }, []);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return sortedVisits;
    return sortedVisits.filter(
      (v) =>
        (v.periodLabel || '').toLowerCase().includes(q) ||
        (v.circuitOverseerName || '').toLowerCase().includes(q) ||
        formatVisitDateBr(v.visitDate).includes(q) ||
        (v.congregationName || '').toLowerCase().includes(q)
    );
  }, [sortedVisits, historySearch]);

  const handleStartNewVisit = () => {
    setForm(createEmptyForm());
    setHasInitializedSelection(true);
    setConfirmDeleteId(null);
    setFormError(null);
  };

  const handleSelectVisit = (visit: CircuitVisitReport) => {
    setForm(visitToForm(visit));
    setHasInitializedSelection(true);
    setConfirmDeleteId(null);
    setFormError(null);
  };

  const handleDateChange = (nextDate: string) => {
    setForm((prev) => ({
      ...prev,
      visitDate: nextDate,
      periodLabel: prev.periodLabelTouched
        ? prev.periodLabel
        : formatVisitPeriodLabel(nextDate),
    }));
  };

  const buildReportSnapshot = (): CircuitVisitReport => {
    const visitDate = (form.visitDate || getTodayIso()).slice(0, 20);
    const computedPeriod = formatVisitPeriodLabel(visitDate);
    const periodLabel = (form.periodLabel.trim() || computedPeriod).slice(0, 60);
    const congregationName = (form.congregationName.trim() || DEFAULT_CONGREGATION).slice(0, 140);

    const report: CircuitVisitReport = {
      visitId: form.visitId || buildSafeVisitId(visitDate),
      visitDate,
      periodLabel: periodLabel.length >= 3 ? periodLabel : 'Visita Registrada',
      circuitOverseerName: form.circuitOverseerName.trim().slice(0, 120),
      congregationName: congregationName.length >= 2 ? congregationName : DEFAULT_CONGREGATION,
      generalNotes: form.generalNotes.trim().slice(0, 4000),
      positivePoints: form.positivePoints.trim().slice(0, 4000),
      suggestionsReceived: form.suggestionsReceived.trim().slice(0, 4000),
      followUpsNeeded: form.followUpsNeeded.trim().slice(0, 4000),
      createdBy: '',
      updatedBy: '',
    };

    const midweek = parseOptionalStat(form.midweekAttendance);
    const weekend = parseOptionalStat(form.weekendAttendance);
    const avgPub = parseOptionalStat(form.avgPublishers);
    const avgReg = parseOptionalStat(form.avgRegularPioneers);
    const avgAux = parseOptionalStat(form.avgAuxiliaryPioneers);
    const totPub = parseOptionalStat(form.totalPublishers);
    const totReg = parseOptionalStat(form.totalRegularPioneers);
    const totAux = parseOptionalStat(form.totalAuxiliaryPioneers);

    if (midweek !== undefined) report.midweekAttendance = midweek;
    if (weekend !== undefined) report.weekendAttendance = weekend;
    if (avgPub !== undefined) report.avgPublishers = avgPub;
    if (avgReg !== undefined) report.avgRegularPioneers = avgReg;
    if (avgAux !== undefined) report.avgAuxiliaryPioneers = avgAux;
    if (totPub !== undefined) report.totalPublishers = totPub;
    if (totReg !== undefined) report.totalRegularPioneers = totReg;
    if (totAux !== undefined) report.totalAuxiliaryPioneers = totAux;

    const secRows: SecretaryTableRowEntry[] = [];
    for (const def of SECRETARY_TABLE_14_ROWS) {
      const entry = form.secretaryTable[def.key];
      const count = (entry?.count || '').trim().slice(0, 40);
      const names = (entry?.names || '').trim().slice(0, 1000);
      if (count || names) {
        secRows.push({ key: def.key, count, names });
      }
    }
    if (secRows.length > 0) {
      report.secretaryTable = secRows;
    }

    const cleanChecklist: S61ChecklistMap = {};
    for (const [k, v] of Object.entries(form.s61Checklist)) {
      if (v === true) cleanChecklist[k] = true;
    }
    if (Object.keys(cleanChecklist).length > 0) {
      report.s61Checklist = cleanChecklist;
    }

    const cleanDetails: S61DetailsMap = {};
    for (const [k, v] of Object.entries(form.s61Details)) {
      const trimmed = (v || '').trim().slice(0, 1200);
      if (trimmed) cleanDetails[k] = trimmed;
    }
    if (Object.keys(cleanDetails).length > 0) {
      report.s61Details = cleanDetails;
    }

    const cleanQuestions: S61QuestionsMap = {};
    for (const [k, v] of Object.entries(form.s61Questions)) {
      if (v === 'S' || v === 'N' || v === 'NA') {
        cleanQuestions[k] = v;
      }
    }
    if (Object.keys(cleanQuestions).length > 0) {
      report.s61Questions = cleanQuestions;
    }

    return report;
  };

  const handleSaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.visitDate || form.visitDate.trim().length < 8) {
      setFormError('Informe a Data da Visita para salvar no histórico.');
      return;
    }
    if (form.congregationName.trim().length < 2) {
      setFormError('Informe o nome da Congregação.');
      return;
    }

    const isNew = !form.visitId;
    const snapshot = buildReportSnapshot();
    const { createdBy: _c, updatedBy: _u, createdAt: _ca, updatedAt: _ua, ...payload } = snapshot;
    void _c;
    void _u;
    void _ca;
    void _ua;

    setSaving(true);
    try {
      const saved = await onSaveVisit({
        ...payload,
        isNew,
      });
      if (saved) {
        setForm(visitToForm(saved));
      } else {
        setForm((prev) => ({
          ...prev,
          visitId: payload.visitId,
          periodLabel: payload.periodLabel,
          congregationName: payload.congregationName,
        }));
      }
      setHasInitializedSelection(true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirmed = async (visitId: string) => {
    setDeletingId(visitId);
    try {
      await onDeleteVisit(visitId);
      setConfirmDeleteId(null);
      if (form.visitId === visitId) {
        const remaining = sortedVisits.filter((v) => v.visitId !== visitId);
        setForm(remaining[0] ? visitToForm(remaining[0]) : createEmptyForm());
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handlePrintReport = () => {
    document.body.classList.add('printing-circuit-report');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-circuit-report');
    }, 800);
  };

  const previewReport = useMemo(() => buildReportSnapshot(), [form]);

  const inputClass =
    'w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0e6ba8]/40 focus:border-[#0e6ba8]';
  const textareaClass =
    'w-full min-h-[92px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0e6ba8]/40 focus:border-[#0e6ba8] resize-y';
  const labelClass = 'block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5';

  return (
    <div className="space-y-6">
      {/* Module Header & Primary Actions */}
      <section className="rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#0e6ba8]/10 dark:bg-[#3898d4]/15 flex items-center justify-center text-[#0e6ba8] dark:text-[#58b4ec] shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
                Relatório da Visita do Superintendente de Circuito
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                Registre estatísticas, observações e mantenha o histórico editável das visitas
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleStartNewVisit}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Visita</span>
            </button>

            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1b7f6e] hover:bg-[#166658] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Gerar Relatório da Visita</span>
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* History Column (Top on Mobile, Left Sidebar on Desktop) */}
        <aside className="lg:col-span-4 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#0e6ba8] dark:text-[#58b4ec]" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Histórico de Visitas ({sortedVisits.length})
              </h2>
            </div>
            {form.visitId && (
              <span className="text-xs font-medium text-[#1b7f6e] dark:text-[#38b29d]">
                Editando registro
              </span>
            )}
          </div>

          {sortedVisits.length > 2 && (
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Buscar por mês, ano ou nome..."
                className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
              />
            </div>
          )}

          {sortedVisits.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Nenhuma visita salva no histórico
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Preencha os dados ao lado e clique em Salvar Visita para registrar visitas como
                Novembro 2026 ou Maio 2027.
              </p>
            </div>
          ) : filteredHistory.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
              Nenhuma visita encontrada para "{historySearch}".
            </p>
          ) : (
            <ul className="divide-y divide-slate-200/80 dark:divide-slate-800">
              {filteredHistory.map((visit) => {
                const isSelected = form.visitId === visit.visitId;
                const isConfirming = confirmDeleteId === visit.visitId;
                return (
                  <li key={visit.visitId} className="py-2.5 first:pt-0 last:pb-0">
                    <div
                      className={`rounded-xl p-3 transition-colors border ${
                        isSelected
                          ? 'bg-[#0e6ba8]/8 dark:bg-[#3898d4]/15 border-[#0e6ba8]/40 dark:border-[#3898d4]/50'
                          : 'bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectVisit(visit)}
                          className="text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-[#16a34a] dark:text-emerald-400 shrink-0" />
                            <span className="truncate">
                              {visit.periodLabel || formatVisitPeriodLabel(visit.visitDate)}
                            </span>
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-mono-num">
                            {formatVisitDateBr(visit.visitDate)}
                            {visit.circuitOverseerName
                              ? ` · ${visit.circuitOverseerName}`
                              : ''}
                          </p>
                        </button>

                        {!isConfirming ? (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(visit.visitId)}
                            aria-label={`Remover visita ${visit.periodLabel}`}
                            className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={deletingId === visit.visitId}
                              onClick={() => handleDeleteConfirmed(visit.visitId)}
                              className="min-h-[32px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                            >
                              {deletingId === visit.visitId ? '...' : 'Excluir'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[32px] px-2 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-medium cursor-pointer"
                            >
                              Não
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* Editable Form Column */}
        <form onSubmit={handleSaveSubmit} className="lg:col-span-8 space-y-6">
          {formError && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm font-medium text-rose-800 dark:text-rose-200"
            >
              {formError}
            </div>
          )}

          {/* Section 1: DADOS DA VISITA */}
          <section className="rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="border-b border-slate-200/80 dark:border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#0e6ba8] dark:text-[#58b4ec]" />
                <span>Dados da Visita</span>
              </h2>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 font-mono-num">
                {formatVisitDateBr(form.visitDate)} · {form.periodLabel || formatVisitPeriodLabel(form.visitDate)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cv-visit-date" className={labelClass}>
                  Data da Visita
                </label>
                <input
                  id="cv-visit-date"
                  type="date"
                  required
                  value={form.visitDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className={`${inputClass} font-mono-num`}
                />
              </div>

              <div>
                <label htmlFor="cv-period-label" className={labelClass}>
                  Identificação no Histórico (Mês / Ano)
                </label>
                <input
                  id="cv-period-label"
                  type="text"
                  maxLength={60}
                  value={form.periodLabel}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      periodLabel: e.target.value,
                      periodLabelTouched: true,
                    }))
                  }
                  placeholder="Ex.: Novembro 2026"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="cv-overseer" className={labelClass}>
                  Nome do Superintendente de Circuito
                </label>
                <input
                  id="cv-overseer"
                  type="text"
                  maxLength={120}
                  value={form.circuitOverseerName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, circuitOverseerName: e.target.value }))
                  }
                  placeholder="Digite o nome do Superintendente..."
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="cv-congregation" className={labelClass}>
                  Congregação
                </label>
                <input
                  id="cv-congregation"
                  type="text"
                  required
                  maxLength={140}
                  value={form.congregationName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, congregationName: e.target.value }))
                  }
                  placeholder={DEFAULT_CONGREGATION}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="cv-general-notes" className={labelClass}>
                Observações Gerais
              </label>
              <textarea
                id="cv-general-notes"
                maxLength={4000}
                value={form.generalNotes}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, generalNotes: e.target.value }))
                }
                placeholder="Anotações gerais sobre a semana da visita, programação especial ou destaques..."
                className={textareaClass}
              />
            </div>
          </section>

          {/* Section 2: ESTATÍSTICAS DA VISITA */}
          <section className="rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-5">
            <div className="border-b border-slate-200/80 dark:border-slate-800 pb-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Estatísticas da Visita
              </h2>
            </div>

            {/* Assistência às Reuniões */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0e6ba8] dark:text-[#58b4ec]">
                Assistência às Reuniões
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cv-midweek" className={labelClass}>
                    Reunião do Meio de Semana
                  </label>
                  <input
                    id="cv-midweek"
                    type="number"
                    min={0}
                    max={50000}
                    step={1}
                    inputMode="numeric"
                    value={form.midweekAttendance}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, midweekAttendance: e.target.value }))
                    }
                    placeholder="0"
                    className={`${inputClass} font-mono-num`}
                  />
                </div>

                <div>
                  <label htmlFor="cv-weekend" className={labelClass}>
                    Reunião Pública e Estudo de A Sentinela
                  </label>
                  <input
                    id="cv-weekend"
                    type="number"
                    min={0}
                    max={50000}
                    step={1}
                    inputMode="numeric"
                    value={form.weekendAttendance}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, weekendAttendance: e.target.value }))
                    }
                    placeholder="0"
                    className={`${inputClass} font-mono-num`}
                  />
                </div>
              </div>
            </div>

            {/* Médias */}
            <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0e6ba8] dark:text-[#58b4ec]">
                Médias da Congregação
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="cv-avg-pub" className={labelClass}>
                    Média de Publicadores
                  </label>
                  <input
                    id="cv-avg-pub"
                    type="number"
                    min={0}
                    max={50000}
                    step="0.1"
                    inputMode="decimal"
                    value={form.avgPublishers}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, avgPublishers: e.target.value }))
                    }
                    placeholder="0"
                    className={`${inputClass} font-mono-num`}
                  />
                </div>

                <div>
                  <label htmlFor="cv-avg-reg" className={labelClass}>
                    Média de Pioneiros Regulares
                  </label>
                  <input
                    id="cv-avg-reg"
                    type="number"
                    min={0}
                    max={50000}
                    step="0.1"
                    inputMode="decimal"
                    value={form.avgRegularPioneers}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, avgRegularPioneers: e.target.value }))
                    }
                    placeholder="0"
                    className={`${inputClass} font-mono-num`}
                  />
                </div>

                <div>
                  <label htmlFor="cv-avg-aux" className={labelClass}>
                    Média de Pioneiros Auxiliares
                  </label>
                  <input
                    id="cv-avg-aux"
                    type="number"
                    min={0}
                    max={50000}
                    step="0.1"
                    inputMode="decimal"
                    value={form.avgAuxiliaryPioneers}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, avgAuxiliaryPioneers: e.target.value }))
                    }
                    placeholder="0"
                    className={`${inputClass} font-mono-num`}
                  />
                </div>
              </div>
            </div>

            {/* Números Totais */}
            <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0e6ba8] dark:text-[#58b4ec]">
                Números Totais
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="cv-tot-pub" className={labelClass}>
                    Número Total de Publicadores
                  </label>
                  <input
                    id="cv-tot-pub"
                    type="number"
                    min={0}
                    max={50000}
                    step={1}
                    inputMode="numeric"
                    value={form.totalPublishers}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, totalPublishers: e.target.value }))
                    }
                    placeholder="0"
                    className={`${inputClass} font-mono-num`}
                  />
                </div>

                <div>
                  <label htmlFor="cv-tot-reg" className={labelClass}>
                    Número Total de Pioneiros Regulares
                  </label>
                  <input
                    id="cv-tot-reg"
                    type="number"
                    min={0}
                    max={50000}
                    step={1}
                    inputMode="numeric"
                    value={form.totalRegularPioneers}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, totalRegularPioneers: e.target.value }))
                    }
                    placeholder="0"
                    className={`${inputClass} font-mono-num`}
                  />
                </div>

                <div>
                  <label htmlFor="cv-tot-aux" className={labelClass}>
                    Número Total de Pioneiros Auxiliares
                  </label>
                  <input
                    id="cv-tot-aux"
                    type="number"
                    min={0}
                    max={50000}
                    step={1}
                    inputMode="numeric"
                    value={form.totalAuxiliaryPioneers}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, totalAuxiliaryPioneers: e.target.value }))
                    }
                    placeholder="0"
                    className={`${inputClass} font-mono-num`}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: COMENTÁRIOS E OBSERVAÇÕES */}
          <section className="rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="border-b border-slate-200/80 dark:border-slate-800 pb-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Comentários e Observações
              </h2>
            </div>

            <div>
              <label htmlFor="cv-positive" className={labelClass}>
                Pontos Positivos
              </label>
              <textarea
                id="cv-positive"
                maxLength={4000}
                value={form.positivePoints}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, positivePoints: e.target.value }))
                }
                placeholder="Elogios, avanços observados na congregação e pontos fortes..."
                className={textareaClass}
              />
            </div>

            <div>
              <label htmlFor="cv-suggestions" className={labelClass}>
                Sugestões Recebidas
              </label>
              <textarea
                id="cv-suggestions"
                maxLength={4000}
                value={form.suggestionsReceived}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, suggestionsReceived: e.target.value }))
                }
                placeholder="Recomendações práticas e orientações deixadas pelo Superintendente..."
                className={textareaClass}
              />
            </div>

            <div>
              <label htmlFor="cv-followups" className={labelClass}>
                Acompanhamentos Necessários
              </label>
              <textarea
                id="cv-followups"
                maxLength={4000}
                value={form.followUpsNeeded}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, followUpsNeeded: e.target.value }))
                }
                placeholder="Ações futuras, metas de acompanhamento e pontos a revisar na próxima visita..."
                className={textareaClass}
              />
            </div>
          </section>

          {/* Section 4: QUADRO 14 DO SECRETÁRIO */}
          <section className="rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <button
              type="button"
              onClick={() => setShowSecTableSection((v) => !v)}
              className="w-full flex items-center justify-between gap-3 text-left border-b border-slate-200/80 dark:border-slate-800 pb-3 cursor-pointer"
            >
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Table2 className="w-4 h-4 text-[#0e6ba8] dark:text-[#58b4ec]" />
                  <span>14) Quadro do Secretário — Números e Nomes (*)</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Informe as quantidades; nas linhas marcadas com asterisco (*), informe também os nomes.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0e6ba8] dark:text-[#58b4ec] shrink-0">
                <span>
                  {
                    SECRETARY_TABLE_14_ROWS.filter(
                      (r) =>
                        form.secretaryTable[r.key]?.count?.trim() ||
                        form.secretaryTable[r.key]?.names?.trim()
                    ).length
                  }
                  /{SECRETARY_TABLE_14_ROWS.length}
                </span>
                {showSecTableSection ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
            </button>

            {showSecTableSection && (
              <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-700">
                <table className="w-full text-xs sm:text-sm border-collapse min-w-[540px]">
                  <thead>
                    <tr className="bg-[#0284c7] text-white">
                      <th className="px-3 py-2.5 text-left font-bold border-r border-white/25 w-[38%]">
                        Situação
                      </th>
                      <th className="px-2.5 py-2.5 text-center font-bold border-r border-white/25 w-[16%]">
                        Quant.
                      </th>
                      <th className="px-3 py-2.5 text-left font-bold w-[46%]">NOMES</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {SECRETARY_TABLE_14_ROWS.map((row, idx) => {
                      const entry = form.secretaryTable[row.key] || { count: '', names: '' };
                      return (
                        <tr
                          key={row.key}
                          className={
                            idx % 2 === 0
                              ? 'bg-white dark:bg-slate-900'
                              : 'bg-slate-50/70 dark:bg-slate-800/40'
                          }
                        >
                          <td className="px-3 py-2 border-r border-slate-200 dark:border-slate-700 align-middle">
                            <span
                              className={
                                row.requiresNames || row.key === 'numero_total'
                                  ? 'font-bold text-slate-900 dark:text-white'
                                  : 'font-medium text-slate-800 dark:text-slate-200'
                              }
                            >
                              {row.label}
                            </span>
                          </td>
                          <td className="px-2 py-1.5 border-r border-slate-200 dark:border-slate-700 align-middle">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={40}
                              aria-label={`Quantidade — ${row.label}`}
                              value={entry.count}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  secretaryTable: {
                                    ...prev.secretaryTable,
                                    [row.key]: {
                                      ...(prev.secretaryTable[row.key] || { count: '', names: '' }),
                                      count: e.target.value,
                                    },
                                  },
                                }))
                              }
                              placeholder="0"
                              className="w-full min-h-[36px] px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-center font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0e6ba8]/40"
                            />
                          </td>
                          <td className="px-2 py-1.5 align-middle">
                            {row.defaultNamesNote && !entry.names ? (
                              <div className="space-y-1">
                                <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 px-1">
                                  {row.defaultNamesNote}
                                </span>
                                <input
                                  type="text"
                                  maxLength={1000}
                                  aria-label={`Nomes ou observação — ${row.label}`}
                                  value={entry.names}
                                  onChange={(e) =>
                                    setForm((prev) => ({
                                      ...prev,
                                      secretaryTable: {
                                        ...prev.secretaryTable,
                                        [row.key]: {
                                          ...(prev.secretaryTable[row.key] || {
                                            count: '',
                                            names: '',
                                          }),
                                          names: e.target.value,
                                        },
                                      },
                                    }))
                                  }
                                  placeholder="Observação opcional..."
                                  className="w-full min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0e6ba8]/40"
                                />
                              </div>
                            ) : (
                              <input
                                type="text"
                                maxLength={1000}
                                aria-label={`Nomes — ${row.label}`}
                                value={entry.names}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    secretaryTable: {
                                      ...prev.secretaryTable,
                                      [row.key]: {
                                        ...(prev.secretaryTable[row.key] || {
                                          count: '',
                                          names: '',
                                        }),
                                        names: e.target.value,
                                      },
                                    },
                                  }))
                                }
                                placeholder={
                                  row.requiresNames
                                    ? '* Digite os nomes separados por vírgula...'
                                    : 'Observação opcional (somente Quant. exigida)'
                                }
                                className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0e6ba8]/40"
                              />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Section 5: FORMULÁRIO S-61-T (12/25) — PÁGINA 1 */}
          <section className="rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <button
              type="button"
              onClick={() => setShowS61ChecklistSection((v) => !v)}
              className="w-full flex items-center justify-between gap-3 text-left border-b border-slate-200/80 dark:border-slate-800 pb-3 cursor-pointer"
            >
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-[#0e6ba8] dark:text-[#58b4ec]" />
                  <span>Formulário S-61-T (12/25) — Itens para a Visita</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Informações necessárias (Coordenador, Secretário e Superintendente de Serviço)
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0e6ba8] dark:text-[#58b4ec] shrink-0">
                <span>
                  {Object.values(form.s61Checklist).filter(Boolean).length}/14
                </span>
                {showS61ChecklistSection ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
            </button>

            {showS61ChecklistSection && (
              <div className="space-y-5">
                {S61_CHECKLIST_SECTIONS.map((sec) => (
                  <div
                    key={sec.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-4 space-y-3"
                  >
                    <div>
                      <h3 className="text-sm font-bold text-[#0e6ba8] dark:text-[#58b4ec]">
                        {sec.title}
                      </h3>
                      {sec.subtitle && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          {sec.subtitle}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3">
                      {sec.items.map((item) => {
                        const checked = Boolean(form.s61Checklist[item.key]);
                        const detailVal = item.detailKey
                          ? form.s61Details[item.detailKey] || ''
                          : '';
                        return (
                          <div key={item.key} className="space-y-2">
                            <label className="flex items-start gap-3 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    s61Checklist: {
                                      ...prev.s61Checklist,
                                      [item.key]: e.target.checked,
                                    },
                                  }))
                                }
                                className="mt-1 w-4 h-4 rounded border-slate-300 text-[#0e6ba8] focus:ring-[#0e6ba8] shrink-0"
                              />
                              <span className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                                {item.label}
                              </span>
                            </label>

                            {item.detailKey && (
                              <div className="pl-7">
                                <input
                                  type="text"
                                  maxLength={1200}
                                  aria-label={item.detailLabel || item.label}
                                  value={detailVal}
                                  onChange={(e) =>
                                    setForm((prev) => ({
                                      ...prev,
                                      s61Details: {
                                        ...prev.s61Details,
                                        [item.detailKey!]: e.target.value,
                                      },
                                    }))
                                  }
                                  placeholder={item.detailPlaceholder || 'Detalhes...'}
                                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0e6ba8]/40"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section 6: FORMULÁRIO S-61-T (12/25) — PÁGINA 2 (PERGUNTAS S/N/NA) */}
          <section className="rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <button
              type="button"
              onClick={() => setShowS61QuestionsSection((v) => !v)}
              className="w-full flex items-center justify-between gap-3 text-left border-b border-slate-200/80 dark:border-slate-800 pb-3 cursor-pointer"
            >
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-[#0e6ba8] dark:text-[#58b4ec]" />
                  <span>Formulário S-61-T (12/25) — Questionário (Página 2)</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Marque Sim (S), Não (N) ou Não Aplicável (NA) para cada uma das 15 perguntas
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0e6ba8] dark:text-[#58b4ec] shrink-0">
                <span>
                  {
                    Object.values(form.s61Questions).filter(
                      (v) => v === 'S' || v === 'N' || v === 'NA'
                    ).length
                  }
                  /{S61_QUESTIONS_LIST.length}
                </span>
                {showS61QuestionsSection ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
            </button>

            {showS61QuestionsSection && (
              <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {S61_QUESTIONS_LIST.map((q) => {
                  const selected = form.s61Questions[q.key] || '';
                  const options: Array<{ code: S61QuestionAnswer; label: string }> = q.allowNA
                    ? [
                        { code: 'S', label: 'S' },
                        { code: 'N', label: 'N' },
                        { code: 'NA', label: 'NA' },
                      ]
                    : [
                        { code: 'S', label: 'S' },
                        { code: 'N', label: 'N' },
                      ];

                  return (
                    <div
                      key={q.key}
                      className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                    >
                      <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed flex-1">
                        <span className="font-bold text-[#0e6ba8] dark:text-[#58b4ec] mr-1.5 font-mono-num">
                          {q.number}.
                        </span>
                        {q.text}
                      </p>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {options.map((opt) => {
                          const isActive = selected === opt.code;
                          const activeStyle =
                            opt.code === 'S'
                              ? 'bg-[#16a34a] border-[#16a34a] text-white'
                              : opt.code === 'N'
                              ? 'bg-rose-600 border-rose-600 text-white'
                              : 'bg-slate-700 border-slate-700 text-white dark:bg-slate-600 dark:border-slate-600';

                          return (
                            <button
                              key={opt.code}
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  s61Questions: {
                                    ...prev.s61Questions,
                                    [q.key]: isActive ? '' : opt.code,
                                  },
                                }))
                              }
                              className={`min-h-[36px] min-w-[44px] px-2.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                                isActive
                                  ? activeStyle
                                  : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Bottom Save & Report Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#1b7f6e] dark:text-[#38b29d]" />
              <span>Gerar Relatório da Visita</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#0e6ba8] hover:bg-[#0b588c] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>
                {saving
                  ? 'Salvando...'
                  : form.visitId
                  ? 'Atualizar Visita no Histórico'
                  : 'Salvar Visita no Histórico'}
              </span>
            </button>
          </div>
        </form>
      </div>

      {/* Organized Summary & Print / PDF Modal */}
      {showReportModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Relatório da Visita do Superintendente de Circuito"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4"
        >
          <div
            id="circuit-visit-print-sheet"
            className="w-full sm:max-w-3xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            {/* Modal Action Bar (hidden on print) */}
            <div className="no-print px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/80 dark:bg-slate-950/40">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#0e6ba8] dark:text-[#58b4ec]" />
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  Resumo Organizado da Visita
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const txt = buildCircuitVisitPlainText(previewReport);
                    try {
                      await navigator.clipboard.writeText(txt);
                      setCopiedText(true);
                      setTimeout(() => setCopiedText(false), 2500);
                    } catch {
                      downloadCircuitVisitTxt(previewReport);
                    }
                  }}
                  className="min-h-[40px] px-3 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedText ? (
                    <Check className="w-4 h-4 text-[#16a34a] dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copiedText ? 'Texto Copiado!' : 'Copiar Texto'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadCircuitVisitTxt(previewReport)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#1b7f6e] hover:bg-[#166658] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>Salvar .TXT</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintReport}
                  className="min-h-[40px] px-3 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir</span>
                </button>
                <button
                  type="button"
                  onClick={() => generateCircuitVisitPdf(previewReport)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#0e6ba8] hover:bg-[#0b588c] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  aria-label="Fechar relatório"
                  className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Report Body */}
            <div className="p-5 sm:p-8 overflow-y-auto space-y-6 text-slate-900 dark:text-slate-100">
              {/* Document Header */}
              <div className="border-b-2 border-[#0e6ba8] pb-4 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0e6ba8] dark:text-[#58b4ec]">
                  {previewReport.congregationName}
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  Relatório da Visita do Superintendente de Circuito
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 font-mono-num">
                  {previewReport.periodLabel} · Data: {formatVisitDateBr(previewReport.visitDate)}
                </p>
              </div>

              {/* 1. Dados da Visita */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  1. Dados da Visita
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Data da Visita:</span>{' '}
                    <span className="font-semibold font-mono-num">
                      {formatVisitDateBr(previewReport.visitDate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Congregação:</span>{' '}
                    <span className="font-semibold">{previewReport.congregationName}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500 dark:text-slate-400">
                      Superintendente de Circuito:
                    </span>{' '}
                    <span className="font-semibold">
                      {previewReport.circuitOverseerName || 'Não informado'}
                    </span>
                  </div>
                  {previewReport.generalNotes && (
                    <div className="sm:col-span-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Observações Gerais
                      </p>
                      <p className="whitespace-pre-wrap leading-relaxed">
                        {previewReport.generalNotes}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Estatísticas */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  2. Estatísticas da Visita
                </h4>
                <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                      {[
                        [
                          'Assistência — Reunião do Meio de Semana',
                          formatStatDisplay(previewReport.midweekAttendance),
                        ],
                        [
                          'Assistência — Reunião Pública e Estudo de A Sentinela',
                          formatStatDisplay(previewReport.weekendAttendance),
                        ],
                        ['Média de Publicadores', formatStatDisplay(previewReport.avgPublishers)],
                        [
                          'Média de Pioneiros Regulares',
                          formatStatDisplay(previewReport.avgRegularPioneers),
                        ],
                        [
                          'Média de Pioneiros Auxiliares',
                          formatStatDisplay(previewReport.avgAuxiliaryPioneers),
                        ],
                        [
                          'Número Total de Publicadores',
                          formatStatDisplay(previewReport.totalPublishers),
                        ],
                        [
                          'Número Total de Pioneiros Regulares',
                          formatStatDisplay(previewReport.totalRegularPioneers),
                        ],
                        [
                          'Número Total de Pioneiros Auxiliares',
                          formatStatDisplay(previewReport.totalAuxiliaryPioneers),
                        ],
                      ].map(([metricLabel, metricVal], idx) => (
                        <tr
                          key={metricLabel}
                          className={
                            idx % 2 === 0
                              ? 'bg-white dark:bg-slate-900'
                              : 'bg-slate-50/80 dark:bg-slate-800/40'
                          }
                        >
                          <td className="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">
                            {metricLabel}
                          </td>
                          <td className="px-4 py-2.5 text-right font-bold font-mono-num text-slate-900 dark:text-white">
                            {metricVal}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 3. Comentários e Observações */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  3. Comentários e Observações
                </h4>
                <div className="space-y-3 text-sm">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#16a34a] dark:text-emerald-400 mb-1">
                      Pontos Positivos
                    </p>
                    <p className="whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-slate-200">
                      {previewReport.positivePoints || 'Nenhum registro informado.'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#0e6ba8] dark:text-[#58b4ec] mb-1">
                      Sugestões Recebidas
                    </p>
                    <p className="whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-slate-200">
                      {previewReport.suggestionsReceived || 'Nenhum registro informado.'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400 mb-1">
                      Acompanhamentos Necessários
                    </p>
                    <p className="whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-slate-200">
                      {previewReport.followUpsNeeded || 'Nenhum registro informado.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4. Quadro 14 do Secretário */}
              {hasSecretaryTableData(previewReport.secretaryTable) && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    4. Quadro do Secretário — Números e Nomes (*)
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                    <table className="w-full text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-[#0284c7] text-white">
                          <th className="px-3 py-2 text-left font-bold">Situação</th>
                          <th className="px-3 py-2 text-center font-bold">Quant.</th>
                          <th className="px-3 py-2 text-left font-bold">NOMES</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                        {SECRETARY_TABLE_14_ROWS.map((def, idx) => {
                          const saved = previewReport.secretaryTable?.find(
                            (r) => r.key === def.key
                          );
                          return (
                            <tr
                              key={def.key}
                              className={
                                idx % 2 === 0
                                  ? 'bg-white dark:bg-slate-900'
                                  : 'bg-slate-50/80 dark:bg-slate-800/40'
                              }
                            >
                              <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                                {def.label}
                              </td>
                              <td className="px-3 py-2 text-center font-bold font-mono-num text-slate-900 dark:text-white">
                                {saved?.count?.trim() || '—'}
                              </td>
                              <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                                {saved?.names?.trim()
                                  ? def.defaultNamesNote
                                    ? `${def.defaultNamesNote}: ${saved.names.trim()}`
                                    : saved.names.trim()
                                  : def.defaultNamesNote || '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 5. Formulário S-61-T — Itens para a Visita */}
              {hasS61ChecklistData(previewReport.s61Checklist, previewReport.s61Details) && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    5. Formulário S-61-T (12/25) — Itens para a Visita
                  </h4>
                  <div className="space-y-3 text-xs sm:text-sm">
                    {S61_CHECKLIST_SECTIONS.map((sec) => (
                      <div
                        key={sec.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2"
                      >
                        <p className="font-bold text-[#0e6ba8] dark:text-[#58b4ec]">
                          {sec.title}
                        </p>
                        <ul className="space-y-1.5">
                          {sec.items.map((item) => {
                            const checked = Boolean(previewReport.s61Checklist?.[item.key]);
                            const detail = item.detailKey
                              ? (previewReport.s61Details?.[item.detailKey] || '').trim()
                              : '';
                            return (
                              <li key={item.key} className="space-y-0.5">
                                <p className="text-slate-800 dark:text-slate-200">
                                  <span className="font-mono font-bold mr-1.5">
                                    {checked ? '[X]' : '[ ]'}
                                  </span>
                                  {item.label}
                                </p>
                                {detail && (
                                  <p className="pl-6 text-slate-600 dark:text-slate-300 italic">
                                    {item.detailLabel || 'Detalhes'}: {detail}
                                  </p>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 6. Formulário S-61-T — Questionário */}
              {hasS61QuestionsData(previewReport.s61Questions) && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    6. Formulário S-61-T (12/25) — Questionário (Página 2)
                  </h4>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-200 dark:divide-slate-700 text-xs sm:text-sm">
                    {S61_QUESTIONS_LIST.map((q) => {
                      const ans = previewReport.s61Questions?.[q.key] || '';
                      const label =
                        ans === 'S' ? 'SIM' : ans === 'N' ? 'NÃO' : ans === 'NA' ? 'N/A' : '—';
                      return (
                        <div
                          key={q.key}
                          className="px-4 py-2.5 flex items-start justify-between gap-3"
                        >
                          <span className="text-slate-800 dark:text-slate-200">
                            <strong className="mr-1.5 font-mono-num">{q.number}.</strong>
                            {q.text}
                          </span>
                          <span className="font-bold font-mono shrink-0 text-slate-900 dark:text-white">
                            {label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
