import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { Participant, ServiceReport } from '../types';
import { EXTERNAL_REPORTS_PORTAL_URL } from './PortalSelectorModal';
import {
  OFFICIAL_ELDERS,
  OFFICIAL_MINISTERIAL_SERVANTS,
  OFFICIAL_PUBLISHERS,
  REGULAR_PIONEER_KEYS,
  canonicalPublisherKey,
} from '../utils/workbookTemplates';

interface ServiceReportsTabProps {
  isElder: boolean;
  participants: Participant[];
  reports: ServiceReport[];
  onSaveReport: (report: Omit<ServiceReport, 'id'>) => Promise<void>;
  onDeleteReport: (id: string) => Promise<void>;
}

const MONTHS_LIST = [
  { value: '2026-09', label: 'Setembro de 2026' },
  { value: '2026-10', label: 'Outubro de 2026' },
  { value: '2026-11', label: 'Novembro de 2026' },
  { value: '2026-12', label: 'Dezembro de 2026' },
  { value: '2027-01', label: 'Janeiro de 2027' },
  { value: '2027-02', label: 'Fevereiro de 2027' },
  { value: '2027-03', label: 'Março de 2027' },
  { value: '2027-04', label: 'Abril de 2027' },
  { value: '2027-05', label: 'Maio de 2027' },
  { value: '2027-06', label: 'Junho de 2027' },
  { value: '2027-07', label: 'Julho de 2027' },
  { value: '2027-08', label: 'Agosto de 2027' },
];

function getDefaultReportMonth(): string {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth() + 1;
  if (now.getDate() <= 20) {
    month -= 1;
    if (month === 0) {
      month = 12;
      year -= 1;
    }
  }
  const candidate = `${year}-${String(month).padStart(2, '0')}`;
  if (MONTHS_LIST.some((m) => m.value === candidate)) {
    return candidate;
  }
  return '2026-11';
}

type RosterPrivilege = 'Ancião' | 'Servo Ministerial' | 'Pioneiro Regular' | 'Publicador';
type StatusFilter = 'todos' | 'recebidas' | 'pendentes';
type ReviewViewTab = 'acompanhamento' | 'fila';

interface RosterEntry {
  key: string;
  name: string;
  privilege: RosterPrivilege;
  isRegularPioneer: boolean;
}

export const ServiceReportsTab: React.FC<ServiceReportsTabProps> = ({
  isElder,
  participants,
  reports,
  onSaveReport,
  onDeleteReport,
}) => {
  const defaultMonth = useMemo(() => getDefaultReportMonth(), []);
  const [selectedMonth, setSelectedMonth] = useState<string>(defaultMonth);
  const [trackingMonth, setTrackingMonth] = useState<string>(defaultMonth);

  const [publisherName, setPublisherName] = useState('');
  const [participated, setParticipated] = useState<boolean>(true);
  const [hours, setHours] = useState<number>(0);
  const [bibleStudies, setBibleStudies] = useState<number>(0);
  const [isAuxiliaryPioneer, setIsAuxiliaryPioneer] = useState<boolean>(false);
  const [observations, setObservations] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [reviewTab, setReviewTab] = useState<ReviewViewTab>('acompanhamento');
  const effectiveReviewTab: ReviewViewTab = isElder ? reviewTab : 'fila';
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [privilegeFilter, setPrivilegeFilter] = useState<'todos' | RosterPrivilege>('todos');
  const [filterMonth, setFilterMonth] = useState<string>('todos');
  const [searchTerm, setSearchTerm] = useState('');

  const formCardRef = useRef<HTMLDivElement>(null);
  const hoursInputRef = useRef<HTMLInputElement>(null);

  const canonicalRoster = useMemo<RosterEntry[]>(() => {
    const activeFromDb = participants.filter((p) => p.active);
    const byKey = new Map<string, RosterEntry>();

    const elderSet = new Set(OFFICIAL_ELDERS.map((n) => canonicalPublisherKey(n)));
    const servantSet = new Set(OFFICIAL_MINISTERIAL_SERVANTS.map((n) => canonicalPublisherKey(n)));

    if (activeFromDb.length >= 13) {
      for (const p of activeFromDb) {
        const key = canonicalPublisherKey(p.name);
        if (!key || byKey.has(key)) continue;
        const isRegularPioneer = REGULAR_PIONEER_KEYS.has(key);
        let privilege: RosterPrivilege = 'Publicador';
        if (isRegularPioneer) {
          privilege = 'Pioneiro Regular';
        } else if (p.category === 'anciao' || elderSet.has(key)) {
          privilege = 'Ancião';
        } else if (p.category === 'servo_ministerial' || servantSet.has(key)) {
          privilege = 'Servo Ministerial';
        }
        byKey.set(key, {
          key,
          name: p.name.trim(),
          privilege,
          isRegularPioneer,
        });
      }
    } else {
      for (const name of OFFICIAL_ELDERS) {
        const key = canonicalPublisherKey(name);
        const isRegularPioneer = REGULAR_PIONEER_KEYS.has(key);
        byKey.set(key, {
          key,
          name,
          privilege: isRegularPioneer ? 'Pioneiro Regular' : 'Ancião',
          isRegularPioneer,
        });
      }
      for (const name of OFFICIAL_MINISTERIAL_SERVANTS) {
        const key = canonicalPublisherKey(name);
        if (!byKey.has(key)) {
          byKey.set(key, {
            key,
            name,
            privilege: 'Servo Ministerial',
            isRegularPioneer: false,
          });
        }
      }
      for (const name of OFFICIAL_PUBLISHERS) {
        const key = canonicalPublisherKey(name);
        if (!byKey.has(key)) {
          byKey.set(key, {
            key,
            name,
            privilege: 'Publicador',
            isRegularPioneer: false,
          });
        }
      }
    }

    return Array.from(byKey.values()).sort((a, b) =>
      a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })
    );
  }, [participants]);

  const normalizedPublisherKey = canonicalPublisherKey(publisherName);

  const existingDuplicate = useMemo(() => {
    if (!normalizedPublisherKey) return false;
    return reports.some(
      (r) =>
        r.month === selectedMonth &&
        canonicalPublisherKey(r.publisherName) === normalizedPublisherKey
    );
  }, [reports, selectedMonth, normalizedPublisherKey]);

  const reportCounts = useMemo(() => {
    const counts = new Map<string, number>();
    reports.forEach((r) => {
      const key = `${r.month}::${canonicalPublisherKey(r.publisherName)}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return counts;
  }, [reports]);

  const isReportDuplicate = (r: ServiceReport) => {
    const key = `${r.month}::${canonicalPublisherKey(r.publisherName)}`;
    return r.status === 'duplicado' || (reportCounts.get(key) || 0) > 1;
  };

  const duplicateCount = useMemo(
    () => reports.filter((r) => isReportDuplicate(r)).length,
    [reports, reportCounts]
  );

  const monthReports = useMemo(
    () => reports.filter((r) => r.month === trackingMonth),
    [reports, trackingMonth]
  );

  const reportsByPublisherKey = useMemo(() => {
    const map = new Map<string, ServiceReport[]>();
    for (const r of monthReports) {
      const key = canonicalPublisherKey(r.publisherName);
      if (!key) continue;
      const list = map.get(key) ?? [];
      list.push(r);
      map.set(key, list);
    }
    return map;
  }, [monthReports]);

  const rosterRows = useMemo(() => {
    return canonicalRoster.map((entry, idx) => {
      const matched = reportsByPublisherKey.get(entry.key) ?? [];
      const latestReport = matched[matched.length - 1] ?? null;
      return {
        index: idx + 1,
        ...entry,
        matchedReports: matched,
        latestReport,
        received: matched.length > 0,
        hasDuplicate: matched.length > 1 || matched.some((r) => r.status === 'duplicado'),
      };
    });
  }, [canonicalRoster, reportsByPublisherKey]);

  const stats = useMemo(() => {
    const totalRegistered = rosterRows.length;
    const receivedRows = rosterRows.filter((r) => r.received);
    const receivedCount = receivedRows.length;
    const pendingCount = Math.max(0, totalRegistered - receivedCount);
    const participatedCount = receivedRows.filter((r) => r.latestReport?.participated).length;
    const pct = totalRegistered > 0 ? (receivedCount / totalRegistered) * 100 : 0;

    const regularPioneerRosterCount = rosterRows.filter((r) => r.isRegularPioneer).length;
    const nonRegularRosterCount = Math.max(0, totalRegistered - regularPioneerRosterCount);

    const uniqueByKey = new Map<string, ServiceReport>();
    for (const r of monthReports) {
      uniqueByKey.set(canonicalPublisherKey(r.publisherName), r);
    }
    let auxPioneerCount = 0;
    let totalHours = 0;
    let totalStudies = 0;
    uniqueByKey.forEach((r) => {
      if (r.isAuxiliaryPioneer) auxPioneerCount += 1;
      totalHours += Number(r.hours) || 0;
      totalStudies += Number(r.bibleStudies) || 0;
    });

    return {
      totalRegistered,
      receivedCount,
      pendingCount,
      participatedCount,
      pctFormatted: pct.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
      regularPioneerRosterCount,
      nonRegularRosterCount,
      auxPioneerCount,
      totalHours,
      totalStudies,
      monthEntriesCount: monthReports.length,
    };
  }, [rosterRows, monthReports]);

  const filteredRosterRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rosterRows.filter((row) => {
      if (statusFilter === 'recebidas' && !row.received) return false;
      if (statusFilter === 'pendentes' && row.received) return false;
      if (privilegeFilter !== 'todos' && row.privilege !== privilegeFilter) return false;
      if (q && !row.name.toLowerCase().includes(q) && !row.privilege.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [rosterRows, statusFilter, privilegeFilter, searchTerm]);

  const filteredReports = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return reports
      .filter((r) => {
        if (filterMonth !== 'todos' && r.month !== filterMonth) return false;
        if (q && !r.publisherName.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.month.localeCompare(a.month));
  }, [reports, filterMonth, searchTerm]);

  const trackingMonthLabel =
    MONTHS_LIST.find((m) => m.value === trackingMonth)?.label ?? trackingMonth;

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publisherName.trim()) return;

    setSubmitting(true);
    setSuccessMsg(null);
    try {
      const status = existingDuplicate ? 'duplicado' : 'unico';
      await onSaveReport({
        publisherName: publisherName.trim(),
        month: selectedMonth,
        participated,
        hours: Number(hours) || 0,
        bibleStudies: Number(bibleStudies) || 0,
        isAuxiliaryPioneer,
        observations: observations.trim(),
        status,
      });

      setTrackingMonth(selectedMonth);
      setSuccessMsg(
        existingDuplicate
          ? 'Relatório enviado com aviso de DUPLICIDADE para o secretário!'
          : 'Relatório enviado com sucesso!'
      );
      setPublisherName('');
      setHours(0);
      setBibleStudies(0);
      setIsAuxiliaryPioneer(false);
      setObservations('');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      console.error('Erro ao enviar relatório:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickRegister = (name: string) => {
    setPublisherName(name);
    setSelectedMonth(trackingMonth);
    setParticipated(true);
    setHours(0);
    setBibleStudies(0);
    setIsAuxiliaryPioneer(false);
    setObservations('');
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => hoursInputRef.current?.focus(), 250);
  };

  const exportCsv = () => {
    if (isElder && effectiveReviewTab === 'acompanhamento') {
      const headers = [
        '#',
        'Nome',
        'Privilégio',
        'Mês',
        'Status',
        'Participou',
        'Horas',
        'Estudos',
        'Pioneiro Auxiliar',
        'Observações',
      ];
      const rows = filteredRosterRows.map((row) => [
        row.index,
        `"${row.name}"`,
        `"${row.privilege}"`,
        trackingMonth,
        row.received ? (row.hasDuplicate ? 'SIM (Duplicado)' : 'SIM') : 'NÃO',
        row.latestReport ? (row.latestReport.participated ? 'Sim' : 'Não') : '—',
        row.latestReport && row.latestReport.hours > 0 ? row.latestReport.hours : '—',
        row.latestReport && row.latestReport.bibleStudies > 0
          ? row.latestReport.bibleStudies
          : '—',
        row.latestReport?.isAuxiliaryPioneer ? 'Sim' : '—',
        `"${row.latestReport?.observations || ''}"`,
      ]);
      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
      const link = document.createElement('a');
      link.setAttribute('href', encodeURI(csvContent));
      link.setAttribute('download', `acompanhamento_relatorios_${trackingMonth}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    const headers = [
      'Mês',
      'Nome',
      'Participou',
      'Horas',
      'Estudos',
      'Pioneiro Auxiliar',
      'Observações',
      'Status',
    ];
    const rows = filteredReports.map((r) => [
      r.month,
      `"${r.publisherName}"`,
      r.participated ? 'Sim' : 'Não',
      r.hours,
      r.bibleStudies,
      r.isAuxiliaryPioneer ? 'Sim' : 'Não',
      `"${r.observations || ''}"`,
      isReportDuplicate(r) ? 'Duplicado' : 'Único',
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `relatorios_ministerio_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-emerald-600 via-teal-700 to-cyan-800 p-6 sm:p-8 text-white shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-emerald-100/95 mb-1.5 flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
              <span>Relatório Congregação · Acompanhamento Mensal</span>
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              Relatório de Atividade de Campo
            </h1>
            <p className="text-emerald-100 text-sm mt-1 max-w-2xl">
              Envie relatórios mensais e acompanhe entregas, horas, estudos e duplicidades da congregação.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={EXTERNAL_REPORTS_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Portal Completo (S-21)</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>

            {isElder && duplicateCount > 0 && (
              <div className="flex items-center gap-2 bg-amber-500/30 border border-amber-300/50 px-4 py-2.5 rounded-xl">
                <AlertTriangle className="w-4 h-4 text-amber-200 shrink-0" />
                <div className="text-xs leading-tight">
                  <p className="font-bold text-amber-100">Atenção do Secretário</p>
                  <p className="text-amber-50 tabular-nums">
                    {duplicateCount} duplicidade(s) detectada(s)
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Congregation KPI Strip (Elders / Secretary) */}
      {isElder && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="font-semibold text-slate-900 dark:text-white">
                Resumo de {trackingMonthLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {stats.receivedCount}/{stats.totalRegistered} recebidas
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{stats.pendingCount} faltam</span>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="tracking-month-select"
                className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap"
              >
                Mês de referência:
              </label>
              <select
                id="tracking-month-select"
                value={trackingMonth}
                onChange={(e) => {
                  setTrackingMonth(e.target.value);
                  setSelectedMonth(e.target.value);
                }}
                className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {MONTHS_LIST.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Recebidas</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {stats.receivedCount}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                {stats.participatedCount} participaram
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pendentes</p>
              <p className="mt-1 text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                {stats.pendingCount}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                aguardando envio
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Cadastrados
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {stats.totalRegistered}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                publicadores ativos
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Percentual Entregue
              </p>
              <p className="mt-1 text-2xl font-bold text-[#0e6ba8] dark:text-[#58b4ec] tabular-nums">
                {stats.pctFormatted}%
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 truncate">
                {trackingMonthLabel}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-700 dark:text-slate-300 tabular-nums">
            <span>
              <strong className="text-slate-900 dark:text-white">Publicadores:</strong>{' '}
              {stats.nonRegularRosterCount}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-slate-900 dark:text-white">Pioneiros auxiliares:</strong>{' '}
              {stats.auxPioneerCount}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-slate-900 dark:text-white">Pioneiros regulares:</strong>{' '}
              {stats.regularPioneerRosterCount}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-slate-900 dark:text-white">Horas:</strong> {stats.totalHours}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-slate-900 dark:text-white">Estudos:</strong>{' '}
              {stats.totalStudies}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-500 dark:text-slate-400">
              {stats.monthEntriesCount} registro(s) lançado(s) no mês
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Form Column */}
        <div
          ref={formCardRef}
          className="lg:col-span-1 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm"
        >
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Plus className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Registrar Atividade</span>
          </h2>

          {successMsg && (
            <div className="mb-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmitReport} className="space-y-4">
            <div>
              <label
                htmlFor="form-month-select"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Mês de Referência
              </label>
              <select
                id="form-month-select"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {MONTHS_LIST.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="form-publisher-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Nome do Publicador
              </label>
              <input
                id="form-publisher-input"
                type="text"
                list="participants-datalist"
                value={publisherName}
                onChange={(e) => setPublisherName(e.target.value)}
                placeholder="Digite ou selecione o nome..."
                minLength={2}
                maxLength={120}
                required
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <datalist id="participants-datalist">
                {canonicalRoster.map((p) => (
                  <option key={p.key} value={p.name} />
                ))}
              </datalist>
            </div>

            {existingDuplicate && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Aviso de Duplicidade:</span> Este publicador já possui
                  um relatório registrado para {selectedMonth}. O envio será marcado como{' '}
                  <span className="underline font-semibold">Duplicado</span> para conferência do
                  secretário.
                </div>
              </div>
            )}

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Participou no ministério durante o mês?
              </span>
              <div className="flex gap-4">
                <label className="min-h-[44px] flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="radio"
                    name="participated"
                    checked={participated}
                    onChange={() => setParticipated(true)}
                    className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                  />
                  Sim
                </label>
                <label className="min-h-[44px] flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="radio"
                    name="participated"
                    checked={!participated}
                    onChange={() => setParticipated(false)}
                    className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                  />
                  Não
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="form-hours-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Horas (Pioneiros)
                </label>
                <input
                  ref={hoursInputRef}
                  id="form-hours-input"
                  type="number"
                  min="0"
                  max="250"
                  value={hours}
                  onChange={(e) => setHours(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label
                  htmlFor="form-studies-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Estudos Bíblicos
                </label>
                <input
                  id="form-studies-input"
                  type="number"
                  min="0"
                  max="50"
                  value={bibleStudies}
                  onChange={(e) => setBibleStudies(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 py-1">
              <input
                type="checkbox"
                id="aux-pioneer"
                checked={isAuxiliaryPioneer}
                onChange={(e) => setIsAuxiliaryPioneer(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <label
                htmlFor="aux-pioneer"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Pioneiro Auxiliar (este mês)
              </label>
            </div>

            <div>
              <label
                htmlFor="form-obs-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Observações
              </label>
              <textarea
                id="form-obs-input"
                rows={3}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Informações adicionais..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-lg shadow-emerald-600/25 transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Enviando...' : 'Enviar Relatório'}
            </button>
          </form>
        </div>

        {/* Review / Roster Tracking Column */}
        <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 min-w-0">
              <UserCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                {isElder ? 'Acompanhamento da Congregação' : 'Meus Relatórios Enviados'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isElder && (
                <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  <button
                    type="button"
                    onClick={() => setReviewTab('acompanhamento')}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      reviewTab === 'acompanhamento'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Lista ({stats.totalRegistered})
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewTab('fila')}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      reviewTab === 'fila'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Lançados ({reports.length})
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={exportCsv}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Exportar CSV</span>
              </button>
            </div>
          </div>

          {!isElder && (
            <p className="mb-4 text-xs text-slate-600 dark:text-slate-300">
              Por privacidade, esta conta exibe apenas os relatórios enviados por você. Os anciãos e o secretário acompanham o painel completo dos 101 publicadores.
            </p>
          )}

          {/* Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            {isElder && effectiveReviewTab === 'acompanhamento' ? (
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  <button
                    type="button"
                    onClick={() => setStatusFilter('todos')}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      statusFilter === 'todos'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Todos ({stats.totalRegistered})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('recebidas')}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      statusFilter === 'recebidas'
                        ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Recebidas ({stats.receivedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('pendentes')}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      statusFilter === 'pendentes'
                        ? 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Pendentes ({stats.pendingCount})
                  </button>
                </div>

                <select
                  aria-label="Filtrar por privilégio"
                  value={privilegeFilter}
                  onChange={(e) =>
                    setPrivilegeFilter(e.target.value as 'todos' | RosterPrivilege)
                  }
                  className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                >
                  <option value="todos">Todos os privilégios</option>
                  <option value="Publicador">Publicador</option>
                  <option value="Pioneiro Regular">Pioneiro Regular</option>
                  <option value="Ancião">Ancião</option>
                  <option value="Servo Ministerial">Servo Ministerial</option>
                </select>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <select
                  aria-label="Filtrar mês dos relatórios"
                  value={filterMonth}
                  onChange={(e) => setFilterMonth(e.target.value)}
                  className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                >
                  <option value="todos">Todos os Meses</option>
                  {MONTHS_LIST.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar publicador..."
                className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Table */}
          <div className="flex-1 overflow-x-auto">
            {isElder && effectiveReviewTab === 'acompanhamento' ? (
              filteredRosterRows.length === 0 ? (
                <div className="text-center py-12 text-slate-500 dark:text-slate-400 text-xs">
                  Nenhum publicador encontrado para os filtros selecionados.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-2.5 font-semibold">#</th>
                      <th className="py-2.5 px-2.5 font-semibold">Nome</th>
                      <th className="py-2.5 px-2.5 font-semibold">Privilégio</th>
                      <th className="py-2.5 px-2.5 font-semibold">Status</th>
                      <th className="py-2.5 px-2.5 font-semibold">Participou</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">Horas</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">Estudos</th>
                      <th className="py-2.5 px-2.5 font-semibold">Pion. Aux.</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredRosterRows.map((row) => (
                      <tr
                        key={row.key}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-2.5 px-2.5 text-slate-500 dark:text-slate-400">
                          {row.index}
                        </td>
                        <td className="py-2.5 px-2.5 font-semibold text-slate-900 dark:text-white">
                          {row.name}
                        </td>
                        <td className="py-2.5 px-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {row.privilege}
                        </td>
                        <td className="py-2.5 px-2.5 whitespace-nowrap">
                          {row.received ? (
                            row.hasDuplicate ? (
                              <span className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400">
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                SIM · Duplicado
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                SIM
                              </span>
                            )
                          ) : (
                            <span className="font-medium text-slate-500 dark:text-slate-400">
                              NÃO
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2.5 text-slate-700 dark:text-slate-300">
                          {row.latestReport
                            ? row.latestReport.participated
                              ? 'Sim'
                              : 'Não'
                            : '—'}
                        </td>
                        <td className="py-2.5 px-2.5 text-right text-slate-700 dark:text-slate-300">
                          {row.latestReport && row.latestReport.hours > 0
                            ? row.latestReport.hours
                            : '—'}
                        </td>
                        <td className="py-2.5 px-2.5 text-right text-slate-700 dark:text-slate-300">
                          {row.latestReport && row.latestReport.bibleStudies > 0
                            ? row.latestReport.bibleStudies
                            : '—'}
                        </td>
                        <td className="py-2.5 px-2.5 text-slate-700 dark:text-slate-300">
                          {row.latestReport?.isAuxiliaryPioneer ? 'Sim' : '—'}
                        </td>
                        <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleQuickRegister(row.name)}
                            className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              row.received
                                ? 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            }`}
                          >
                            {row.received ? 'Novo envio' : 'Registrar'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            ) : filteredReports.length === 0 ? (
              <div className="text-center py-12 text-slate-500 dark:text-slate-400 text-xs">
                Nenhum relatório encontrado para os filtros selecionados.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-3 font-semibold">Mês</th>
                    <th className="py-3 px-3 font-semibold">Publicador</th>
                    <th className="py-3 px-3 font-semibold">Ministério</th>
                    <th className="py-3 px-3 font-semibold text-right">Horas</th>
                    <th className="py-3 px-3 font-semibold text-right">Estudos</th>
                    <th className="py-3 px-3 font-semibold">Pioneiro Aux.</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    {isElder && <th className="py-3 px-3 text-right font-semibold">Ações</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredReports.map((r) => {
                    const isDuplicated = isReportDuplicate(r);
                    return (
                      <tr
                        key={r.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3 px-3 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                          {r.month}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                          {r.publisherName}
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                          {r.participated ? (
                            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                              Sim
                            </span>
                          ) : (
                            <span className="text-slate-500 dark:text-slate-400">Não</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-700 dark:text-slate-300">
                          {r.hours > 0 ? r.hours : '—'}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-700 dark:text-slate-300">
                          {r.bibleStudies > 0 ? r.bibleStudies : '—'}
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                          {r.isAuxiliaryPioneer ? 'Sim' : '—'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {isDuplicated ? (
                            <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400 font-bold">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              Duplicado
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              Único
                            </span>
                          )}
                        </td>
                        {isElder && (
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => void onDeleteReport(r.id)}
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
                              title="Excluir relatório"
                              aria-label={`Excluir relatório de ${r.publisherName}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
