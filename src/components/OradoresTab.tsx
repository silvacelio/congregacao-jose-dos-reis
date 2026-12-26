import React, { useState, useMemo, useRef } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { SpeakerAssignment } from '../types';

interface OradoresTabProps {
  isElder: boolean;
  assignments: SpeakerAssignment[];
  onSaveAssignment: (
    assignment: Omit<SpeakerAssignment, 'id'>,
    editingId?: string
  ) => Promise<void>;
  onDeleteAssignment: (id: string) => Promise<void>;
}

export const OFFICIAL_TALK_THEMES: { number: number; title: string }[] = [
  { number: 1, title: 'Você conhece bem a Deus?' },
  { number: 2, title: 'Você vai sobreviver aos últimos dias?' },
  { number: 3, title: 'Você está avançando com a organização unida de Jeová?' },
  { number: 4, title: 'Que provas temos de que Deus existe?' },
  { number: 5, title: 'Você pode ter uma família feliz!' },
  { number: 6, title: 'O Dilúvio dos dias de Noé e você' },
  { number: 7, title: 'Imite a misericórdia de Jeová' },
  { number: 8, title: 'Viva para fazer a vontade de Deus' },
  { number: 9, title: 'Escute e faça o que a Bíblia diz' },
  { number: 10, title: 'Seja honesto em tudo' },
  { number: 11, title: 'Imite a Jesus e não faça parte do mundo' },
  { number: 12, title: 'Deus quer que você respeite quem tem autoridade' },
  { number: 13, title: 'Qual o ponto de vista de Deus sobre o sexo e o casamento?' },
  { number: 14, title: 'Um povo puro e limpo honra a Jeová' },
  { number: 15, title: '‘Faça o bem a todos’' },
  { number: 16, title: 'Seja cada vez mais amigo de Jeová' },
  { number: 17, title: 'Glorifique a Deus com tudo o que você tem' },
  { number: 18, title: 'Faça de Jeová a sua fortaleza' },
  { number: 19, title: 'Como você pode saber seu futuro?' },
  { number: 20, title: 'Chegou o tempo de Deus governar o mundo?' },
  { number: 21, title: 'Dê valor ao seu lugar no Reino de Deus' },
  { number: 22, title: 'Você está usando bem o que Jeová lhe dá?' },
  { number: 23, title: 'A vida tem objetivo' },
  { number: 24, title: 'Você encontrou “uma pérola de grande valor”?' },
  { number: 25, title: 'Lute contra o espírito do mundo' },
  { number: 26, title: 'Você é importante para Deus?' },
  { number: 27, title: 'Como construir um casamento feliz' },
  { number: 28, title: 'Mostre respeito e amor no seu casamento' },
  { number: 29, title: 'As responsabilidades e recompensas de ter filhos' },
  { number: 30, title: 'Como melhorar a comunicação na família' },
  { number: 31, title: 'Você tem consciência da sua necessidade espiritual?' },
  { number: 32, title: 'Como lidar com as ansiedades da vida' },
  { number: 33, title: 'Quando vai existir verdadeira justiça?' },
  { number: 34, title: 'Você vai ser marcado para sobreviver?' },
  { number: 35, title: 'É possível viver para sempre? O que você precisa fazer?' },
  { number: 36, title: 'Será que a vida é só isso?' },
  { number: 37, title: 'Obedecer a Deus é mesmo a melhor coisa a fazer?' },
  { number: 38, title: 'Como você pode sobreviver ao fim do mundo?' },
  { number: 39, title: 'Jesus Cristo vence o mundo — Como e quando?' },
  { number: 40, title: 'O que vai acontecer em breve?' },
  { number: 41, title: 'Fiquem parados e vejam como Jeová os salvará' },
  { number: 42, title: 'O amor pode vencer o ódio?' },
  { number: 43, title: 'Tudo o que Deus nos pede é para o nosso bem' },
  { number: 44, title: 'Como os ensinos de Jesus podem ajudar você?' },
  { number: 45, title: 'Continue andando no caminho que leva à vida' },
  { number: 46, title: 'Fortaleça sua confiança em Jeová' },
  { number: 47, title: '‘Tenha fé nas boas novas’' },
  { number: 48, title: 'Seja leal a Deus mesmo quando for testado' },
  { number: 49, title: 'Será que um dia a Terra vai ser limpa?' },
  { number: 50, title: 'Como sempre tomar as melhores decisões' },
  { number: 51, title: 'Será que a verdade da Bíblia está mudando a sua vida?' },
  { number: 52, title: 'Quem é o seu Deus?' },
  { number: 53, title: 'Você pensa como Deus?' },
  { number: 54, title: 'Fortaleça sua fé em Deus e em suas promessas' },
  { number: 55, title: 'Você está fazendo um bom nome perante Deus?' },
  { number: 56, title: 'Existe um líder em quem você pode confiar?' },
  { number: 57, title: 'Você vai ser corajoso e adorar ao Deus verdadeiro?' },
  { number: 58, title: 'Quem são os verdadeiros seguidores de Cristo?' },
  { number: 59, title: '(Não use.)' },
  { number: 60, title: 'Você tem um objetivo na vida?' },
  { number: 61, title: 'Nas promessas de quem você confia?' },
  { number: 62, title: 'Onde encontrar uma esperança real para o futuro?' },
  { number: 63, title: 'É possível encontrar a verdade?' },
  { number: 64, title: 'Você ama os prazeres ou a Deus?' },
  { number: 65, title: 'Como podemos ser pacíficos num mundo cheio de ódio' },
  { number: 66, title: 'Você também vai participar na colheita?' },
  { number: 67, title: 'Medite na Bíblia e nas criações de Jeová' },
  { number: 68, title: '‘Continuem a perdoar uns aos outros liberalmente’' },
  { number: 69, title: 'Por que mostrar amor abnegado?' },
  { number: 70, title: 'Por que Deus merece sua confiança?' },
  { number: 71, title: '‘Mantenha-se desperto’ — Por que e como?' },
  { number: 72, title: 'O amor identifica os cristãos verdadeiros' },
  { number: 73, title: 'Você tem “um coração sábio”?' },
  { number: 74, title: 'Os olhos de Jeová estão em todo lugar' },
  { number: 75, title: 'Mostre que você apoia o direito de Jeová governar' },
  { number: 76, title: 'Princípios bíblicos — Podem nos ajudar a lidar com os problemas atuais?' },
  { number: 77, title: '“Sempre mostrem hospitalidade”' },
  { number: 78, title: 'Sirva a Jeová com um coração alegre' },
  { number: 79, title: 'Você vai escolher ser amigo de Deus?' },
  { number: 80, title: 'Você baseia sua esperança na ciência ou na Bíblia?' },
  { number: 81, title: 'Quem está qualificado para fazer discípulos?' },
  { number: 82, title: '(Não use.)' },
  { number: 83, title: 'Será que os cristãos precisam obedecer aos Dez Mandamentos?' },
  { number: 84, title: '(Não use.)' },
  { number: 85, title: '(Não use.)' },
  { number: 86, title: 'Como orar a Deus e ser ouvido por ele?' },
  { number: 87, title: '(Não use.)' },
  { number: 88, title: 'Por que viver de acordo com os padrões da Bíblia?' },
  { number: 89, title: 'Quem tem sede da verdade, venha!' },
  { number: 90, title: 'Faça o máximo para alcançar a verdadeira vida!' },
  { number: 91, title: 'A presença do Messias e seu domínio' },
  { number: 92, title: '(Não use.)' },
  { number: 93, title: 'Desastres naturais — Quando vão acabar?' },
  { number: 94, title: '(Não use.)' },
  { number: 95, title: 'Não seja enganado pelo ocultismo!' },
  { number: 96, title: 'O que vai acontecer com as religiões?' },
  { number: 97, title: '(Não use.)' },
  { number: 98, title: '“A cena deste mundo está mudando”' },
  { number: 99, title: 'Por que podemos confiar no que a Bíblia diz?' },
  { number: 100, title: 'Como fazer amizades fortes e verdadeiras' },
  { number: 101, title: 'Jeová é o “Grandioso Criador”' },
  { number: 102, title: 'Preste atenção à “palavra profética”' },
  { number: 103, title: 'Como você pode ter a verdadeira alegria?' },
  { number: 104, title: 'Pais, vocês estão construindo com materiais à prova de fogo?' },
  { number: 105, title: '(Não use.)' },
  { number: 106, title: '(Não use.)' },
  { number: 107, title: 'Você está treinando bem a sua consciência?' },
  { number: 108, title: 'Você pode encarar o futuro com confiança!' },
  { number: 109, title: '(Não use.)' },
  { number: 110, title: 'Deus vem primeiro na vida familiar bem-sucedida' },
  { number: 111, title: 'É possível que a humanidade seja completamente curada?' },
  { number: 112, title: 'Como mostrar amor num mundo egoísta' },
  { number: 113, title: 'Jovens — Como vocês podem ter uma vida feliz?' },
  { number: 114, title: 'Apreço pelas maravilhas da criação de Deus' },
  { number: 115, title: 'Não caia nas armadilhas de Satanás' },
  { number: 116, title: 'Escolha sabiamente com quem irá associar-se!' },
  { number: 117, title: '(Não use.)' },
  { number: 118, title: 'Olhemos os jovens do ponto de vista de Jeová' },
  { number: 119, title: '(Não use.)' },
  { number: 120, title: '(Não use.)' },
  { number: 121, title: 'Uma família mundial que será salva da destruição' },
  { number: 122, title: 'O fim das guerras — Como?' },
  { number: 123, title: 'Por que os cristãos verdadeiros têm que ser diferentes?' },
  { number: 124, title: '(Não use.)' },
  { number: 125, title: 'Por que a humanidade precisa de resgate' },
  { number: 126, title: '(Não use.)' },
  { number: 127, title: 'O que acontece quando morremos?' },
  { number: 128, title: 'É o inferno um lugar de tormento ardente?' },
  { number: 129, title: 'O que a Bíblia diz sobre a Trindade?' },
  { number: 130, title: 'Quem vai salvar o nosso planeta?' },
  { number: 131, title: 'Tome posição contra o Diabo!' },
  { number: 132, title: 'Ressurreição — A vitória sobre a morte!' },
  { number: 133, title: 'Tem importância o que cremos sobre a nossa origem?' },
  { number: 134, title: 'Será que os cristãos precisam guardar o sábado?' },
  { number: 135, title: 'A santidade da vida e do sangue' },
  { number: 136, title: 'Será que Deus aprova o uso de imagens na adoração?' },
  { number: 137, title: 'Ocorreram realmente os milagres da Bíblia?' },
  { number: 138, title: 'Viva com bom juízo num mundo depravado' },
  { number: 139, title: '(Não use.)' },
  { number: 140, title: 'Quem é realmente Jesus Cristo?' },
  { number: 141, title: '(Não use.)' },
  { number: 142, title: 'Por que refugiar-se em Jeová' },
  { number: 143, title: 'Confie no Deus de todo consolo' },
  { number: 144, title: '(Não use.)' },
  { number: 145, title: '(Não use.)' },
  { number: 146, title: 'Use a educação para louvar a Jeová' },
  { number: 147, title: 'Confie que Jeová tem o poder para nos salvar' },
  { number: 148, title: '(Não use.)' },
  { number: 149, title: '(Não use.)' },
  { number: 150, title: 'Este mundo está condenado à destruição?' },
  { number: 151, title: '(Não use.)' },
  { number: 152, title: 'Armagedom — Por que e quando?' },
  { number: 153, title: 'Tenha bem em mente o “atemorizante dia”!' },
  { number: 154, title: '(Não use.)' },
  { number: 155, title: '(Não use.)' },
  { number: 156, title: 'O Dia do Juízo — Tempo de temor ou de esperança?' },
  { number: 157, title: '(Não use.)' },
  { number: 158, title: '(Não use.)' },
  { number: 159, title: 'Como encontrar segurança num mundo perigoso' },
  { number: 160, title: 'Mantenha a identidade cristã!' },
  { number: 161, title: 'Por que Jesus sofreu e morreu?' },
  { number: 162, title: 'Seja liberto deste mundo em escuridão' },
  { number: 163, title: '(Não use.)' },
  { number: 164, title: '(Não use.)' },
  { number: 165, title: '(Não use.)' },
  { number: 166, title: 'Verdadeira fé — O que é e como mostrar' },
  { number: 167, title: '(Não use.)' },
  { number: 168, title: '(Não use.)' },
  { number: 169, title: 'Por que ser orientado pela Bíblia?' },
  { number: 170, title: 'Quem está qualificado para governar a humanidade?' },
  { number: 171, title: 'Poderá viver em paz agora — E para sempre!' },
  { number: 172, title: 'Que reputação você tem perante Deus?' },
  { number: 173, title: 'Existe uma religião verdadeira do ponto de vista de Deus?' },
  { number: 174, title: 'Quem se qualificará para entrar no novo mundo de Deus?' },
  { number: 175, title: 'O que prova que a Bíblia é autêntica?' },
  { number: 176, title: 'Quando haverá verdadeira paz e segurança?' },
  { number: 177, title: 'Onde encontrar ajuda em tempos de aflição?' },
  { number: 178, title: 'Ande no caminho da integridade' },
  { number: 179, title: 'Rejeite as fantasias do mundo, empenhe-se pelas realidades do Reino' },
  { number: 180, title: 'A ressurreição — Por que essa esperança deve ser real para você' },
  { number: 181, title: 'Já é mais tarde do que você imagina?' },
  { number: 182, title: 'O que o Reino de Deus está fazendo por nós agora?' },
  { number: 183, title: 'Desvie seus olhos do que é sem valor' },
  { number: 184, title: 'A morte é o fim de tudo?' },
  { number: 185, title: 'Será que a verdade influencia sua vida?' },
  { number: 186, title: 'Sirva em união com o povo feliz de Deus' },
  { number: 187, title: 'Por que um Deus amoroso permite a maldade?' },
  { number: 188, title: 'Você confia em Jeová?' },
  { number: 189, title: 'Ande com Deus e receba bênçãos para sempre' },
  { number: 190, title: 'Como se cumprirá a promessa de perfeita felicidade familiar' },
  { number: 191, title: 'Como o amor e a fé vencem o mundo' },
  { number: 192, title: 'Você está no caminho para a vida eterna?' },
  { number: 193, title: 'Os problemas de hoje logo serão coisa do passado' },
  { number: 194, title: 'Como a sabedoria de Deus nos ajuda' },
];

const isUnusedTheme = (title: string) => title.trim() === '(Não use.)';

const normalizeSearch = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const ACTIVE_TALK_THEMES_COUNT = OFFICIAL_TALK_THEMES.filter(
  (t) => !isUnusedTheme(t.title)
).length;

type SpeakerDirection = 'recebido' | 'enviado';
type ListFilter = 'todos' | 'recebido' | 'enviado';

const SENT_PREFIX = 'Enviado';
const SENT_SEPARATOR = ' · ';

const MONTH_NAMES_PT = [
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

const parseAssignmentDirection = (
  assignment: SpeakerAssignment
): { direction: SpeakerDirection; note: string } => {
  const raw = (assignment.congregation || '').trim();
  if (raw === SENT_PREFIX) {
    return { direction: 'enviado', note: '' };
  }
  if (raw.startsWith(`${SENT_PREFIX}${SENT_SEPARATOR}`)) {
    return {
      direction: 'enviado',
      note: raw.slice(`${SENT_PREFIX}${SENT_SEPARATOR}`.length).trim(),
    };
  }
  return { direction: 'recebido', note: '' };
};

const encodeSentCongregation = (note: string): string => {
  const clean = note.trim();
  if (!clean) return SENT_PREFIX;
  const maxNoteLen = 120 - `${SENT_PREFIX}${SENT_SEPARATOR}`.length;
  return `${SENT_PREFIX}${SENT_SEPARATOR}${clean.slice(0, maxNoteLen)}`;
};

const formatDateBR = (dateStr: string): string => {
  const clean = (dateStr || '').trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(clean);
  if (match) {
    const [, yyyy, mm, dd] = match;
    return `${dd}/${mm}/${yyyy}`;
  }
  return clean || '—';
};

const monthLabelFromIso = (dateStr: string): string | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec((dateStr || '').trim());
  if (!match) return null;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  if (!MONTH_NAMES_PT[monthIdx] || !year) return null;
  return `${MONTH_NAMES_PT[monthIdx]} ${year}`;
};

const getDefaultMonthLabel = (): string => {
  const now = new Date();
  return `${MONTH_NAMES_PT[now.getMonth()]} ${now.getFullYear()}`;
};

const compareByDateAsc = (a: SpeakerAssignment, b: SpeakerAssignment): number => {
  const da = (a.date || '').trim();
  const db = (b.date || '').trim();
  if (da && db && da !== db) return da.localeCompare(db);
  if (da && !db) return -1;
  if (!da && db) return 1;
  return (a.speakerName || '').localeCompare(b.speakerName || '', 'pt-BR');
};

export const OradoresTab: React.FC<OradoresTabProps> = ({
  isElder,
  assignments,
  onSaveAssignment,
  onDeleteAssignment,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'escala' | 'temas'>('escala');
  const [listFilter, setListFilter] = useState<ListFilter>('recebido');
  const [searchTerm, setSearchTerm] = useState('');
  const [themeSearch, setThemeSearch] = useState('');
  const [showUnusedThemes, setShowUnusedThemes] = useState(false);

  const [direction, setDirection] = useState<SpeakerDirection>('recebido');
  const [date, setDate] = useState('');
  const [month, setMonth] = useState(getDefaultMonthLabel);
  const [congregation, setCongregation] = useState('Local');
  const [speakerName, setSpeakerName] = useState('');
  const [themeNumber, setThemeNumber] = useState<number>(1);
  const [themeText, setThemeText] = useState(OFFICIAL_TALK_THEMES[0].title);
  const [invitedCongregation, setInvitedCongregation] = useState('Local');
  const [sentNote, setSentNote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLDivElement | null>(null);

  const selectedThemeIsUnused = isUnusedTheme(
    OFFICIAL_TALK_THEMES.find((t) => t.number === themeNumber)?.title || ''
  );

  const resetForm = (keepDirection?: SpeakerDirection) => {
    const targetDir = keepDirection ?? direction;
    setEditingId(null);
    setDirection(targetDir);
    setDate('');
    setMonth(getDefaultMonthLabel());
    setCongregation('Local');
    setSpeakerName('');
    setThemeNumber(1);
    setThemeText(OFFICIAL_TALK_THEMES[0].title);
    setInvitedCongregation(targetDir === 'enviado' ? '' : 'Local');
    setSentNote('');
    setFormError('');
  };

  const handleDirectionChange = (nextDir: SpeakerDirection) => {
    setDirection(nextDir);
    setFormError('');
    if (nextDir === 'enviado') {
      if (invitedCongregation.trim().toLowerCase() === 'local') {
        setInvitedCongregation('');
      }
    } else {
      if (
        !congregation.trim() ||
        congregation.trim() === SENT_PREFIX ||
        congregation.trim().startsWith(`${SENT_PREFIX}${SENT_SEPARATOR}`)
      ) {
        setCongregation('Local');
      }
      if (!invitedCongregation.trim()) {
        setInvitedCongregation('Local');
      }
    }
  };

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    if (!editingId) {
      const suggested = monthLabelFromIso(nextDate);
      if (suggested) {
        setMonth(suggested);
      }
    }
  };

  const handleStartEdit = (a: SpeakerAssignment) => {
    const parsed = parseAssignmentDirection(a);
    setEditingId(a.id);
    setDirection(parsed.direction);
    setDate(a.date);
    setMonth(a.month);
    setCongregation(parsed.direction === 'recebido' ? a.congregation : 'Local');
    setSpeakerName(a.speakerName);
    setThemeNumber(a.themeNumber);
    setThemeText(a.themeText);
    setInvitedCongregation(a.invitedCongregation);
    setSentNote(parsed.note);
    setFormError('');
    setActiveSubTab('escala');
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleDelete = async (id: string) => {
    await onDeleteAssignment(id);
    if (editingId === id) {
      resetForm();
    }
  };

  const handleThemeNumberChange = (num: number) => {
    setThemeNumber(num);
    const found = OFFICIAL_TALK_THEMES.find((t) => t.number === num);
    if (found) {
      setThemeText(isUnusedTheme(found.title) ? '' : found.title);
    }
  };

  const handleSelectThemeFromLibrary = (t: { number: number; title: string }) => {
    if (!isElder || isUnusedTheme(t.title)) return;
    setThemeNumber(t.number);
    setThemeText(t.title);
    setActiveSubTab('escala');
  };

  const handleAddAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) {
      setFormError('Informe a data do discurso.');
      return;
    }
    if (month.trim().length < 3) {
      setFormError('Informe o mês/período com pelo menos 3 caracteres.');
      return;
    }
    if (speakerName.trim().length < 2) {
      setFormError('Informe o nome do orador com pelo menos 2 caracteres.');
      return;
    }
    if (!themeText.trim()) {
      setFormError('Informe o título do tema.');
      return;
    }
    if (direction === 'recebido' && !congregation.trim()) {
      setFormError('Informe a congregação sede/local.');
      return;
    }
    if (!invitedCongregation.trim()) {
      setFormError(
        direction === 'enviado'
          ? 'Informe a congregação de destino.'
          : 'Informe a congregação convidada/visitante.'
      );
      return;
    }

    const storedCongregation =
      direction === 'enviado'
        ? encodeSentCongregation(sentNote)
        : congregation.trim();

    setFormError('');
    setSubmitting(true);
    try {
      await onSaveAssignment(
        {
          date,
          month: month.trim(),
          congregation: storedCongregation,
          speakerName: speakerName.trim(),
          themeNumber: Number(themeNumber) || 1,
          themeText: themeText.trim(),
          invitedCongregation: invitedCongregation.trim(),
          updatedBy: 'Ancião Secretário',
        },
        editingId ?? undefined
      );

      // Garante que o usuário veja imediatamente o registro salvo caso esteja em outra subaba
      if (listFilter !== 'todos' && listFilter !== direction) {
        setListFilter(direction);
      }

      if (editingId) {
        resetForm(direction);
      } else {
        setSpeakerName('');
        setDate('');
        setSentNote('');
        if (direction === 'enviado') {
          setInvitedCongregation('');
        }
      }
    } catch (err) {
      console.error('Erro ao salvar orador:', err);
      setFormError('Não foi possível salvar a designação. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const counts = useMemo(() => {
    let recebido = 0;
    let enviado = 0;
    for (const a of assignments) {
      const { direction: dir } = parseAssignmentDirection(a);
      if (dir === 'enviado') enviado += 1;
      else recebido += 1;
    }
    return { todos: assignments.length, recebido, enviado };
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    const term = normalizeSearch(searchTerm);
    return [...assignments]
      .filter((a) => {
        const { direction: dir, note } = parseAssignmentDirection(a);
        if (listFilter !== 'todos' && dir !== listFilter) return false;
        if (!term) return true;
        return (
          normalizeSearch(a.speakerName).includes(term) ||
          normalizeSearch(a.congregation).includes(term) ||
          normalizeSearch(a.invitedCongregation).includes(term) ||
          normalizeSearch(a.themeText).includes(term) ||
          normalizeSearch(a.month).includes(term) ||
          normalizeSearch(formatDateBR(a.date)).includes(term) ||
          normalizeSearch(note).includes(term) ||
          String(a.themeNumber).includes(term)
        );
      })
      .sort(compareByDateAsc);
  }, [assignments, listFilter, searchTerm]);

  const filteredThemes = useMemo(() => {
    const term = normalizeSearch(themeSearch);
    return OFFICIAL_TALK_THEMES.filter((t) => {
      if (!showUnusedThemes && !term && isUnusedTheme(t.title)) return false;
      if (!term) return true;
      return (
        normalizeSearch(t.title).includes(term) || String(t.number).includes(term)
      );
    });
  }, [themeSearch, showUnusedThemes]);

  return (
    <div className="space-y-8 pb-12">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-blue-700 via-indigo-700 to-violet-800 p-6 sm:p-8 text-white shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-xs font-medium mb-3">
              <Users className="w-3.5 h-3.5" />
              Troca de Oradores e Discursos Públicos
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Escala de Oradores Visitantes
            </h1>
            <p className="text-blue-100 text-sm mt-1 max-w-2xl">
              Gerencie a designação de oradores de fim de semana, temas de discursos e congregações convidadas.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveSubTab('escala')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeSubTab === 'escala'
                  ? 'bg-white text-blue-900 shadow-md'
                  : 'bg-white/20 hover:bg-white/30 text-white'
              }`}
            >
              Escala de Oradores
            </button>
            <button
              onClick={() => setActiveSubTab('temas')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeSubTab === 'temas'
                  ? 'bg-white text-blue-900 shadow-md'
                  : 'bg-white/20 hover:bg-white/30 text-white'
              }`}
            >
              Temas de Discurso ({ACTIVE_TALK_THEMES_COUNT})
            </button>
          </div>
        </div>
      </div>

      {activeSubTab === 'escala' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Add / Edit Assignment Form (Elder Only) */}
          {isElder && (
            <div
              ref={formRef}
              className={`xl:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border p-6 shadow-sm transition-colors self-start ${
                editingId
                  ? 'border-blue-400 dark:border-blue-600 ring-2 ring-blue-500/20'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  {editingId ? (
                    <Pencil className="w-5 h-5 text-blue-600 shrink-0" />
                  ) : (
                    <Plus className="w-5 h-5 text-blue-600 shrink-0" />
                  )}
                  {editingId ? 'Corrigir Designação' : 'Agendar Orador / Discurso'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => resetForm()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Cancelar edição"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancelar
                  </button>
                )}
              </div>

              <form onSubmit={handleAddAssignment} className="space-y-4">
                {/* Seletor de Tipo / Direção */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Tipo de Designação
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => handleDirectionChange('recebido')}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all ${
                        direction === 'recebido'
                          ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5 shrink-0" />
                      Recebido / Local
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDirectionChange('enviado')}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all ${
                        direction === 'enviado'
                          ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      Enviado (Fora)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Data do Discurso
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => handleDateChange(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Mês / Período
                  </label>
                  <input
                    type="text"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    placeholder="Ex: Janeiro 2027"
                    required
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {direction === 'recebido' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Congregação Sede / Local
                    </label>
                    <input
                      type="text"
                      value={congregation}
                      onChange={(e) => setCongregation(e.target.value)}
                      placeholder="Ex: Local ou Higienópolis"
                      required
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {direction === 'enviado'
                      ? 'Orador (da nossa congregação)'
                      : 'Nome do Orador'}
                  </label>
                  <input
                    type="text"
                    value={speakerName}
                    onChange={(e) => setSpeakerName(e.target.value)}
                    placeholder="Ex: Dener Rodrigues"
                    required
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      N.º Tema
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="200"
                      value={themeNumber}
                      onChange={(e) => handleThemeNumberChange(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Título do Tema
                    </label>
                    <input
                      type="text"
                      value={themeText}
                      onChange={(e) => setThemeText(e.target.value)}
                      placeholder="Título do discurso..."
                      required
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                {selectedThemeIsUnused && (
                  <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400 -mt-2">
                    O esboço nº {themeNumber} está marcado como “(Não use.)” na lista S-99-T 11/26.
                  </p>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {direction === 'enviado'
                      ? 'Congregação de Destino'
                      : 'Congregação Convidada / Visitante'}
                  </label>
                  <input
                    type="text"
                    value={invitedCongregation}
                    onChange={(e) => setInvitedCongregation(e.target.value)}
                    placeholder={
                      direction === 'enviado'
                        ? 'Ex: Higienópolis, Costa Rica...'
                        : 'Ex: Costa Rica / Local'
                    }
                    required
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {direction === 'enviado' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Observação / Confirmação (opcional)
                    </label>
                    <input
                      type="text"
                      maxLength={105}
                      value={sentNote}
                      onChange={(e) => setSentNote(e.target.value)}
                      placeholder="Ex: Confirmado, Sábado 19h..."
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}

                {formError && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">
                    {formError}
                  </p>
                )}

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className={`flex-1 py-3 rounded-xl text-white font-semibold text-sm shadow-lg transition-all disabled:opacity-50 ${
                      direction === 'enviado'
                        ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/30'
                        : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/30'
                    }`}
                  >
                    {submitting
                      ? 'Salvando...'
                      : editingId
                      ? 'Salvar Alterações'
                      : direction === 'enviado'
                      ? 'Registrar Envio'
                      : 'Adicionar à Escala'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={() => resetForm()}
                      disabled={submitting}
                      className="px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm transition-all disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* Assignments List */}
          <div
            className={`${
              isElder ? 'xl:col-span-8' : 'xl:col-span-12'
            } rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm flex flex-col`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-600 shrink-0" />
                Troca de Oradores — Discursos de Fim de Semana
              </h2>
            </div>

            {/* Subabas internas: Recebidos | Enviados | Todos */}
            <div className="flex flex-wrap items-center gap-1.5 mb-4 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit max-w-full">
              <button
                type="button"
                onClick={() => setListFilter('recebido')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  listFilter === 'recebido'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <ArrowDownLeft className="w-3.5 h-3.5" />
                Recebidos
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-700 text-[10px] font-bold">
                  {counts.recebido}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setListFilter('enviado')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  listFilter === 'enviado'
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                Enviados
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-700 text-[10px] font-bold">
                  {counts.enviado}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setListFilter('todos')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  listFilter === 'todos'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Todos
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-700 text-[10px] font-bold">
                  {counts.todos}
                </span>
              </button>
            </div>

            <div className="mb-4 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar por orador, congregação, tema ou data..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex-1">
              {filteredAssignments.length === 0 ? (
                <div className="text-center py-14 px-4 text-slate-400 text-xs rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                  {listFilter === 'enviado'
                    ? isElder
                      ? 'Nenhum orador enviado cadastrado. Selecione “Enviado (Fora)” no formulário para registrar saídas.'
                      : 'Nenhum orador enviado cadastrado no momento.'
                    : listFilter === 'recebido'
                    ? 'Nenhum orador recebido cadastrado.'
                    : 'Nenhuma designação de orador cadastrada.'}
                </div>
              ) : (
                <>
                  {/* Mobile cards (evita cortar nome do orador e ações) */}
                  <div className="md:hidden space-y-3">
                    {filteredAssignments.map((a) => {
                      const { direction: dir, note } = parseAssignmentDirection(a);
                      const isSent = dir === 'enviado';
                      return (
                        <div
                          key={a.id}
                          className={`rounded-2xl border p-4 space-y-2.5 transition-colors ${
                            editingId === a.id
                              ? 'border-blue-400 dark:border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-bold text-slate-900 dark:text-white">
                                  {formatDateBR(a.date)}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                    isSent
                                      ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300'
                                      : 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300'
                                  }`}
                                >
                                  {isSent ? (
                                    <>
                                      <ArrowUpRight className="w-3 h-3" />
                                      Enviado
                                    </>
                                  ) : (
                                    <>
                                      <ArrowDownLeft className="w-3 h-3" />
                                      Recebido
                                    </>
                                  )}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize mt-0.5">
                                {a.month}
                              </p>
                            </div>
                            {isElder && (
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(a)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-blue-700 dark:text-blue-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                                  title="Corrigir designação"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  Corrigir
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(a.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                                  title="Excluir designação"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="text-sm font-semibold text-blue-700 dark:text-blue-400">
                            {a.speakerName}
                          </div>

                          <div className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
                            <span className="font-bold text-slate-900 dark:text-white mr-1">
                              {a.themeNumber}.
                            </span>
                            {a.themeText}
                          </div>

                          <div className="pt-1 border-t border-slate-200/70 dark:border-slate-700/70 text-[11px] text-slate-600 dark:text-slate-400 space-y-0.5">
                            {isSent ? (
                              <>
                                <p>
                                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                                    Destino:{' '}
                                  </span>
                                  {a.invitedCongregation}
                                </p>
                                {note && (
                                  <p className="text-indigo-700 dark:text-indigo-300 font-medium">
                                    {note}
                                  </p>
                                )}
                              </>
                            ) : (
                              <>
                                <p>
                                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                                    Congregação:{' '}
                                  </span>
                                  {a.congregation}
                                </p>
                                {a.invitedCongregation &&
                                  a.invitedCongregation !== a.congregation && (
                                    <p>
                                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                                        Origem:{' '}
                                      </span>
                                      {a.invitedCongregation}
                                    </p>
                                  )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop table (5 colunas espaçosas para evitar cortes) */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                          <th className="py-3 px-2.5 font-semibold whitespace-nowrap">
                            Data / Mês
                          </th>
                          <th className="py-3 px-2.5 font-semibold">Orador</th>
                          <th className="py-3 px-2.5 font-semibold">
                            {listFilter === 'enviado'
                              ? 'Destino'
                              : listFilter === 'recebido'
                              ? 'Congregação'
                              : 'Congregação / Destino'}
                          </th>
                          <th className="py-3 px-2.5 font-semibold">Tema</th>
                          {isElder && (
                            <th className="py-3 px-2.5 text-right font-semibold whitespace-nowrap">
                              Ações
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredAssignments.map((a) => {
                          const { direction: dir, note } = parseAssignmentDirection(a);
                          const isSent = dir === 'enviado';
                          return (
                            <tr
                              key={a.id}
                              className={`transition-colors align-top ${
                                editingId === a.id
                                  ? 'bg-blue-50/80 dark:bg-blue-950/30'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                              }`}
                            >
                              <td className="py-3 px-2.5 whitespace-nowrap">
                                <div className="font-bold text-slate-900 dark:text-white">
                                  {formatDateBR(a.date)}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                                  {a.month}
                                </div>
                              </td>
                              <td className="py-3 px-2.5 font-semibold text-blue-700 dark:text-blue-400">
                                {a.speakerName}
                              </td>
                              <td className="py-3 px-2.5">
                                {isSent ? (
                                  <div className="space-y-1">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300">
                                      <ArrowUpRight className="w-3 h-3" />
                                      Enviado
                                    </span>
                                    <div className="font-medium text-slate-900 dark:text-white">
                                      Destino: {a.invitedCongregation}
                                    </div>
                                    {note && (
                                      <div className="text-[11px] text-indigo-700 dark:text-indigo-300">
                                        {note}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="space-y-0.5">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-medium text-slate-900 dark:text-white">
                                        {a.congregation}
                                      </span>
                                      {listFilter === 'todos' && (
                                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                                          <ArrowDownLeft className="w-2.5 h-2.5" />
                                          Recebido
                                        </span>
                                      )}
                                    </div>
                                    {a.invitedCongregation &&
                                      a.invitedCongregation !== a.congregation && (
                                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                          {a.invitedCongregation}
                                        </div>
                                      )}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-2.5 text-slate-700 dark:text-slate-300 leading-snug">
                                <span className="font-bold text-slate-900 dark:text-white mr-1">
                                  {a.themeNumber}.
                                </span>
                                {a.themeText}
                              </td>
                              {isElder && (
                                <td className="py-3 px-2.5 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center justify-end gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleStartEdit(a)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors"
                                      title="Corrigir designação"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                      Corrigir
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleDelete(a.id)}
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                                      title="Excluir designação"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Themes Library Sub-Tab */
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-600" />
                Biblioteca de Temas de Discursos Públicos
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Lista oficial S-99-T 11/26 ({ACTIVE_TALK_THEMES_COUNT} esboços ativos de 1 a 194).
                {isElder ? ' Toque em um tema para usá-lo no agendamento.' : ''}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={showUnusedThemes}
                  onChange={(e) => setShowUnusedThemes(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Mostrar “(Não use.)”
              </label>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={themeSearch}
                  onChange={(e) => setThemeSearch(e.target.value)}
                  placeholder="Pesquisar tema ou número..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredThemes.map((t) => {
              const unused = isUnusedTheme(t.title);
              const clickable = isElder && !unused;
              return (
                <button
                  key={t.number}
                  type="button"
                  disabled={!clickable}
                  onClick={() => handleSelectThemeFromLibrary(t)}
                  className={`text-left p-4 rounded-2xl border transition-colors flex items-start gap-3 ${
                    unused
                      ? 'bg-slate-100/70 dark:bg-slate-800/30 border-slate-200/70 dark:border-slate-800 opacity-70 cursor-default'
                      : clickable
                      ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 cursor-default'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl font-bold flex items-center justify-center shrink-0 text-sm ${
                      unused
                        ? 'bg-slate-300/50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400'
                        : 'bg-blue-600/10 text-blue-700 dark:text-blue-300'
                    }`}
                  >
                    {t.number}
                  </div>
                  <div className="min-w-0">
                    <h3
                      className={`text-xs font-bold leading-snug ${
                        unused
                          ? 'text-slate-500 dark:text-slate-400 italic'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {t.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {unused
                        ? 'Esboço não utilizado · S-99-T 11/26'
                        : isElder
                        ? 'S-99-T 11/26 · Clique para usar'
                        : 'Tema Oficial · S-99-T 11/26'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
