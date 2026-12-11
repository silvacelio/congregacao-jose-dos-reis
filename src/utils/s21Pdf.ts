import { jsPDF } from 'jspdf';
import { MeetingAttendance, ServiceReport } from '../types';
import { canonicalPublisherKey } from './workbookTemplates';

export interface S21ServiceYearOption {
  id: string; // e.g. "2026-2027"
  label: string; // e.g. "Ano de Serviço 2026–2027"
  months: { value: string; label: string; shortLabel: string }[];
}

const PT_MONTH_NAMES = [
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

export function getServiceYearOptions(): S21ServiceYearOption[] {
  const years = [2025, 2026, 2027];
  return years.map((startYear) => {
    const endYear = startYear + 1;
    const months: { value: string; label: string; shortLabel: string }[] = [];
    for (let i = 0; i < 12; i += 1) {
      const m = ((8 + i) % 12) + 1; // 9..12, then 1..8
      const y = m >= 9 ? startYear : endYear;
      const value = `${y}-${String(m).padStart(2, '0')}`;
      const name = PT_MONTH_NAMES[m - 1];
      months.push({
        value,
        label: `${name} de ${y}`,
        shortLabel: `${name}/${String(y).slice(-2)}`,
      });
    }
    return {
      id: `${startYear}-${endYear}`,
      label: `Ano de Serviço ${startYear}–${endYear}`,
      months,
    };
  });
}

export function getDefaultServiceYearId(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const startYear = m >= 9 ? y : y - 1;
  if (startYear <= 2025) return '2025-2026';
  if (startYear === 2026) return '2026-2027';
  return '2027-2028';
}

export interface S21CardPublisherInfo {
  key: string;
  name: string;
  privilege: 'Ancião' | 'Servo Ministerial' | 'Pioneiro Regular' | 'Publicador';
  isRegularPioneer: boolean;
  isElderRole: boolean;
  isServantRole: boolean;
  groupName: string;
}

export interface S21MonthSummaryRow {
  monthKey: string;
  monthLabel: string;
  participated: boolean | null;
  bibleStudies: number;
  isAuxiliaryPioneer: boolean;
  hours: number;
  observations: string;
  reportCount: number;
  latestReport: ServiceReport | null;
}

export function buildS21CardRows(
  publisherKey: string,
  reports: ServiceReport[],
  serviceYear: S21ServiceYearOption
): {
  rows: S21MonthSummaryRow[];
  activeMonths: number;
  auxPioneerMonths: number;
  totalHours: number;
  totalStudies: number;
} {
  const byMonth = new Map<string, ServiceReport[]>();
  for (const r of reports) {
    if (canonicalPublisherKey(r.publisherName) !== publisherKey) continue;
    const arr = byMonth.get(r.month) ?? [];
    arr.push(r);
    byMonth.set(r.month, arr);
  }

  let activeMonths = 0;
  let auxPioneerMonths = 0;
  let totalHours = 0;
  let totalStudies = 0;

  const rows: S21MonthSummaryRow[] = serviceYear.months.map((m) => {
    const matched = byMonth.get(m.value) ?? [];
    // Reports are sorted newest-first in App.tsx, or pick latest by createdAt
    const latest = matched[0] ?? null;
    if (!latest) {
      return {
        monthKey: m.value,
        monthLabel: m.label,
        participated: null,
        bibleStudies: 0,
        isAuxiliaryPioneer: false,
        hours: 0,
        observations: '',
        reportCount: 0,
        latestReport: null,
      };
    }

    if (latest.participated) activeMonths += 1;
    if (latest.isAuxiliaryPioneer) auxPioneerMonths += 1;
    const hrs = Number(latest.hours) || 0;
    const std = Number(latest.bibleStudies) || 0;
    totalHours += hrs;
    totalStudies += std;

    return {
      monthKey: m.value,
      monthLabel: m.label,
      participated: latest.participated,
      bibleStudies: std,
      isAuxiliaryPioneer: latest.isAuxiliaryPioneer,
      hours: hrs,
      observations: latest.observations || '',
      reportCount: matched.length,
      latestReport: latest,
    };
  });

  return {
    rows,
    activeMonths,
    auxPioneerMonths,
    totalHours,
    totalStudies,
  };
}

function drawS21CardPage(
  doc: jsPDF,
  publisher: S21CardPublisherInfo,
  reports: ServiceReport[],
  serviceYear: S21ServiceYearOption
) {
  const pageW = doc.internal.pageSize.getWidth(); // 210mm A4
  const margin = 14;
  const contentW = pageW - margin * 2;
  let y = 16;

  // Header
  doc.setFillColor(14, 107, 168);
  doc.roundedRect(margin, y, contentW, 18, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('REGISTRO DE PUBLICADOR DE CONGREGAÇÃO (S-21)', margin + 4, y + 7.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Congregação José dos Reis  ·  ${serviceYear.label}`, margin + 4, y + 13.5);
  y += 23;

  // Publisher metadata box
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentW, 24, 2, 2, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Nome: ${publisher.name}`, margin + 4, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Grupo de Serviço: ${publisher.groupName || 'Sem grupo definido'}`, margin + 4, y + 14);

  const checkBox = (checked: boolean) => (checked ? '[X]' : '[  ]');
  const rolesLine = `${checkBox(publisher.isElderRole)} Ancião    ${checkBox(
    publisher.isServantRole
  )} Servo Ministerial    ${checkBox(publisher.isRegularPioneer)} Pioneiro Regular`;
  doc.text(`Designações / Privilégios: ${rolesLine}`, margin + 4, y + 20);
  y += 30;

  // Table header
  const colWidths = [42, 24, 24, 28, 20, contentW - 138]; // sum = contentW (182mm)
  const headers = [
    'Mês',
    'Participou',
    'Estudos',
    'Pion. Auxiliar',
    'Horas',
    'Observações',
  ];

  const drawTableHeader = (topY: number) => {
    doc.setFillColor(226, 232, 240);
    doc.setDrawColor(148, 163, 184);
    doc.rect(margin, topY, contentW, 9, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    let cx = margin;
    headers.forEach((h, idx) => {
      doc.text(h, cx + 2, topY + 6);
      if (idx > 0) {
        doc.line(cx, topY, cx, topY + 9);
      }
      cx += colWidths[idx];
    });
  };

  drawTableHeader(y);
  y += 9;

  const summary = buildS21CardRows(publisher.key, reports, serviceYear);

  summary.rows.forEach((row, index) => {
    const rowH = 10;
    doc.setFillColor(index % 2 === 0 ? 255 : 248, index % 2 === 0 ? 255 : 250, index % 2 === 0 ? 255 : 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, y, contentW, rowH, 'FD');

    let cx = margin;
    colWidths.forEach((w, idx) => {
      if (idx > 0) doc.line(cx, y, cx, y + rowH);
      cx += w;
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(15, 23, 42);

    const colTexts = [
      row.monthLabel,
      row.participated === null ? '—' : row.participated ? 'Sim' : 'Não',
      row.latestReport && row.bibleStudies > 0 ? String(row.bibleStudies) : '—',
      row.latestReport && row.isAuxiliaryPioneer ? 'Sim' : '—',
      row.latestReport && row.hours > 0 ? String(row.hours) : '—',
      row.observations ? doc.splitTextToSize(row.observations, colWidths[5] - 3)[0] || '' : '',
    ];

    cx = margin;
    colTexts.forEach((txt, idx) => {
      if (idx === 2 || idx === 4) {
        doc.text(txt, cx + colWidths[idx] - 3, y + 6.5, { align: 'right' });
      } else {
        doc.text(txt, cx + 2, y + 6.5);
      }
      cx += colWidths[idx];
    });

    y += rowH;
  });

  // Totals row
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(16, 185, 129);
  doc.rect(margin, y, contentW, 11, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(6, 95, 70);

  const avgHours =
    summary.activeMonths > 0
      ? (summary.totalHours / summary.activeMonths).toFixed(1).replace('.', ',')
      : '0,0';

  let cx = margin;
  doc.text('TOTAIS DO ANO', cx + 2, y + 7);
  cx += colWidths[0];
  doc.text(`${summary.activeMonths}/12 meses`, cx + 2, y + 7);
  cx += colWidths[1];
  doc.text(String(summary.totalStudies), cx + colWidths[2] - 3, y + 7, { align: 'right' });
  cx += colWidths[2];
  doc.text(`${summary.auxPioneerMonths}x`, cx + 2, y + 7);
  cx += colWidths[3];
  doc.text(String(summary.totalHours), cx + colWidths[4] - 3, y + 7, { align: 'right' });
  cx += colWidths[4];
  doc.text(`Média horas/mês ativo: ${avgHours}`, cx + 2, y + 7);
  y += 18;

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  const generatedStr = new Date().toLocaleDateString('pt-BR');
  doc.text(
    `Congregação José dos Reis · Documento gerado em ${generatedStr} pelo painel unificado de relatórios.`,
    margin,
    y
  );
}

export function exportSingleS21Pdf(
  publisher: S21CardPublisherInfo,
  reports: ServiceReport[],
  serviceYear: S21ServiceYearOption
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  drawS21CardPage(doc, publisher, reports, serviceYear);
  const safeSlug = publisher.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`cartao-s21-${safeSlug || 'publicador'}-${serviceYear.id}.pdf`);
}

export function exportBatchS21Pdf(
  publishers: S21CardPublisherInfo[],
  reports: ServiceReport[],
  serviceYear: S21ServiceYearOption,
  labelSlug = 'congregacao'
): void {
  if (publishers.length === 0) return;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  publishers.forEach((pub, idx) => {
    if (idx > 0) doc.addPage();
    drawS21CardPage(doc, pub, reports, serviceYear);
  });
  doc.save(`cartoes-s21-${labelSlug}-${serviceYear.id}.pdf`);
}

export function exportAttendancePdf(
  records: MeetingAttendance[],
  serviceYear: S21ServiceYearOption
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentW = pageW - margin * 2;
  let y = 16;

  doc.setFillColor(14, 107, 168);
  doc.roundedRect(margin, y, contentW, 18, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('ASSISTÊNCIA ÀS REUNIÕES DA CONGREGAÇÃO', margin + 4, y + 7.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Congregação José dos Reis  ·  ${serviceYear.label}`, margin + 4, y + 13.5);
  y += 24;

  const byMonth = new Map(records.map((r) => [r.monthKey, r]));
  const colWidths = [40, 22, 22, 24, 22, 22, 24]; // sum = 176? Wait: contentW is 182, add 6 to first or notes!
  colWidths[0] = 46; // sum = 46 + 22+22+24+22+22+24 = 182!

  // Group headers
  doc.setFillColor(226, 232, 240);
  doc.setDrawColor(148, 163, 184);
  doc.rect(margin, y, contentW, 9, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(30, 41, 59);
  const headers = [
    'Mês',
    'Reun. Meio',
    'Total Meio',
    'Média Meio',
    'Reun. Fim',
    'Total Fim',
    'Média Fim',
  ];
  let cx = margin;
  headers.forEach((h, idx) => {
    doc.text(h, cx + 2, y + 6);
    if (idx > 0) doc.line(cx, y, cx, y + 9);
    cx += colWidths[idx];
  });
  y += 9;

  let sumMidMeet = 0;
  let sumMidTot = 0;
  let sumWkMeet = 0;
  let sumWkTot = 0;

  serviceYear.months.forEach((m, idx) => {
    const rec = byMonth.get(m.value);
    const rowH = 10;
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, y, contentW, rowH, 'FD');

    cx = margin;
    colWidths.forEach((w, cIdx) => {
      if (cIdx > 0) doc.line(cx, y, cx, y + rowH);
      cx += w;
    });

    const midM = rec?.midweekMeetings || 0;
    const midT = rec?.midweekTotal || 0;
    const wkM = rec?.weekendMeetings || 0;
    const wkT = rec?.weekendTotal || 0;
    sumMidMeet += midM;
    sumMidTot += midT;
    sumWkMeet += wkM;
    sumWkTot += wkT;

    const midAvg = midM > 0 ? Math.round(midT / midM) : 0;
    const wkAvg = wkM > 0 ? Math.round(wkT / wkM) : 0;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(15, 23, 42);
    const vals = [
      m.label,
      rec ? String(midM) : '—',
      rec ? String(midT) : '—',
      rec && midM > 0 ? String(midAvg) : '—',
      rec ? String(wkM) : '—',
      rec ? String(wkT) : '—',
      rec && wkM > 0 ? String(wkAvg) : '—',
    ];
    cx = margin;
    vals.forEach((v, cIdx) => {
      if (cIdx === 0) {
        doc.text(v, cx + 2, y + 6.5);
      } else {
        doc.text(v, cx + colWidths[cIdx] - 3, y + 6.5, { align: 'right' });
      }
      cx += colWidths[cIdx];
    });
    y += rowH;
  });

  // Totals row
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(16, 185, 129);
  doc.rect(margin, y, contentW, 11, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(6, 95, 70);
  const yearMidAvg = sumMidMeet > 0 ? Math.round(sumMidTot / sumMidMeet) : 0;
  const yearWkAvg = sumWkMeet > 0 ? Math.round(sumWkTot / sumWkMeet) : 0;
  const totVals = [
    'TOTAIS / MÉDIA ANUAL',
    String(sumMidMeet),
    String(sumMidTot),
    String(yearMidAvg),
    String(sumWkMeet),
    String(sumWkTot),
    String(yearWkAvg),
  ];
  cx = margin;
  totVals.forEach((v, cIdx) => {
    if (cIdx === 0) {
      doc.text(v, cx + 2, y + 7.2);
    } else {
      doc.text(v, cx + colWidths[cIdx] - 3, y + 7.2, { align: 'right' });
    }
    cx += colWidths[cIdx];
  });
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Congregação José dos Reis · Relatório S-88 gerado em ${new Date().toLocaleDateString('pt-BR')}.`,
    margin,
    y
  );

  doc.save(`assistencia-reunioes-${serviceYear.id}.pdf`);
}
