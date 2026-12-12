import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  FileDown,
  FileSpreadsheet,
  Plus,
  Printer,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { ServiceReport } from '../types';
import {
  S21CardPublisherInfo,
  buildS21CardRows,
  exportBatchS21Pdf,
  exportSingleS21Pdf,
  getDefaultServiceYearId,
  getServiceYearOptions,
} from '../utils/s21Pdf';
import { OFFICIAL_ELDERS, OFFICIAL_MINISTERIAL_SERVANTS, canonicalPublisherKey } from '../utils/workbookTemplates';

interface CartoesS21PanelProps {
  roster: Array<S21CardPublisherInfo & { participantId?: string }>;
  groups: { groupNumber: number; name: string }[];
  reports: ServiceReport[];
  onSaveReport: (report: Omit<ServiceReport, 'id'>) => Promise<void>;
  onUpdateReport?: (id: string, patch: Partial<Omit<ServiceReport, 'id' | 'uid' | 'createdAt'>>) => Promise<void>;
  onDeleteReport: (id: string) => Promise<void>;
  onRenamePublisher?: (payload: {
    participantId?: string;
    oldName: string;
    newName: string;
  }) => Promise<void>;
}

export const CartoesS21Panel: React.FC<CartoesS21PanelProps> = ({
  roster,
  groups,
  reports,
  onSaveReport,
  onUpdateReport,
  onDeleteReport,
  onRenamePublisher,
}) => {
  const serviceYearOptions = useMemo(() => getServiceYearOptions(), []);
  const [selectedYearId, setSelectedYearId] = useState<string>(() => getDefaultServiceYearId());
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('todos');
  const [privilegeFilter, setPrivilegeFilter] = useState<string>('todos');
  const [selectedPublisherKey, setSelectedPublisherKey] = useState<string>(() => roster[0]?.key || '');

  // Quick modal editor for a specific month inside S-21
  const [editingMonth, setEditingMonth] = useState<{
    monthKey: string;
    monthLabel: string;
    existingReport: ServiceReport | null;
  } | null>(null);
  const [editParticipated, setEditParticipated] = useState(true);
  const [editHours, setEditHours] = useState<number>(0);
  const [editStudies, setEditStudies] = useState<number>(0);
  const [editAuxPioneer, setEditAuxPioneer] = useState(false);
  const [editNotes, setEditNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [renamingPub, setRenamingPub] = useState<{
    participantId?: string;
    oldName: string;
    newName: string;
  } | null>(null);
  const [savingRename, setSavingRename] = useState(false);

  const selectedYear = useMemo(
    () =>
      serviceYearOptions.find((y) => y.id === selectedYearId) ||
      serviceYearOptions[1] ||
      serviceYearOptions[0],
    [serviceYearOptions, selectedYearId]
  );

  const filteredRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roster.filter((pub) => {
      if (groupFilter !== 'todos' && pub.groupName !== groupFilter) return false;
      if (privilegeFilter !== 'todos') {
        if (privilegeFilter === 'Ancião e Pioneiro Regular' && !(pub.isElderRole && pub.isRegularPioneer)) {
          return false;
        }
        if (privilegeFilter === 'Pioneiro Regular' && !pub.isRegularPioneer) return false;
        if (privilegeFilter === 'Ancião' && !(pub.privilege === 'Ancião' || pub.isElderRole)) return false;
        if (privilegeFilter === 'Servo Ministerial' && !(pub.privilege === 'Servo Ministerial' || pub.isServantRole)) return false;
        if (
          privilegeFilter === 'Publicador' &&
          (pub.privilege !== 'Publicador' || pub.isRegularPioneer || pub.isElderRole || pub.isServantRole)
        ) {
          return false;
        }
      }
      if (q && !pub.name.toLowerCase().includes(q) && !pub.groupName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [roster, groupFilter, privilegeFilter, search]);

  const activePublisher = useMemo(() => {
    const found = filteredRoster.find((p) => p.key === selectedPublisherKey);
    if (found) return found;
    return filteredRoster[0] || roster[0] || null;
  }, [filteredRoster, roster, selectedPublisherKey]);

  const elderKeysSet = useMemo(
    () => new Set(OFFICIAL_ELDERS.map((n) => canonicalPublisherKey(n))),
    []
  );
  const servantKeysSet = useMemo(
    () => new Set(OFFICIAL_MINISTERIAL_SERVANTS.map((n) => canonicalPublisherKey(n))),
    []
  );

  const enrichedActivePublisher = useMemo(() => {
    if (!activePublisher) return null;
    return {
      ...activePublisher,
      isElderRole:
        typeof activePublisher.isElderRole === 'boolean'
          ? activePublisher.isElderRole
          : elderKeysSet.has(activePublisher.key),
      isServantRole:
        typeof activePublisher.isServantRole === 'boolean'
          ? activePublisher.isServantRole
          : servantKeysSet.has(activePublisher.key),
    };
  }, [activePublisher, elderKeysSet, servantKeysSet]);

  const activeSummary = useMemo(() => {
    if (!enrichedActivePublisher) return null;
    return buildS21CardRows(enrichedActivePublisher.key, reports, selectedYear);
  }, [enrichedActivePublisher, reports, selectedYear]);

  // Quick count of reported months per publisher in selected Service Year
  const monthCountByPublisher = useMemo(() => {
    const validMonths = new Set(selectedYear.months.map((m) => m.value));
    const map = new Map<string, Set<string>>();
    for (const r of reports) {
      if (!validMonths.has(r.month)) continue;
      const k = canonicalPublisherKey(r.publisherName);
      if (!map.has(k)) map.set(k, new Set());
      map.get(k)!.add(r.month);
    }
    return map;
  }, [reports, selectedYear]);

  const openMonthEditor = (
    monthKey: string,
    monthLabel: string,
    existingReport: ServiceReport | null
  ) => {
    setEditingMonth({ monthKey, monthLabel, existingReport });
    if (existingReport) {
      setEditParticipated(existingReport.participated);
      setEditHours(Number(existingReport.hours) || 0);
      setEditStudies(Number(existingReport.bibleStudies) || 0);
      setEditAuxPioneer(Boolean(existingReport.isAuxiliaryPioneer));
      setEditNotes(existingReport.observations || '');
    } else {
      setEditParticipated(true);
      setEditHours(0);
      setEditStudies(0);
      setEditAuxPioneer(false);
      setEditNotes('');
    }
  };

  const handleSaveMonthEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMonth || !enrichedActivePublisher) return;
    setSavingEdit(true);
    try {
      if (editingMonth.existingReport && onUpdateReport) {
        await onUpdateReport(editingMonth.existingReport.id, {
          participated: editParticipated,
          hours: Math.max(0, Math.min(500, Number(editHours) || 0)),
          bibleStudies: Math.max(0, Math.min(200, Number(editStudies) || 0)),
          isAuxiliaryPioneer: editAuxPioneer,
          observations: editNotes.trim().slice(0, 1000),
        });
      } else {
        await onSaveReport({
          publisherName: enrichedActivePublisher.name,
          month: editingMonth.monthKey,
          participated: editParticipated,
          hours: Math.max(0, Math.min(500, Number(editHours) || 0)),
          bibleStudies: Math.max(0, Math.min(200, Number(editStudies) || 0)),
          isAuxiliaryPioneer: editAuxPioneer,
          observations: editNotes.trim().slice(0, 1000),
          status: editingMonth.existingReport ? 'duplicado' : 'unico',
        });
      }
      setEditingMonth(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleExportServiceYearCsv = () => {
    const header = [
      'Ano de Servico',
      'Grupo',
      'Publicador',
      'Privilegio',
      'Meses Ativos',
      'Meses Pion Aux',
      'Total Horas',
      'Total Estudos',
    ];
    const rows = filteredRoster.map((pub) => {
      const card = buildS21CardRows(pub.key, reports, selectedYear);
      return [
        selectedYear.id,
        `"${pub.groupName.replace(/"/g, '""')}"`,
        `"${pub.name.replace(/"/g, '""')}"`,
        `"${pub.privilege}"`,
        String(card.activeMonths),
        String(card.auxPioneerMonths),
        String(card.totalHours),
        String(card.totalStudies),
      ].join(',');
    });
    const csv = ['\uFEFF' + header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resumo-cartoes-s21-${selectedYear.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-[#0e6ba8] dark:text-[#58b4ec] shrink-0" />
              <span>Cartões S-21 — Registro de Publicador de Congregação</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Consulte o histórico anual (Setembro a Agosto), lance ajustes diretos ou gere PDFs oficiais por irmão ou por grupo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Selecionar Ano de Serviço"
              value={selectedYearId}
              onChange={(e) => setSelectedYearId(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white"
            >
              {serviceYearOptions.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportServiceYearCsv}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Resumo CSV</span>
            </button>

            <button
              type="button"
              disabled={filteredRoster.length === 0}
              onClick={() =>
                exportBatchS21Pdf(
                  filteredRoster.map((p) => ({
                    ...p,
                    isElderRole:
                      typeof p.isElderRole === 'boolean'
                        ? p.isElderRole
                        : elderKeysSet.has(p.key),
                    isServantRole:
                      typeof p.isServantRole === 'boolean'
                        ? p.isServantRole
                        : servantKeysSet.has(p.key),
                  })),
                  reports,
                  selectedYear,
                  groupFilter === 'todos'
                    ? 'todos'
                    : groupFilter
                        .toLowerCase()
                        .normalize('NFD')
                        .replace(/[\u0300-\u036f]/g, '')
                        .replace(/[^a-z0-9]+/g, '-')
                )
              }
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0e6ba8] hover:bg-[#0b588c] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <FileDown className="w-4 h-4 shrink-0" />
              <span>Baixar PDF ({filteredRoster.length} cartões)</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar publicador pelo nome..."
              className="w-full min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0e6ba8]"
            />
          </div>

          <select
            aria-label="Filtrar cartões por grupo"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
          >
            <option value="todos">Todos os grupos ({roster.length})</option>
            {groups.map((g) => (
              <option key={g.groupNumber} value={g.name}>
                {g.name}
              </option>
            ))}
            <option value="Sem grupo definido">Sem grupo definido</option>
          </select>

          <select
            aria-label="Filtrar cartões por privilégio"
            value={privilegeFilter}
            onChange={(e) => setPrivilegeFilter(e.target.value)}
            className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
          >
            <option value="todos">Todos os privilégios</option>
            <option value="Ancião">Ancião</option>
            <option value="Ancião e Pioneiro Regular">Ancião e Pioneiro Regular</option>
            <option value="Servo Ministerial">Servo Ministerial</option>
            <option value="Pioneiro Regular">Pioneiro Regular</option>
            <option value="Publicador">Publicador</option>
          </select>
        </div>
      </section>

      {/* Split Layout: Publisher Selector List + Official S-21 Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left List */}
        <div className="lg:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2 pb-3 mb-2 border-b border-slate-100 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-[#0e6ba8] dark:text-[#58b4ec]" />
              <span>Publicadores ({filteredRoster.length})</span>
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {selectedYear.id}
            </span>
          </div>

          <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 pr-1">
            {filteredRoster.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Nenhum publicador encontrado com os filtros atuais.
              </p>
            ) : (
              filteredRoster.map((pub) => {
                const isSelected = enrichedActivePublisher?.key === pub.key;
                const monthsDone = monthCountByPublisher.get(pub.key)?.size || 0;
                return (
                  <button
                    key={pub.key}
                    type="button"
                    onClick={() => setSelectedPublisherKey(pub.key)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl my-0.5 transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-[#0e6ba8]/12 dark:bg-[#3898d4]/20 text-[#0e6ba8] dark:text-[#58b4ec]'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold truncate">{pub.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {pub.isElderRole && pub.isRegularPioneer
                          ? 'Ancião · Pion. Regular'
                          : pub.isServantRole && pub.isRegularPioneer
                          ? 'Servo Ministerial · Pion. Regular'
                          : pub.privilege}{' '}
                        · {pub.groupName}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-md shrink-0 ${
                        monthsDone > 0
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {monthsDone}/12
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: S-21 Card Sheet */}
        <div className="lg:col-span-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
          {enrichedActivePublisher && activeSummary ? (
            <>
              {/* Card Official Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold tracking-wide text-[#0e6ba8] dark:text-[#58b4ec] uppercase">
                    Registro de Publicador de Congregação · S-21
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                      {enrichedActivePublisher.name}
                    </h3>
                    {onRenamePublisher && (
                      <button
                        type="button"
                        onClick={() =>
                          setRenamingPub({
                            participantId: enrichedActivePublisher.participantId,
                            oldName: enrichedActivePublisher.name,
                            newName: enrichedActivePublisher.name,
                          })
                        }
                        title={`Corrigir nome de ${enrichedActivePublisher.name}`}
                        className="min-h-[30px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer print:hidden"
                      >
                        <Edit3 className="w-3.5 h-3.5 shrink-0" />
                        <span>Corrigir nome</span>
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <span>
                      <strong>Grupo:</strong> {enrichedActivePublisher.groupName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong>Ancião:</strong>{' '}
                      {enrichedActivePublisher.isElderRole ? '☑ Sim' : '☐ Não'}
                    </span>
                    <span>
                      <strong>Servo Ministerial:</strong>{' '}
                      {enrichedActivePublisher.isServantRole ? '☑ Sim' : '☐ Não'}
                    </span>
                    <span>
                      <strong>Pioneiro Regular:</strong>{' '}
                      {enrichedActivePublisher.isRegularPioneer ? '☑ Sim' : '☐ Não'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer print:hidden"
                  >
                    <Printer className="w-3.5 h-3.5 shrink-0" />
                    <span>Imprimir</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportSingleS21Pdf(enrichedActivePublisher, reports, selectedYear)
                    }
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer print:hidden"
                  >
                    <FileDown className="w-4 h-4 shrink-0" />
                    <span>Baixar PDF S-21</span>
                  </button>
                </div>
              </div>

              {/* 12-month S-21 Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs tabular-nums">
                  <thead>
                    <tr className="border-b-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60">
                      <th className="py-2.5 px-3 font-bold">Mês ({selectedYear.id})</th>
                      <th className="py-2.5 px-3 font-bold">Participou</th>
                      <th className="py-2.5 px-3 font-bold text-right">Estudos Bíblicos</th>
                      <th className="py-2.5 px-3 font-bold">Pion. Auxiliar</th>
                      <th className="py-2.5 px-3 font-bold text-right">Horas</th>
                      <th className="py-2.5 px-3 font-bold">Observações</th>
                      <th className="py-2.5 px-3 font-bold text-right print:hidden">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {activeSummary.rows.map((row) => (
                      <tr
                        key={row.monthKey}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {row.monthLabel}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {row.participated === null ? (
                            <span className="text-slate-400">—</span>
                          ) : row.participated ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              Sim
                            </span>
                          ) : (
                            <span className="text-slate-500 dark:text-slate-400">Não</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-800 dark:text-slate-200">
                          {row.latestReport && row.bibleStudies > 0 ? row.bibleStudies : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-800 dark:text-slate-200">
                          {row.latestReport && row.isAuxiliaryPioneer ? 'Sim' : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-slate-900 dark:text-white">
                          {row.latestReport && row.hours > 0 ? row.hours : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 max-w-[200px] truncate">
                          {row.observations || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap print:hidden">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                openMonthEditor(row.monthKey, row.monthLabel, row.latestReport)
                              }
                              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              {row.latestReport ? (
                                <>
                                  <Edit3 className="w-3 h-3 shrink-0" />
                                  <span>Editar</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3 h-3 shrink-0" />
                                  <span>Lançar</span>
                                </>
                              )}
                            </button>
                            {row.latestReport && (
                              <button
                                type="button"
                                onClick={() => void onDeleteReport(row.latestReport!.id)}
                                title={`Remover lançamento de ${row.monthLabel}`}
                                aria-label={`Remover lançamento de ${row.monthLabel}`}
                                className="min-h-[32px] min-w-[32px] rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 font-bold text-emerald-900 dark:text-emerald-200">
                      <td className="py-3 px-3">TOTAIS ({selectedYear.id})</td>
                      <td className="py-3 px-3">{activeSummary.activeMonths}/12 meses</td>
                      <td className="py-3 px-3 text-right">{activeSummary.totalStudies}</td>
                      <td className="py-3 px-3">{activeSummary.auxPioneerMonths}x</td>
                      <td className="py-3 px-3 text-right">{activeSummary.totalHours}</td>
                      <td colSpan={2} className="py-3 px-3 text-xs font-semibold">
                        Média:{' '}
                        {activeSummary.activeMonths > 0
                          ? (activeSummary.totalHours / activeSummary.activeMonths)
                              .toFixed(1)
                              .replace('.', ',')
                          : '0,0'}{' '}
                        horas/mês ativo
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          ) : (
            <p className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Selecione um publicador ao lado para visualizar o Cartão S-21.
            </p>
          )}
        </div>
      </div>

      {/* Modal: Quick Launch / Edit Month on S-21 Card */}
      {editingMonth && enrichedActivePublisher && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
        >
          <form
            onSubmit={handleSaveMonthEdit}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0e6ba8] dark:text-[#58b4ec]">
                  Cartão S-21 · {editingMonth.monthLabel}
                </p>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {enrichedActivePublisher.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingMonth(null)}
                aria-label="Fechar edição do cartão"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Participou da pregação neste mês?
              </span>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="radio"
                    checked={editParticipated === true}
                    onChange={() => setEditParticipated(true)}
                    className="w-4 h-4 text-emerald-600"
                  />
                  Sim
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="radio"
                    checked={editParticipated === false}
                    onChange={() => setEditParticipated(false)}
                    className="w-4 h-4 text-emerald-600"
                  />
                  Não
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Horas
                </label>
                <input
                  type="number"
                  min="0"
                  max="500"
                  value={editHours}
                  onChange={(e) => setEditHours(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Estudos Bíblicos
                </label>
                <input
                  type="number"
                  min="0"
                  max="200"
                  value={editStudies}
                  onChange={(e) => setEditStudies(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white tabular-nums"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={editAuxPioneer}
                onChange={(e) => setEditAuxPioneer(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600"
              />
              Pioneiro Auxiliar (Sim)
            </label>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Observações
              </label>
              <textarea
                rows={2}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingMonth(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {savingEdit ? 'Salvando...' : 'Salvar no Cartão'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Corrigir Nome no Cartão S-21 */}
      {renamingPub && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!onRenamePublisher || renamingPub.newName.trim().length < 2) return;
              setSavingRename(true);
              try {
                await onRenamePublisher({
                  participantId: renamingPub.participantId,
                  oldName: renamingPub.oldName,
                  newName: renamingPub.newName.trim(),
                });
                setSelectedPublisherKey(canonicalPublisherKey(renamingPub.newName.trim()));
                setRenamingPub(null);
              } finally {
                setSavingRename(false);
              }
            }}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Corrigir Nome do Publicador
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Atualiza o nome na lista, nos grupos, no cartão S-21 e nos relatórios já salvos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRenamingPub(null)}
                aria-label="Fechar correção de nome"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Nome completo corrigido
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={renamingPub.newName}
                onChange={(e) =>
                  setRenamingPub((prev) => (prev ? { ...prev, newName: e.target.value } : null))
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0e6ba8]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRenamingPub(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingRename || renamingPub.newName.trim().length < 2}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0e6ba8] hover:bg-[#0b588c] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {savingRename ? 'Salvando...' : 'Salvar Nome'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
