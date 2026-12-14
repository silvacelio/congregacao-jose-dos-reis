import { jsPDF } from 'jspdf';
import {
  CircuitVisitReport,
  S61ChecklistMap,
  S61DetailsMap,
  S61QuestionsMap,
  SecretaryTableRowEntry,
} from '../types';

export interface SecretaryTable14RowDef {
  key: string;
  label: string;
  requiresNames: boolean;
  defaultNamesNote?: string;
}

export const SECRETARY_TABLE_14_ROWS: SecretaryTable14RowDef[] = [
  { key: 'irregulares', label: '*Irregulares', requiresNames: true },
  { key: 'inativos_6m', label: '*Inativos (nesses 6 meses)', requiresNames: true },
  { key: 'inativos_antigos', label: 'Inativos antigos', requiresNames: false },
  { key: 'reativados', label: '*Reativados', requiresNames: true },
  { key: 'repreendidos', label: 'Repreendidos', requiresNames: false },
  { key: 'readmitidos', label: '*Readmitidos', requiresNames: true },
  { key: 'removidos_semestre', label: 'Removidos (nesse semestre)', requiresNames: false },
  { key: 'novo_p_nao_batizado', label: '*Novo P. Não Batizado', requiresNames: true },
  { key: 'novos_batizados', label: '*Novos Batizados', requiresNames: true },
  { key: 'total_anciaos', label: 'Total de Anciãos', requiresNames: false },
  { key: 'total_servos', label: 'Total de Servos', requiresNames: false },
  { key: 'novos_p_regulares', label: '*Novos P. Regulares', requiresNames: true },
  { key: 'total_p_regulares', label: 'Total de P. Regulares', requiresNames: false },
  {
    key: 'p_auxiliar_semestre',
    label: 'P. Auxiliar (semestre)',
    requiresNames: false,
    defaultNamesNote: '• Total de irmãos diferentes',
  },
  {
    key: 'numero_total',
    label: 'Número Total : (Publicadores + P. Regulares)',
    requiresNames: false,
  },
];

export interface S61ChecklistItemDef {
  key: string;
  label: string;
  detailKey?: string;
  detailLabel?: string;
  detailPlaceholder?: string;
}

export interface S61ChecklistSectionDef {
  id: string;
  title: string;
  subtitle?: string;
  items: S61ChecklistItemDef[];
}

export const S61_CHECKLIST_SECTIONS: S61ChecklistSectionDef[] = [
  {
    id: 'coordenador',
    title: 'Coordenador do corpo de anciãos',
    subtitle:
      'Recapitule o capítulo 15 do Pastoreiem. Providencie este formulário e todos os itens abaixo até a terça-feira em que a visita começa.',
    items: [
      {
        key: 'coord_recomendacoes',
        label:
          'Nomes dos irmãos recomendados para designação ou cancelamento (S-62 enviado pelo menos um mês antes; S-21 disponíveis). [sfg cap. 5 pars. 4-6]',
        detailKey: 'recomendacoes',
        detailLabel: 'Nomes recomendados para designação ou cancelamento',
        detailPlaceholder: 'Ex.: Fulano (Servo Ministerial), Beltrano (Ancião)...',
      },
      {
        key: 'coord_assuntos_pauta',
        label: 'Lista de assuntos sugeridos para incluir na pauta da reunião com os anciãos. (sfg cap. 1 par. 5)',
        detailKey: 'assuntosPauta',
        detailLabel: 'Assuntos sugeridos para a pauta',
        detailPlaceholder: 'Assuntos para tratar na reunião com o corpo de anciãos...',
      },
      {
        key: 'coord_pastoreio',
        label:
          'Lista dos irmãos que vão receber uma visita de pastoreio do superintendente de circuito (e ancião/servo acompanhante, se disponível).',
        detailKey: 'pastoreio',
        detailLabel: 'Irmãos para visita de pastoreio',
        detailPlaceholder: 'Liste os irmãos / famílias e acompanhante...',
      },
      {
        key: 'coord_anfitriao',
        label:
          'Nome e informações de contato do anfitrião do superintendente de circuito, se ele tiver pedido hospedagem para a semana da visita. (sfg cap. 15 par. 3)',
        detailKey: 'anfitriao',
        detailLabel: 'Anfitrião e contato',
        detailPlaceholder: 'Nome e telefone/endereço do anfitrião...',
      },
      {
        key: 'coord_almocos',
        label:
          'Nomes dos publicadores que vão dar almoço para o superintendente de circuito e sua esposa. (sfg cap. 15 par. 4)',
        detailKey: 'almocos',
        detailLabel: 'Escala de almoços (Terça a Domingo)',
        detailPlaceholder: 'Ex.: Terça: ... | Quarta: ... | Quinta: ...',
      },
    ],
  },
  {
    id: 'secretario',
    title: 'Peça para o secretário os seguintes itens',
    items: [
      { key: 'sec_s21', label: 'Registros de Publicador de Congregação (S-21)' },
      { key: 'sec_s88', label: 'Registros de Assistência às Reuniões Congregacionais (S-88)' },
      {
        key: 'sec_contas_cong',
        label:
          'Arquivo corrente das contas, pasta de aprovações permanentes da congregação e os dois últimos relatórios de verificação das contas.',
      },
      {
        key: 'sec_contas_comissao',
        label:
          'Arquivo corrente das contas, pasta de aprovações permanentes e os dois últimos relatórios da Comissão de Funcionamento do Salão do Reino (se aplicável).',
      },
      {
        key: 'sec_contatos',
        label: 'Informações de contato de todos os publicadores (sfg cap. 11 par. 3 pt. 1)',
      },
    ],
  },
  {
    id: 'servico',
    title: 'Peça para o superintendente de serviço os seguintes itens',
    items: [
      { key: 'serv_s13', label: 'Registros de Designação de Território (S-13)' },
      {
        key: 'serv_s28',
        label:
          'Movimento Mensal de Publicações (S-28) ou relatório de inventário impresso a partir do JW Hub.',
      },
      {
        key: 'serv_territorios',
        label:
          'Territórios variados para uso na semana da visita (incluindo locais, horários e participantes do testemunho público, se houver).',
      },
      {
        key: 'serv_campo_trabalho',
        label:
          'Lista dos irmãos que vão trabalhar com o superintendente de circuito e sua esposa nos períodos indicados por ele.',
        detailKey: 'trabalhoCampo',
        detailLabel: 'Irmãos para trabalhar no campo nos períodos indicados',
        detailPlaceholder: 'Ex.: Quarta manhã: ... | Sexta manhã: ...',
      },
    ],
  },
];

export interface S61QuestionDef {
  key: string;
  number: number;
  text: string;
  allowNA: boolean;
}

export const S61_QUESTIONS_LIST: S61QuestionDef[] = [
  {
    key: 'q1',
    number: 1,
    allowNA: false,
    text: 'As informações de contato do coordenador do corpo de anciãos e do secretário que aparecem no JW Hub estão atualizadas?',
  },
  {
    key: 'q2',
    number: 2,
    allowNA: false,
    text: 'A congregação tem uma resolução aprovada para fazer donativos mensais para a obra mundial?',
  },
  {
    key: 'q3',
    number: 3,
    allowNA: true,
    text: 'Os registros em “Pessoas da congregação” estão atualizados de acordo com o documento Instruções sobre Como Usar o JW Hub (S-135)? (sfg cap. 14 pars. 3-4) Isso é importante principalmente quando se decide que um publicador não tem mais permissão para enviar petições.',
  },
  {
    key: 'q4',
    number: 4,
    allowNA: true,
    text: 'Betel foi informado sobre qualquer cancelamento de pioneiros regulares, ou se algum pioneiro mudou de nome ou de congregação?',
  },
  {
    key: 'q5',
    number: 5,
    allowNA: true,
    text: 'Betel foi informado sobre as remoções ou dissociações que aconteceram na congregação desde a última visita?',
  },
  {
    key: 'q6',
    number: 6,
    allowNA: true,
    text: 'Betel foi informado sobre o falecimento ou a readmissão de algum removido ou dissociado?',
  },
  {
    key: 'q7',
    number: 7,
    allowNA: true,
    text: 'O progresso espiritual de publicadores que estão com restrições impostas por uma comissão de anciãos está sendo acompanhado de perto?',
  },
  {
    key: 'q8',
    number: 8,
    allowNA: true,
    text: 'O Departamento de Serviço ou o Escritório de Betel foi contatado para dar orientações se alguém que serve em qualquer uma das modalidades alistadas no Pastoreiem, capítulo 6, parágrafos 12 e 13, foi acusado de um pecado grave ou confessou ter cometido algum pecado grave desde a última visita?',
  },
  {
    key: 'q9',
    number: 9,
    allowNA: true,
    text: 'As cartas de apresentação de todos os publicadores que se mudaram para outra congregação foram enviadas?',
  },
  {
    key: 'q10',
    number: 10,
    allowNA: false,
    text: 'As orientações do Pastoreiem, capítulo 17, parágrafos 2-6 e 13-15, sobre o arquivo da congregação e as orientações do Adendo do Pastoreiem (sfga) sobre verificação dos registros da congregação estão sendo seguidas?',
  },
  {
    key: 'q11',
    number: 11,
    allowNA: true,
    text: 'Betel foi informado sobre qualquer mudança no grupo de recebimento de publicações?',
  },
  {
    key: 'q12',
    number: 12,
    allowNA: false,
    text: 'O corpo de anciãos está seguindo as últimas orientações sobre fazer preparativos para desastres, o que inclui manter uma lista atualizada com as informações de contato de emergência de todos os publicadores? (sfg cap. 11 par. 3)',
  },
  {
    key: 'q13',
    number: 13,
    allowNA: true,
    text: 'Se algum Relatório de Incidentes (TO-5) foi enviado para Betel desde a última visita, foram tomadas todas as ações necessárias para se evitar que o incidente se repita? (sfg cap. 13 par. 13)',
  },
  {
    key: 'q14',
    number: 14,
    allowNA: true,
    text: 'Os anciãos sabem de algum publicador preso que não está recebendo ajuda espiritual e já informaram a congregação de contato sobre esse publicador?',
  },
  {
    key: 'q15',
    number: 15,
    allowNA: true,
    text: 'Existem arranjos definidos para cuidar de publicadores que moram em locais remotos?',
  },
];

export const S61_CHECKLIST_KEYS = S61_CHECKLIST_SECTIONS.flatMap((s) =>
  s.items.map((i) => i.key)
);
export const S61_DETAIL_KEYS = S61_CHECKLIST_SECTIONS.flatMap((s) =>
  s.items.map((i) => i.detailKey).filter((k): k is string => Boolean(k))
);
export const S61_QUESTION_KEYS = S61_QUESTIONS_LIST.map((q) => q.key);

export function hasSecretaryTableData(rows?: SecretaryTableRowEntry[]): boolean {
  if (!Array.isArray(rows) || rows.length === 0) return false;
  return rows.some((r) => Boolean(r.count?.trim() || r.names?.trim()));
}

export function hasS61ChecklistData(
  checklist?: S61ChecklistMap,
  details?: S61DetailsMap
): boolean {
  const hasChecked = Boolean(
    checklist && Object.values(checklist).some((v) => v === true)
  );
  const hasDetails = Boolean(
    details && Object.values(details).some((v) => typeof v === 'string' && v.trim().length > 0)
  );
  return hasChecked || hasDetails;
}

export function hasS61QuestionsData(questions?: S61QuestionsMap): boolean {
  if (!questions) return false;
  return Object.values(questions).some((v) => v === 'S' || v === 'N' || v === 'NA');
}

const PT_MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export function formatVisitPeriodLabel(visitDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((visitDate || '').trim());
  if (!match) return 'Visita Registrada';
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const monthName = PT_MONTHS[monthIdx];
  if (!monthName) return year;
  return `${monthName} ${year}`;
}

export function formatVisitDateBr(visitDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((visitDate || '').trim());
  if (!match) return visitDate || '—';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatStatDisplay(val?: number): string {
  if (val === undefined || val === null || Number.isNaN(val)) return '—';
  return Number.isInteger(val)
    ? String(val)
    : val.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

function formatQuestionAnswerBadge(ans?: string): string {
  if (ans === 'S') return 'SIM';
  if (ans === 'N') return 'NÃO';
  if (ans === 'NA') return 'N/A';
  return '—';
}

export function generateCircuitVisitPdf(visit: CircuitVisitReport): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentW = pageW - marginX * 2;
  let y = 18;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageH - 16) {
      doc.addPage();
      y = 18;
    }
  };

  // Header band
  doc.setFillColor(14, 107, 168);
  doc.rect(marginX, y, contentW, 18, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('RELATÓRIO DA VISITA DO SUPERINTENDENTE DE CIRCUITO', pageW / 2, y + 8, {
    align: 'center',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `${visit.congregationName || 'Congregação José dos Reis'}  •  ${visit.periodLabel || formatVisitPeriodLabel(visit.visitDate)}`,
    pageW / 2,
    y + 14,
    { align: 'center' }
  );
  y += 24;

  const drawSectionTitle = (title: string) => {
    ensureSpace(14);
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.rect(marginX, y, contentW, 7.5, 'FD');
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(title, marginX + 3, y + 5.1);
    y += 10.5;
  };

  const drawKeyValue = (label: string, value: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    const labelText = `${label}: `;
    const labelW = doc.getTextWidth(labelText);
    const lines = doc.splitTextToSize(value || '—', contentW - labelW - 2) as string[];
    ensureSpace(lines.length * 4.8 + 3);
    doc.text(labelText, marginX, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    lines.forEach((line, idx) => {
      doc.text(line, idx === 0 ? marginX + labelW : marginX, y + idx * 4.8);
    });
    y += lines.length * 4.8 + 2.2;
  };

  const drawTextBlock = (label: string, text: string) => {
    const clean = (text || '').trim() || 'Nenhum registro informado.';
    const lines = doc.splitTextToSize(clean, contentW - 4) as string[];
    ensureSpace(10 + lines.length * 4.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(14, 107, 168);
    doc.text(label, marginX, y);
    y += 4.8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    lines.forEach((line) => {
      ensureSpace(5);
      doc.text(line, marginX + 1, y);
      y += 4.6;
    });
    y += 3.5;
  };

  // Section 1: Dados da Visita
  drawSectionTitle('1. DADOS DA VISITA');
  drawKeyValue('Data da Visita', formatVisitDateBr(visit.visitDate));
  drawKeyValue('Período de Referência', visit.periodLabel || formatVisitPeriodLabel(visit.visitDate));
  drawKeyValue('Superintendente de Circuito', visit.circuitOverseerName || 'Não informado');
  drawKeyValue('Congregação', visit.congregationName || 'Congregação José dos Reis');
  if (visit.generalNotes.trim()) {
    drawTextBlock('Observações Gerais', visit.generalNotes);
  } else {
    y += 2;
  }

  // Section 2: Estatísticas da Visita
  drawSectionTitle('2. ESTATÍSTICAS DA VISITA');
  const statsRows: [string, string][] = [
    ['Assistência — Reunião do Meio de Semana', formatStatDisplay(visit.midweekAttendance)],
    [
      'Assistência — Reunião Pública e Estudo de A Sentinela',
      formatStatDisplay(visit.weekendAttendance),
    ],
    ['Média de Publicadores', formatStatDisplay(visit.avgPublishers)],
    ['Média de Pioneiros Regulares', formatStatDisplay(visit.avgRegularPioneers)],
    ['Média de Pioneiros Auxiliares', formatStatDisplay(visit.avgAuxiliaryPioneers)],
    ['Número Total de Publicadores', formatStatDisplay(visit.totalPublishers)],
    ['Número Total de Pioneiros Regulares', formatStatDisplay(visit.totalRegularPioneers)],
    ['Número Total de Pioneiros Auxiliares', formatStatDisplay(visit.totalAuxiliaryPioneers)],
  ];

  const col1W = contentW * 0.74;
  const col2W = contentW - col1W;
  statsRows.forEach(([label, val], idx) => {
    ensureSpace(7.5);
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(marginX, y, col1W, 7.2, 'FD');
    doc.rect(marginX + col1W, y, col2W, 7.2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(30, 41, 59);
    doc.text(label, marginX + 3, y + 4.9);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(val, marginX + col1W + col2W - 3, y + 4.9, { align: 'right' });
    y += 7.2;
  });
  y += 6;

  // Section 3: Comentários e Observações
  drawSectionTitle('3. COMENTÁRIOS E OBSERVAÇÕES');
  drawTextBlock('Pontos Positivos', visit.positivePoints);
  drawTextBlock('Sugestões Recebidas', visit.suggestionsReceived);
  drawTextBlock('Acompanhamentos Necessários', visit.followUpsNeeded);

  // Section 4: Tabela 14 do Secretário
  if (hasSecretaryTableData(visit.secretaryTable)) {
    drawSectionTitle('4. QUADRO DO SECRETÁRIO — INFORMAÇÕES COMPLEMENTARES');
    const c1 = contentW * 0.41;
    const c2 = contentW * 0.14;
    const c3 = contentW - c1 - c2;

    const drawTableHeader = () => {
      ensureSpace(9);
      doc.setFillColor(2, 132, 199);
      doc.setDrawColor(14, 116, 144);
      doc.rect(marginX, y, c1, 7, 'FD');
      doc.rect(marginX + c1, y, c2, 7, 'FD');
      doc.rect(marginX + c1 + c2, y, c3, 7, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(255, 255, 255);
      doc.text('Situação', marginX + 2.5, y + 4.7);
      doc.text('Quant.', marginX + c1 + c2 / 2, y + 4.7, { align: 'center' });
      doc.text('NOMES', marginX + c1 + c2 + 2.5, y + 4.7);
      y += 7;
    };

    drawTableHeader();
    const rowByKey = new Map((visit.secretaryTable || []).map((r) => [r.key, r]));

    SECRETARY_TABLE_14_ROWS.forEach((def, idx) => {
      const saved = rowByKey.get(def.key);
      const countText = (saved?.count || '').trim() || '—';
      const rawNames = (saved?.names || '').trim();
      const namesText = rawNames
        ? def.defaultNamesNote
          ? `${def.defaultNamesNote}: ${rawNames}`
          : rawNames
        : def.defaultNamesNote || '—';

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.3);
      const labelLines = doc.splitTextToSize(def.label, c1 - 4) as string[];
      const namesLines = doc.splitTextToSize(namesText, c3 - 4) as string[];
      const maxLines = Math.max(labelLines.length, namesLines.length, 1);
      const rowH = Math.max(6.8, maxLines * 4.1 + 2.4);

      if (y + rowH > pageH - 16) {
        doc.addPage();
        y = 18;
        drawTableHeader();
      }

      doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
      doc.setDrawColor(203, 213, 225);
      doc.rect(marginX, y, c1, rowH, 'FD');
      doc.rect(marginX + c1, y, c2, rowH, 'FD');
      doc.rect(marginX + c1 + c2, y, c3, rowH, 'FD');

      doc.setFont('helvetica', def.requiresNames || def.key === 'numero_total' ? 'bold' : 'normal');
      doc.setTextColor(15, 23, 42);
      labelLines.forEach((line, li) => {
        doc.text(line, marginX + 2.5, y + 4.4 + li * 4.1);
      });

      doc.setFont('helvetica', 'bold');
      doc.text(countText, marginX + c1 + c2 / 2, y + 4.4, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(rawNames ? 15 : 100, rawNames ? 23 : 116, rawNames ? 42 : 139);
      namesLines.forEach((line, ni) => {
        doc.text(line, marginX + c1 + c2 + 2.5, y + 4.4 + ni * 4.1);
      });

      y += rowH;
    });
    y += 6;
  }

  // Section 5: Formulário S-61-T Checklist
  if (hasS61ChecklistData(visit.s61Checklist, visit.s61Details)) {
    drawSectionTitle('5. FORMULÁRIO S-61-T (12/25) — INFORMAÇÕES PARA A VISITA');
    S61_CHECKLIST_SECTIONS.forEach((section) => {
      ensureSpace(9);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(14, 107, 168);
      doc.text(section.title, marginX, y);
      y += 5;

      section.items.forEach((item) => {
        const checked = Boolean(visit.s61Checklist?.[item.key]);
        const detailText = item.detailKey ? (visit.s61Details?.[item.detailKey] || '').trim() : '';
        const box = checked ? '[X]' : '[ ]';
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        const itemLines = doc.splitTextToSize(`${box} ${item.label}`, contentW - 4) as string[];
        ensureSpace(itemLines.length * 4.2 + (detailText ? 8 : 2));
        doc.setTextColor(checked ? 22 : 51, checked ? 101 : 65, checked ? 52 : 85);
        itemLines.forEach((line) => {
          doc.text(line, marginX + 2, y);
          y += 4.1;
        });

        if (detailText) {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(8.3);
          doc.setTextColor(15, 23, 42);
          const detLines = doc.splitTextToSize(
            `${item.detailLabel || 'Detalhes'}: ${detailText}`,
            contentW - 10
          ) as string[];
          detLines.forEach((line) => {
            ensureSpace(4.2);
            doc.text(line, marginX + 7, y);
            y += 4.0;
          });
        }
        y += 1.4;
      });
      y += 2.5;
    });
  }

  // Section 6: Formulário S-61-T Perguntas (Página 2)
  if (hasS61QuestionsData(visit.s61Questions)) {
    drawSectionTitle('6. FORMULÁRIO S-61-T (12/25) — QUESTIONÁRIO (PÁGINA 2)');
    S61_QUESTIONS_LIST.forEach((q) => {
      const ans = visit.s61Questions?.[q.key] || '';
      const badge = `[${formatQuestionAnswerBadge(ans)}]`;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const qLines = doc.splitTextToSize(`${q.number}. ${q.text}`, contentW - 22) as string[];
      ensureSpace(Math.max(6, qLines.length * 4.1 + 2.5));

      doc.setFont('helvetica', 'bold');
      if (ans === 'S') doc.setTextColor(22, 163, 74);
      else if (ans === 'N') doc.setTextColor(220, 38, 38);
      else doc.setTextColor(71, 85, 105);
      doc.text(badge, marginX + 1, y);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 41, 59);
      qLines.forEach((line) => {
        doc.text(line, marginX + 16, y);
        y += 4.1;
      });
      y += 1.8;
    });
  }

  // Footer on each page
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${visit.congregationName || 'Congregação José dos Reis'} — Histórico da Visita do Superintendente de Circuito (Pág. ${p}/${pageCount})`,
      pageW / 2,
      pageH - 8,
      { align: 'center' }
    );
  }

  const safePeriod = (visit.periodLabel || visit.visitDate || 'Visita')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 40);
  const fileName = `Relatorio_Visita_Superintendente_${safePeriod}.pdf`;
  doc.save(fileName);
  return fileName;
}

export function buildCircuitVisitPlainText(visit: CircuitVisitReport): string {
  const period = visit.periodLabel || formatVisitPeriodLabel(visit.visitDate);
  const congregation = visit.congregationName || 'Congregação José dos Reis';
  const overseer = visit.circuitOverseerName || 'Não informado';
  const line = '====================================================';
  const sub = '----------------------------------------------------';

  const parts: string[] = [
    line,
    'RELATÓRIO DA VISITA DO SUPERINTENDENTE DE CIRCUITO',
    `${congregation} — ${period}`,
    line,
    '',
    '1. DADOS DA VISITA',
    sub,
    `Data da Visita: ${formatVisitDateBr(visit.visitDate)}`,
    `Período no Histórico: ${period}`,
    `Superintendente de Circuito: ${overseer}`,
    `Congregação: ${congregation}`,
    `Observações Gerais:\n${(visit.generalNotes || '').trim() || 'Nenhum registro informado.'}`,
    '',
    '2. ESTATÍSTICAS DA VISITA',
    sub,
    `Assistência — Reunião do Meio de Semana: ${formatStatDisplay(visit.midweekAttendance)}`,
    `Assistência — Reunião Pública e Estudo de A Sentinela: ${formatStatDisplay(visit.weekendAttendance)}`,
    `Média de Publicadores: ${formatStatDisplay(visit.avgPublishers)}`,
    `Média de Pioneiros Regulares: ${formatStatDisplay(visit.avgRegularPioneers)}`,
    `Média de Pioneiros Auxiliares: ${formatStatDisplay(visit.avgAuxiliaryPioneers)}`,
    `Número Total de Publicadores: ${formatStatDisplay(visit.totalPublishers)}`,
    `Número Total de Pioneiros Regulares: ${formatStatDisplay(visit.totalRegularPioneers)}`,
    `Número Total de Pioneiros Auxiliares: ${formatStatDisplay(visit.totalAuxiliaryPioneers)}`,
    '',
    '3. COMENTÁRIOS E OBSERVAÇÕES',
    sub,
    `Pontos Positivos:\n${(visit.positivePoints || '').trim() || 'Nenhum registro informado.'}`,
    '',
    `Sugestões Recebidas:\n${(visit.suggestionsReceived || '').trim() || 'Nenhum registro informado.'}`,
    '',
    `Acompanhamentos Necessários:\n${(visit.followUpsNeeded || '').trim() || 'Nenhum registro informado.'}`,
  ];

  if (hasSecretaryTableData(visit.secretaryTable)) {
    const rowByKey = new Map((visit.secretaryTable || []).map((r) => [r.key, r]));
    parts.push('', '4. QUADRO DO SECRETÁRIO — INFORMAÇÕES COMPLEMENTARES', sub);
    SECRETARY_TABLE_14_ROWS.forEach((def) => {
      const saved = rowByKey.get(def.key);
      const count = (saved?.count || '').trim() || '—';
      const names = (saved?.names || '').trim();
      const extra = names ? ` | Nomes: ${names}` : def.defaultNamesNote ? ` (${def.defaultNamesNote})` : '';
      parts.push(`• ${def.label}: ${count}${extra}`);
    });
  }

  if (hasS61ChecklistData(visit.s61Checklist, visit.s61Details)) {
    parts.push('', '5. FORMULÁRIO S-61-T (12/25) — ITENS PARA A VISITA', sub);
    S61_CHECKLIST_SECTIONS.forEach((section) => {
      parts.push(`[${section.title}]`);
      section.items.forEach((item) => {
        const checked = Boolean(visit.s61Checklist?.[item.key]);
        parts.push(`${checked ? '[X]' : '[ ]'} ${item.label}`);
        const detail = item.detailKey ? (visit.s61Details?.[item.detailKey] || '').trim() : '';
        if (detail) {
          parts.push(`    -> ${item.detailLabel || 'Detalhes'}: ${detail}`);
        }
      });
      parts.push('');
    });
  }

  if (hasS61QuestionsData(visit.s61Questions)) {
    parts.push('', '6. FORMULÁRIO S-61-T (12/25) — QUESTIONÁRIO (PÁGINA 2)', sub);
    S61_QUESTIONS_LIST.forEach((q) => {
      const ans = formatQuestionAnswerBadge(visit.s61Questions?.[q.key]);
      parts.push(`${q.number}. [${ans}] ${q.text}`);
    });
  }

  parts.push('', line);
  return parts.join('\n');
}

export function downloadCircuitVisitTxt(visit: CircuitVisitReport): string {
  const content = buildCircuitVisitPlainText(visit);
  const safePeriod = (visit.periodLabel || visit.visitDate || 'Visita')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 40);
  const fileName = `Relatorio_Visita_Superintendente_${safePeriod}.txt`;

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}
