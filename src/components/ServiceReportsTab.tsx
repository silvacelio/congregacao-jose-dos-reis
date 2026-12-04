import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { Participant, ServiceReport } from '../types';

interface ServiceReportsTabProps {
  isElder: boolean;
  participants: Participant[];
  reports: ServiceReport[];
  onSaveReport: (report: Omit<ServiceReport, 'id'>) => Promise<void>;
  onDeleteReport: (id: string) => Promise<void>;
}

export const ServiceReportsTab: React.FC<ServiceReportsTabProps> = ({
  isElder,
  participants,
  reports,
  onSaveReport,
  onDeleteReport,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  });

  const [publisherName, setPublisherName] = useState('');
  const [participated, setParticipated] = useState<boolean>(true);
  const [hours, setHours] = useState<number>(0);
  const [bibleStudies, setBibleStudies] = useState<number>(0);
  const [isAuxiliaryPioneer, setIsAuxiliaryPioneer] = useState<boolean>(false);
  const [observations, setObservations] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [filterMonth, setFilterMonth] = useState<string>('todos');
  const [searchTerm, setSearchTerm] = useState('');

  const normalizedPublisher = publisherName.trim().toLowerCase();

  // Check if there is already a report for this publisher in this month
  const existingDuplicate = useMemo(() => {
    if (!normalizedPublisher) return false;
    return reports.some(
      (r) =>
        r.month === selectedMonth &&
        r.publisherName.trim().toLowerCase() === normalizedPublisher
    );
  }, [reports, selectedMonth, normalizedPublisher]);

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

  const filteredReports = useMemo(() => {
    return reports
      .filter((r) => {
        if (filterMonth !== 'todos' && r.month !== filterMonth) return false;
        if (searchTerm.trim()) {
          return r.publisherName.toLowerCase().includes(searchTerm.trim().toLowerCase());
        }
        return true;
      })
      .sort((a, b) => b.month.localeCompare(a.month));
  }, [reports, filterMonth, searchTerm]);

  const reportCounts = useMemo(() => {
    const counts = new Map<string, number>();
    reports.forEach((r) => {
      const key = `${r.month}::${r.publisherName.trim().toLowerCase()}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return counts;
  }, [reports]);

  const isReportDuplicate = (r: ServiceReport) => {
    const key = `${r.month}::${r.publisherName.trim().toLowerCase()}`;
    return r.status === 'duplicado' || (reportCounts.get(key) || 0) > 1;
  };

  const duplicateCount = reports.filter((r) => isReportDuplicate(r)).length;

  const exportCsv = () => {
    const headers = ['Mês', 'Nome', 'Participou', 'Horas', 'Estudos', 'Pioneiro Auxiliar', 'Observações', 'Status'];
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
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `relatorios_ministerio_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const monthsList = [
    { value: '2026-09', label: 'Setembro 2026' },
    { value: '2026-10', label: 'Outubro 2026' },
    { value: '2026-11', label: 'Novembro 2026' },
    { value: '2026-12', label: 'Dezembro 2026' },
    { value: '2027-01', label: 'Janeiro 2027' },
    { value: '2027-02', label: 'Fevereiro 2027' },
    { value: '2027-03', label: 'Março 2027' },
    { value: '2027-04', label: 'Abril 2027' },
    { value: '2027-05', label: 'Maio 2027' },
    { value: '2027-06', label: 'Junho 2027' },
    { value: '2027-07', label: 'Julho 2027' },
    { value: '2027-08', label: 'Agosto 2027' },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-emerald-600 via-teal-700 to-cyan-800 p-6 sm:p-8 text-white shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-xs font-medium mb-3">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Entrada de Relatórios de Serviço
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Relatório de Atividade de Campo
            </h1>
            <p className="text-emerald-100 text-sm mt-1 max-w-2xl">
              Envie seu relatório mensal do ministério. O sistema detecta automaticamente duplicidades e avisa o secretário.
            </p>
          </div>
          {duplicateCount > 0 && (
            <div className="flex items-center gap-2 bg-amber-500/30 border border-amber-400/50 px-4 py-3 rounded-2xl backdrop-blur-md">
              <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-amber-200">Atenção do Secretário</p>
                <p className="text-amber-100">{duplicateCount} relatório(s) duplicado(s) detectado(s).</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Column */}
        <div className="lg:col-span-1 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Plus className="w-5 h-5 text-emerald-600" />
            Enviar Relatório Mensal
          </h2>

          {successMsg && (
            <div className="mb-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmitReport} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Mês de Referência
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {monthsList.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Nome do Publicador
              </label>
              <input
                type="text"
                list="participants-datalist"
                value={publisherName}
                onChange={(e) => setPublisherName(e.target.value)}
                placeholder="Digite seu nome completo..."
                minLength={2}
                maxLength={120}
                required
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <datalist id="participants-datalist">
                {participants.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </div>

            {existingDuplicate && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Aviso de Duplicidade:</span> Este publicador já possui um relatório registrado para {selectedMonth}. O envio será marcado como <span className="underline font-semibold">Duplicado</span> para verificação do secretário.
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Marque se você participou em alguma atividade no ministério durante o mês
              </label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="radio"
                    name="participated"
                    checked={participated}
                    onChange={() => setParticipated(true)}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  Sim
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="radio"
                    name="participated"
                    checked={!participated}
                    onChange={() => setParticipated(false)}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  Não
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Horas (se for pioneiro auxiliar, regular, especial ou missionário em campo)
              </label>
              <input
                type="number"
                min="0"
                max="250"
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Estudos Bíblicos
              </label>
              <input
                type="number"
                min="0"
                max="50"
                value={bibleStudies}
                onChange={(e) => setBibleStudies(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center gap-3 py-1">
              <input
                type="checkbox"
                id="aux-pioneer"
                checked={isAuxiliaryPioneer}
                onChange={(e) => setIsAuxiliaryPioneer(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <label htmlFor="aux-pioneer" className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                Pioneiro Auxiliar (este mês)
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Observações
              </label>
              <textarea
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
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-50"
            >
              {submitting ? 'Enviando...' : 'Enviar Relatório'}
            </button>
          </form>
        </div>

        {/* List & Secretary Review Column */}
        <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-600" />
              Fila de Relatórios Recebidos
            </h2>
            <div className="flex items-center gap-2">
              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
              >
                <option value="todos">Todos os Meses</option>
                {monthsList.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <button
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Exportar CSV
              </button>
            </div>
          </div>

          <div className="mb-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar publicador..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex-1 overflow-x-auto">
            {filteredReports.length === 0 ? (
              <div className="text-center py-16 text-slate-400 text-xs">
                Nenhum relatório encontrado para os filtros selecionados.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-3 px-3 font-semibold">Mês</th>
                    <th className="py-3 px-3 font-semibold">Publicador</th>
                    <th className="py-3 px-3 font-semibold">Ministério</th>
                    <th className="py-3 px-3 font-semibold">Horas</th>
                    <th className="py-3 px-3 font-semibold">Estudos</th>
                    <th className="py-3 px-3 font-semibold">Pioneiro Aux.</th>
                    <th className="py-3 px-3 font-semibold">Status / Único</th>
                    {isElder && <th className="py-3 px-3 text-right font-semibold">Ações</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredReports.map((r) => {
                    const isDuplicated = isReportDuplicate(r);
                    return (
                      <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-3 px-3 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                          {r.month}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                          {r.publisherName}
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                          {r.participated ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Sim</span>
                          ) : (
                            <span className="text-slate-400">Não</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                          {r.hours > 0 ? r.hours : '—'}
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                          {r.bibleStudies > 0 ? r.bibleStudies : '—'}
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                          {r.isAuxiliaryPioneer ? 'Sim' : '—'}
                        </td>
                        <td className="py-3 px-3">
                          {isDuplicated ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-bold">
                              <AlertTriangle className="w-3 h-3" />
                              Duplicado
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-medium">
                              <CheckCircle2 className="w-3 h-3" />
                              Único
                            </span>
                          )}
                        </td>
                        {isElder && (
                          <td className="py-3 px-3 text-right">
                            <button
                              onClick={() => void onDeleteReport(r.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                              title="Excluir relatório"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
