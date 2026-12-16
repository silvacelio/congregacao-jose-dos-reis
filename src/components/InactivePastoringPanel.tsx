import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  HeartHandshake,
  Plus,
  Save,
  Search,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import {
  InactivePastoringRecord,
  InactivePastoringRole,
  InactivePastoringStatus,
  InactiveReasonCategory,
  Participant,
} from '../types';

export type InactivePastoringSavePayload = Omit<
  InactivePastoringRecord,
  'updatedBy' | 'updatedByName' | 'createdAt' | 'updatedAt'
>;

interface InactivePastoringPanelProps {
  records: InactivePastoringRecord[];
  participants: Participant[];
  onSaveRecord: (payload: InactivePastoringSavePayload) => Promise<void>;
  onDeleteRecord: (recordId: string) => Promise<void>;
}

const ROLE_OPTIONS: Array<{ id: InactivePastoringRole; label: string }> = [
  { id: 'anciao', label: 'Ancião' },
  { id: 'servo_ministerial', label: 'Servo Ministerial' },
  { id: 'pioneiro_regular', label: 'Pioneiro Regular' },
  { id: 'publicador', label: 'Publicador' },
];

const REASON_OPTIONS: Array<{ id: InactiveReasonCategory; label: string }> = [
  { id: 'desanimo', label: 'Desânimo' },
  { id: 'doenca', label: 'Doença / Saúde' },
  { id: 'trabalho', label: 'Trabalho / Horário' },
  { id: 'questao_familiar', label: 'Questão Familiar' },
  { id: 'mudanca_sem_contato', label: 'Mudança / Sem Contato' },
  { id: 'outro', label: 'Outro Motivo' },
];

const STATUS_OPTIONS: Array<{ id: InactivePastoringStatus; label: string }> = [
  { id: 'inativo', label: 'Inativo / Sem atuar' },
  { id: 'em_acompanhamento', label: 'Em acompanhamento' },
  { id: 'reativado', label: 'Voltou a atuar' },
];

function getRoleLabel(role: InactivePastoringRole): string {
  return ROLE_OPTIONS.find((r) => r.id === role)?.label || role;
}

function getReasonLabel(reason: InactiveReasonCategory): string {
  return REASON_OPTIONS.find((r) => r.id === reason)?.label || 'Outro';
}

function getStatusBadge(status: InactivePastoringStatus): { label: string; cls: string } {
  if (status === 'reativado') {
    return {
      label: 'Voltou a atuar',
      cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    };
  }
  if (status === 'em_acompanhamento') {
    return {
      label: 'Em acompanhamento',
      cls: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    };
  }
  return {
    label: 'Inativo / Sem atuar',
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  };
}

function buildRecordId(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6) || '001';
  return `inav_${slug || 'irm'}_${rand}`.slice(0, 64);
}

interface FormDraft {
  id: string | null;
  participantId: string;
  personName: string;
  roles: InactivePastoringRole[];
  reasonCategory: InactiveReasonCategory;
  status: InactivePastoringStatus;
  inactiveSince: string;
  shepherdAssigned: string;
  notes: string;
}

function createEmptyDraft(): FormDraft {
  return {
    id: null,
    participantId: '',
    personName: '',
    roles: ['publicador'],
    reasonCategory: 'desanimo',
    status: 'inativo',
    inactiveSince: '',
    shepherdAssigned: '',
    notes: '',
  };
}

export const InactivePastoringPanel: React.FC<InactivePastoringPanelProps> = ({
  records,
  participants,
  onSaveRecord,
  onDeleteRecord,
}) => {
  const [draft, setDraft] = useState<FormDraft>(createEmptyDraft);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'todos' | InactivePastoringRole>('todos');
  const [statusFilter, setStatusFilter] = useState<'pendentes' | 'todos' | InactivePastoringStatus>(
    'pendentes'
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const sortedParticipants = useMemo(
    () =>
      [...participants].sort((a, b) =>
        a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' })
      ),
    [participants]
  );

  const elderSuggestions = useMemo(
    () =>
      sortedParticipants
        .filter((p) => p.category === 'anciao' && p.active)
        .map((p) => p.name),
    [sortedParticipants]
  );

  const summary = useMemo(() => {
    const activeCases = records.filter((r) => r.status !== 'reativado');
    return {
      inativos: records.filter((r) => r.status === 'inativo').length,
      emAcompanhamento: records.filter((r) => r.status === 'em_acompanhamento').length,
      reativados: records.filter((r) => r.status === 'reativado').length,
      liderancaOuPioneiros: activeCases.filter((r) =>
        (r.roles || []).some(
          (role) =>
            role === 'anciao' ||
            role === 'servo_ministerial' ||
            role === 'pioneiro_regular'
        )
      ).length,
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...records]
      .filter((rec) => {
        if (statusFilter === 'pendentes' && rec.status === 'reativado') return false;
        if (
          statusFilter !== 'pendentes' &&
          statusFilter !== 'todos' &&
          rec.status !== statusFilter
        ) {
          return false;
        }
        if (roleFilter !== 'todos' && !(rec.roles || []).includes(roleFilter)) {
          return false;
        }
        if (!q) return true;
        return (
          rec.personName.toLowerCase().includes(q) ||
          rec.notes.toLowerCase().includes(q) ||
          rec.shepherdAssigned.toLowerCase().includes(q) ||
          rec.inactiveSince.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.status === 'reativado' && b.status !== 'reativado') return 1;
        if (a.status !== 'reativado' && b.status === 'reativado') return -1;
        return a.personName.localeCompare(b.personName, 'pt-BR', { sensitivity: 'base' });
      });
  }, [records, searchTerm, roleFilter, statusFilter]);

  const handleSelectDirectoryPerson = (participantId: string) => {
    if (!participantId) {
      setDraft((prev) => ({ ...prev, participantId: '' }));
      return;
    }
    const person = participants.find((p) => p.id === participantId);
    if (!person) return;

    const detectedRoles: InactivePastoringRole[] = [];
    if (person.category === 'anciao') detectedRoles.push('anciao');
    else if (person.category === 'servo_ministerial') detectedRoles.push('servo_ministerial');
    else detectedRoles.push('publicador');

    if (person.isRegularPioneer) {
      detectedRoles.push('pioneiro_regular');
    }

    setDraft((prev) => ({
      ...prev,
      participantId: person.id,
      personName: person.name,
      roles: detectedRoles,
    }));
    setFormError(null);
  };

  const toggleRole = (role: InactivePastoringRole) => {
    setDraft((prev) => {
      const exists = prev.roles.includes(role);
      const next = exists ? prev.roles.filter((r) => r !== role) : [...prev.roles, role];
      return {
        ...prev,
        roles: next.length > 0 ? next : [role],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = draft.personName.trim();
    if (cleanName.length < 2) {
      setFormError('Selecione um nome da lista ou digite o nome do irmão/irmã.');
      return;
    }

    const safeRoles: InactivePastoringRole[] =
      draft.roles.length > 0 ? draft.roles.slice(0, 4) : ['publicador'];

    setSaving(true);
    try {
      const payload: InactivePastoringSavePayload = {
        id: draft.id || buildRecordId(cleanName),
        personName: cleanName.slice(0, 120),
        roles: safeRoles,
        reasonCategory: draft.reasonCategory,
        status: draft.status,
        inactiveSince: draft.inactiveSince.trim().slice(0, 40),
        shepherdAssigned: draft.shepherdAssigned.trim().slice(0, 120),
        notes: draft.notes.trim().slice(0, 3000),
      };
      if (draft.participantId.trim()) {
        payload.participantId = draft.participantId.trim().slice(0, 128);
      }

      await onSaveRecord(payload);
      setDraft(createEmptyDraft());
    } catch (err) {
      console.error('Erro ao salvar registro de pastoreio:', err);
      setFormError('Não foi possível salvar no servidor. Verifique sua conexão e tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatusChange = async (
    rec: InactivePastoringRecord,
    nextStatus: InactivePastoringStatus
  ) => {
    setFormError(null);
    const payload: InactivePastoringSavePayload = {
      id: rec.id,
      personName: rec.personName,
      roles: rec.roles.length > 0 ? rec.roles : ['publicador'],
      reasonCategory: rec.reasonCategory,
      status: nextStatus,
      inactiveSince: rec.inactiveSince,
      shepherdAssigned: rec.shepherdAssigned,
      notes: rec.notes,
    };
    if (rec.participantId) payload.participantId = rec.participantId;
    try {
      await onSaveRecord(payload);
    } catch (err) {
      console.error('Erro ao atualizar status de pastoreio:', err);
      setFormError('Não foi possível atualizar a situação no servidor. Tente novamente.');
    }
  };

  const handleDeleteConfirmed = async (recordId: string) => {
    setDeletingId(recordId);
    setFormError(null);
    try {
      await onDeleteRecord(recordId);
      setConfirmDeleteId(null);
      if (draft.id === recordId) {
        setDraft(createEmptyDraft());
      }
    } catch (err) {
      console.error('Erro ao excluir registro de pastoreio:', err);
      setFormError(
        'Não foi possível excluir este registro no servidor. Verifique se está conectado como ancião e tente novamente.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const inputClass =
    'w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0e6ba8]/40 focus:border-[#0e6ba8]';

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <section className="rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 dark:bg-amber-500/20 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                Inativos e Afastados (Pastoreio)
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                Acompanhamento confidencial de Anciãos, Servos Ministeriais, Pioneiros Regulares ou
                Publicadores temporariamente sem atuar (uso exclusivo dos anciãos).
              </p>
            </div>
          </div>

          {draft.id && (
            <button
              type="button"
              onClick={() => {
                setDraft(createEmptyDraft());
                setFormError(null);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Registro</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3">
            <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              Inativos / Sem atuar
            </p>
            <p className="text-xl font-bold text-amber-900 dark:text-amber-200 font-mono-num mt-0.5">
              {summary.inativos}
            </p>
          </div>
          <div className="rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 p-3">
            <p className="text-[11px] font-semibold text-sky-800 dark:text-sky-300">
              Em acompanhamento
            </p>
            <p className="text-xl font-bold text-sky-900 dark:text-sky-200 font-mono-num mt-0.5">
              {summary.emAcompanhamento}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/40 p-3">
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Anciãos / Servos / P. Reg.
            </p>
            <p className="text-xl font-bold text-slate-900 dark:text-white font-mono-num mt-0.5">
              {summary.liderancaOuPioneiros}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3">
            <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              Voltaram a atuar
            </p>
            <p className="text-xl font-bold text-emerald-900 dark:text-emerald-200 font-mono-num mt-0.5">
              {summary.reativados}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Column */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {draft.id ? 'Editar Acompanhamento' : 'Registrar Irmão / Irmã'}
            </h3>
            {draft.id && (
              <button
                type="button"
                onClick={() => {
                  setDraft(createEmptyDraft());
                  setFormError(null);
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancelar</span>
              </button>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-rose-800 dark:text-rose-200"
            >
              {formError}
            </div>
          )}

          {/* Pick from directory */}
          <div>
            <label htmlFor="ip-directory-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Escolher do Diretório (opcional)
            </label>
            <select
              id="ip-directory-select"
              value={draft.participantId}
              onChange={(e) => handleSelectDirectoryPerson(e.target.value)}
              className={inputClass}
            >
              <option value="">-- Digitar manualmente abaixo ou escolher da lista --</option>
              {sortedParticipants.map((p) => {
                const roleTag =
                  p.category === 'anciao'
                    ? 'Ancião'
                    : p.category === 'servo_ministerial'
                    ? 'Servo Ministerial'
                    : 'Publicador';
                const pTag = p.isRegularPioneer ? ' · P. Regular' : '';
                return (
                  <option key={p.id} value={p.id}>
                    {p.name} ({roleTag}
                    {pTag})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Free name input */}
          <div>
            <label htmlFor="ip-person-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Nome (ou digite livremente)
            </label>
            <input
              id="ip-person-name"
              type="text"
              required
              maxLength={120}
              value={draft.personName}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  personName: e.target.value,
                }))
              }
              placeholder="Digite o nome do irmão ou irmã..."
              className={inputClass}
            />
          </div>

          {/* Roles / Privileges affected */}
          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
              Função / Privilégio (pode marcar mais de um)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {ROLE_OPTIONS.map((opt) => {
                const active = draft.roles.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleRole(opt.id)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0e6ba8] border-[#0e6ba8] text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reason category */}
          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
              Motivo Principal
            </p>
            <div className="grid grid-cols-2 gap-2">
              {REASON_OPTIONS.map((opt) => {
                const active = draft.reasonCategory === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, reasonCategory: opt.id }))}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-600 border-amber-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status & Since */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ip-status" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Situação Atual
              </label>
              <select
                id="ip-status"
                value={draft.status}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    status: e.target.value as InactivePastoringStatus,
                  }))
                }
                className={inputClass}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ip-since" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Desde quando (opcional)
              </label>
              <input
                id="ip-since"
                type="text"
                maxLength={40}
                value={draft.inactiveSince}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, inactiveSince: e.target.value }))
                }
                placeholder="Ex.: Outubro/2026"
                className={inputClass}
              />
            </div>
          </div>

          {/* Shepherd assigned */}
          <div>
            <label htmlFor="ip-shepherd" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Quem está acompanhando / pastoreio (opcional)
            </label>
            <input
              id="ip-shepherd"
              type="text"
              maxLength={120}
              list="ip-elder-suggestions"
              value={draft.shepherdAssigned}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, shepherdAssigned: e.target.value }))
              }
              placeholder="Ex.: Ailton e Marcos"
              className={inputClass}
            />
            <datalist id="ip-elder-suggestions">
              {elderSuggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          {/* Free-text Notes */}
          <div>
            <label htmlFor="ip-notes" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Detalhes / Anotações (campo livre para digitar)
            </label>
            <textarea
              id="ip-notes"
              maxLength={3000}
              value={draft.notes}
              onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Digite aqui a situação do irmão: motivo (desânimo, doença, etc.), se entregou o privilégio, visitas feitas ou ajuda necessária..."
              className="w-full min-h-[116px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0e6ba8]/40 focus:border-[#0e6ba8] resize-y"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0e6ba8] hover:bg-[#0b588c] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>
              {saving
                ? 'Salvando...'
                : draft.id
                ? 'Atualizar Registro'
                : 'Salvar Acompanhamento'}
            </span>
          </button>
        </form>

        {/* Records Column */}
        <div className="lg:col-span-7 space-y-4">
          {/* Search & Filters */}
          <div className="rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nome, anotação ou responsável..."
                className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filtrar por situação"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as 'pendentes' | 'todos' | InactivePastoringStatus
                  )
                }
                className="min-h-[38px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="pendentes">Em aberto (Sem atuar + Acompanhando)</option>
                <option value="todos">Todos os registros</option>
                <option value="inativo">Somente Inativos / Sem atuar</option>
                <option value="em_acompanhamento">Somente Em acompanhamento</option>
                <option value="reativado">Somente Voltaram a atuar</option>
              </select>

              <select
                aria-label="Filtrar por função"
                value={roleFilter}
                onChange={(e) =>
                  setRoleFilter(e.target.value as 'todos' | InactivePastoringRole)
                }
                className="min-h-[38px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="todos">Todas as funções</option>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Records List */}
          {filteredRecords.length === 0 ? (
            <div className="rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
              <UserX className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Nenhum registro encontrado neste filtro
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Use o formulário ao lado para anotar irmãos que estão sem atuar por desânimo,
                questões de saúde ou outros motivos.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRecords.map((rec) => {
                const statusInfo = getStatusBadge(rec.status);
                const isConfirming = confirmDeleteId === rec.id;

                return (
                  <article
                    key={rec.id}
                    className="rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-base font-bold text-slate-900 dark:text-white">
                            {rec.personName}
                          </h4>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusInfo.cls}`}
                          >
                            {statusInfo.label}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          {(rec.roles || []).map((role) => (
                            <span
                              key={role}
                              className="px-2 py-0.5 rounded-lg bg-[#0e6ba8]/10 dark:bg-[#3898d4]/15 text-[#0e6ba8] dark:text-[#58b4ec] font-semibold"
                            >
                              {getRoleLabel(role)}
                            </span>
                          ))}
                          <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                            Motivo: {getReasonLabel(rec.reasonCategory)}
                          </span>
                          {rec.inactiveSince && (
                            <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono-num">
                              Desde: {rec.inactiveSince}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {rec.status !== 'reativado' ? (
                          <button
                            type="button"
                            title="Marcar que voltou a atuar"
                            onClick={() => void handleQuickStatusChange(rec, 'reativado')}
                            className="min-h-[36px] px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Voltou a atuar</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            title="Reabrir acompanhamento"
                            onClick={() => void handleQuickStatusChange(rec, 'em_acompanhamento')}
                            className="min-h-[36px] px-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/40 dark:hover:bg-sky-900/50 text-sky-700 dark:text-sky-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Reabrir</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setDraft({
                              id: rec.id,
                              participantId: rec.participantId || '',
                              personName: rec.personName,
                              roles: rec.roles.length > 0 ? rec.roles : ['publicador'],
                              reasonCategory: rec.reasonCategory,
                              status: rec.status,
                              inactiveSince: rec.inactiveSince || '',
                              shepherdAssigned: rec.shepherdAssigned || '',
                              notes: rec.notes || '',
                            });
                            setFormError(null);
                          }}
                          className="min-h-[36px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>

                        {!isConfirming ? (
                          <button
                            type="button"
                            aria-label={`Remover registro de ${rec.personName}`}
                            onClick={() => setConfirmDeleteId(rec.id)}
                            className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === rec.id}
                              onClick={() => void handleDeleteConfirmed(rec.id)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                            >
                              {deletingId === rec.id ? '...' : 'Excluir'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[34px] px-2 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-medium cursor-pointer"
                            >
                              Não
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {rec.notes && (
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed bg-slate-50/80 dark:bg-slate-800/50 rounded-xl p-3 border border-slate-200/70 dark:border-slate-700/70">
                        {rec.notes}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                      <span>
                        {rec.shepherdAssigned
                          ? `Acompanhamento: ${rec.shepherdAssigned}`
                          : 'Acompanhante não definido'}
                      </span>
                      <span>Atualizado por {rec.updatedByName || 'Ancião'}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
