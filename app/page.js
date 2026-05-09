'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Upload, FileText, Zap, Trophy, Target, Flame, Play, RotateCcw, Plus, Trash2, ChevronRight, Clock, X, Check, BookOpen, Crown, Star, Library, Home as HomeIcon, BarChart3, Users, Swords, Medal, Copy, ArrowLeft, Sparkles, Loader2 } from 'lucide-react';

const STORAGE_KEY = 'arena_quiz_data_v4';
const MAX_BLOQUE_CARACTERES = 8000;
const PREGUNTAS_POR_BLOQUE = 10;
const TAMANO_LOTE = 5;

let pdfjsLoaded = null;
const loadPdfJs = () => {
  if (pdfjsLoaded) return pdfjsLoaded;
  pdfjsLoaded = new Promise((resolve, reject) => {
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      resolve(window.pdfjsLib);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      resolve(window.pdfjsLib);
    };
    script.onerror = () => reject(new Error('No se pudo cargar PDF.js'));
    document.head.appendChild(script);
  });
  return pdfjsLoaded;
};

const loadState = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return null;
};

const saveState = (state) => {
  if (typeof window === 'undefined') return;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
};

const limpiarTexto = (texto) => {
  if (!texto) return '';
  return texto
    .replace(/\s+/g, ' ')
    .replace(/[^\w\sáéíóúÁÉÍÓÚñÑüÜ.,;:¿?¡!()\-"'%€$@/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const trocearTexto = (texto, maxCaracteres = MAX_BLOQUE_CARACTERES) => {
  if (texto.length <= maxCaracteres) return [texto];
  const bloques = [];
  const parrafos = texto.split(/\.\s+(?=[A-ZÁÉÍÓÚÑ])/);
  let bloqueActual = '';
  for (const p of parrafos) {
    const candidato = bloqueActual ? `${bloqueActual}. ${p}` : p;
    if (candidato.length > maxCaracteres && bloqueActual) {
      bloques.push(bloqueActual.trim());
      bloqueActual = p;
    } else {
      bloqueActual = candidato;
    }
  }
  if (bloqueActual.trim()) bloques.push(bloqueActual.trim());
  return bloques.filter(b => b.length > 200);
};

const generarPreguntasConClaude = async (texto, numPreguntas = PREGUNTAS_POR_BLOQUE) => {
  const response = await fetch('/api/generar-preguntas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texto, numPreguntas }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Error ${response.status}`);
  }

  const data = await response.json();
  if (!data.preguntas || !Array.isArray(data.preguntas)) {
    throw new Error('Respuesta inesperada del servidor');
  }

  return data.preguntas
    .filter(p => p.pregunta && Array.isArray(p.opciones) && p.opciones.length === 4 && typeof p.correcta === 'number' && p.correcta >= 0 && p.correcta <= 3)
    .map((p, i) => ({
      id: `q_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      pregunta: p.pregunta,
      opciones: p.opciones,
      correcta: p.correcta,
      explicacion: p.explicacion || '',
    }));
};

const extractTextFromFile = async (file) => {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    try {
      const pdfjs = await loadPdfJs();
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
      let textoCompleto = '';
      const maxPaginas = Math.min(pdf.numPages, 100);
      for (let i = 1; i <= maxPaginas; i++) {
        const pagina = await pdf.getPage(i);
        const contenido = await pagina.getTextContent();
        const textoPagina = contenido.items.map(item => item.str).join(' ');
        textoCompleto += textoPagina + '\n\n';
      }
      const limpio = limpiarTexto(textoCompleto);
      if (limpio.length < 50) throw new Error('PDF sin texto extraíble (posiblemente escaneado)');
      return { texto: limpio, paginas: pdf.numPages };
    } catch (err) {
      throw new Error(`Error procesando PDF: ${err.message}`);
    }
  }
  if (file.type.startsWith('text/') || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve({ texto: limpiarTexto(e.target.result), paginas: null });
      reader.onerror = () => reject(new Error('Error leyendo archivo'));
      reader.readAsText(file);
    });
  }
  throw new Error(`Formato no soportado: ${file.type || file.name}. Usa PDF, TXT o Markdown.`);
};

const NOMBRES_BOT = [
  { nombre: 'Lucía Méndez', avatar: '🦊', skill: 0.85, vel: 0.7 },
  { nombre: 'Marco Ruiz', avatar: '🐺', skill: 0.65, vel: 0.9 },
  { nombre: 'Carla Vidal', avatar: '🦉', skill: 0.92, vel: 0.5 },
  { nombre: 'David Soto', avatar: '🐼', skill: 0.55, vel: 0.6 },
  { nombre: 'Nuria Paz', avatar: '🦋', skill: 0.78, vel: 0.85 },
  { nombre: 'Iván Ortega', avatar: '🦁', skill: 0.7, vel: 0.75 },
  { nombre: 'Ana Belmonte', avatar: '🐙', skill: 0.88, vel: 0.6 },
  { nombre: 'Pablo Ríos', avatar: '🦅', skill: 0.6, vel: 0.95 },
];

const simularBotEnQuiz = (bot, preguntas) => {
  let aciertos = 0, tiempoTotal = 0;
  preguntas.forEach(() => {
    if (Math.random() < bot.skill) aciertos++;
    tiempoTotal += 2 + (1 - bot.vel) * 6 + Math.random() * 2;
  });
  return { aciertos, fallos: preguntas.length - aciertos, tiempoTotal: Math.round(tiempoTotal) };
};

const ACHIEVEMENTS = [
  { id: 'first_quiz', titulo: 'Primer paso', desc: 'Completa tu primer quiz', icon: '🎯' },
  { id: 'streak_3', titulo: 'En racha', desc: 'Estudia 3 días seguidos', icon: '🔥' },
  { id: 'streak_7', titulo: 'Imparable', desc: 'Estudia 7 días seguidos', icon: '⚡' },
  { id: 'perfect', titulo: 'Sin fallos', desc: 'Saca el 100% en un quiz', icon: '💎' },
  { id: 'speed', titulo: 'Velocidad', desc: 'Completa un contrarreloj', icon: '🏃' },
  { id: 'first_duel', titulo: 'Primer duelo', desc: 'Gana un duelo 1v1', icon: '⚔️' },
  { id: 'group_master', titulo: 'Líder del grupo', desc: 'Sé #1 en el ranking semanal', icon: '👑' },
  { id: 'level_5', titulo: 'Avanzado', desc: 'Llega al nivel 5', icon: '⭐' },
];

const calculateLevel = (xp) => Math.floor(Math.sqrt(xp / 50)) + 1;
const xpForLevel = (lvl) => 50 * (lvl - 1) ** 2;
const xpForNextLevel = (lvl) => 50 * lvl ** 2;

function getSemana() {
  const d = new Date();
  const inicioAno = new Date(d.getFullYear(), 0, 1);
  return `${d.getFullYear()}-W${Math.ceil((((d - inicioAno) / 86400000) + inicioAno.getDay() + 1) / 7)}`;
}

export default function App() {
  const [view, setView] = useState('home');
  const [subview, setSubview] = useState(null);
  const [materiales, setMateriales] = useState([]);
  const [grupos, setGrupos] = useState([]);
  const [perfil, setPerfil] = useState({ nombre: 'Tú', avatar: '🎓' });
  const [stats, setStats] = useState({
    xp: 0, xpSemanal: 0, semanaActual: getSemana(), quizzesCompletados: 0,
    aciertos: 0, fallos: 0, rachaActual: 0, rachaMaxima: 0,
    ultimoEstudio: null, fallosHistoricos: [], logros: [], duelosGanados: 0,
  });
  const [quizActivo, setQuizActivo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notif, setNotif] = useState(null);

  useEffect(() => {
    const saved = loadState();
    if (saved) {
      setMateriales(saved.materiales || []);
      setGrupos(saved.grupos || []);
      setPerfil(saved.perfil || { nombre: 'Tú', avatar: '🎓' });
      let s = saved.stats || stats;
      const semana = getSemana();
      if (s.semanaActual !== semana) s = { ...s, xpSemanal: 0, semanaActual: semana };
      setStats(s);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!loading) saveState({ materiales, grupos, stats, perfil });
  }, [materiales, grupos, stats, perfil, loading]);

  const showNotif = (msg, tipo = 'success') => {
    setNotif({ msg, tipo });
    setTimeout(() => setNotif(null), 4000);
  };

  const finalizarQuiz = (resultado) => {
    const { aciertos, fallos, modo, preguntasFalladas, contextoGrupo } = resultado;
    const xpGanado = aciertos * 10
      + (modo === 'contrarreloj' ? aciertos * 5 : 0)
      + (modo === 'competitivo' ? aciertos * 8 : 0)
      + (modo === 'duelo' || modo === 'reto_grupo' ? aciertos * 6 : 0);

    const hoy = new Date().toDateString();
    const ultimo = stats.ultimoEstudio;
    let nuevaRacha = stats.rachaActual;
    if (ultimo !== hoy) {
      const ayer = new Date(Date.now() - 86400000).toDateString();
      nuevaRacha = ultimo === ayer ? stats.rachaActual + 1 : 1;
    }

    let newStats = {
      ...stats,
      xp: stats.xp + xpGanado, xpSemanal: stats.xpSemanal + xpGanado,
      quizzesCompletados: stats.quizzesCompletados + 1,
      aciertos: stats.aciertos + aciertos, fallos: stats.fallos + fallos,
      rachaActual: nuevaRacha, rachaMaxima: Math.max(stats.rachaMaxima, nuevaRacha),
      ultimoEstudio: hoy,
      fallosHistoricos: [
        ...stats.fallosHistoricos.filter(f => !preguntasFalladas.find(pf => pf.id === f.id)),
        ...preguntasFalladas
      ].slice(-50),
      logros: [...stats.logros],
    };

    const desbloquear = (id) => {
      if (!newStats.logros.includes(id)) {
        newStats.logros.push(id);
        const l = ACHIEVEMENTS.find(a => a.id === id);
        if (l) showNotif(`🏆 ¡Logro! ${l.titulo}`, 'logro');
      }
    };
    if (newStats.quizzesCompletados >= 1) desbloquear('first_quiz');
    if (newStats.rachaActual >= 3) desbloquear('streak_3');
    if (newStats.rachaActual >= 7) desbloquear('streak_7');
    if (calculateLevel(newStats.xp) >= 5) desbloquear('level_5');
    if (fallos === 0 && aciertos > 0) desbloquear('perfect');
    if (modo === 'contrarreloj') desbloquear('speed');

    if (modo === 'duelo' && contextoGrupo) {
      const { rivalResultado } = contextoGrupo;
      if (aciertos > rivalResultado.aciertos) {
        newStats.duelosGanados = (newStats.duelosGanados || 0) + 1;
        desbloquear('first_duel');
        showNotif(`⚔️ ¡Has ganado el duelo!`, 'logro');
      } else if (aciertos < rivalResultado.aciertos) {
        showNotif(`Has perdido el duelo. ¡Revancha!`, 'error');
      }
    }

    if (modo === 'reto_grupo' && contextoGrupo) {
      const { grupoId, retoId } = contextoGrupo;
      setGrupos(prev => prev.map(g => {
        if (g.id !== grupoId) return g;
        return {
          ...g,
          retos: g.retos.map(r => {
            if (r.id !== retoId) return r;
            const yaParticipe = r.resultados.find(res => res.userId === 'me');
            if (yaParticipe) return r;
            const tiempoMs = resultado.tiempoTotal || (preguntasFalladas.length + aciertos) * 5000;
            return {
              ...r,
              resultados: [...r.resultados, {
                userId: 'me', nombre: perfil.nombre, avatar: perfil.avatar,
                aciertos, fallos, tiempoMs,
              }].sort((a, b) => b.aciertos - a.aciertos || a.tiempoMs - b.tiempoMs),
            };
          })
        };
      }));
    }

    setGrupos(prev => prev.map(g => ({
      ...g,
      miembros: g.miembros.map(m =>
        m.userId === 'me'
          ? { ...m, xpSemanal: (m.xpSemanal || 0) + xpGanado, xpTotal: (m.xpTotal || 0) + xpGanado }
          : m
      ),
    })));

    setStats(newStats);
    showNotif(`+${xpGanado} XP`, 'success');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-violet-300 font-display text-2xl animate-pulse">Cargando arena...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800;12..96,900&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;700&display=swap');
        .font-display { font-family: 'Bricolage Grotesque', sans-serif; }
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        @keyframes slideIn { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes pop { 0% { transform: scale(0.9); } 50% { transform: scale(1.05); } 100% { transform: scale(1); } }
        @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-8px); } 75% { transform: translateX(8px); } }
        @keyframes glow { 0%, 100% { box-shadow: 0 0 20px rgba(168, 85, 247, 0.3); } 50% { box-shadow: 0 0 40px rgba(168, 85, 247, 0.6); } }
        .animate-slideIn { animation: slideIn 0.4s ease-out; }
        .animate-pop { animation: pop 0.3s ease-out; }
        .animate-shake { animation: shake 0.4s; }
        .animate-glow { animation: glow 2s ease-in-out infinite; }
      `}</style>

      {notif && (
        <div className={`fixed top-6 right-6 z-50 px-6 py-4 rounded-xl shadow-2xl animate-slideIn font-mono text-sm font-bold border-2 max-w-sm ${
          notif.tipo === 'logro' ? 'bg-violet-500 text-white border-violet-300' :
          notif.tipo === 'error' ? 'bg-red-500 text-white border-red-300' :
          'bg-emerald-400 text-zinc-950 border-emerald-300'
        }`}>{notif.msg}</div>
      )}

      {quizActivo ? (
        <QuizPlayer config={quizActivo} onFinish={(r) => { finalizarQuiz(r); setQuizActivo(null); }} onExit={() => setQuizActivo(null)} />
      ) : (
        <>
          <Header stats={stats} />
          <main className="max-w-6xl mx-auto px-6 pb-32 pt-8">
            {view === 'home' && <Home stats={stats} materiales={materiales} grupos={grupos} setView={setView} setQuizActivo={setQuizActivo} />}
            {view === 'biblioteca' && <Biblioteca materiales={materiales} setMateriales={setMateriales} setQuizActivo={setQuizActivo} showNotif={showNotif} />}
            {view === 'grupos' && (
              subview ?
                <GrupoDetalle grupo={grupos.find(g => g.id === subview)} materiales={materiales} perfil={perfil} stats={stats}
                  onBack={() => setSubview(null)} setGrupos={setGrupos} setQuizActivo={setQuizActivo} showNotif={showNotif} /> :
                <Grupos grupos={grupos} setGrupos={setGrupos} perfil={perfil} stats={stats} onSelect={setSubview} showNotif={showNotif} />
            )}
            {view === 'estadisticas' && <Estadisticas stats={stats} />}
          </main>
          <Nav view={view} setView={(v) => { setView(v); setSubview(null); }} />
        </>
      )}
    </div>
  );
}

function Header({ stats }) {
  const nivel = calculateLevel(stats.xp);
  const xpActual = stats.xp - xpForLevel(nivel);
  const xpNecesario = xpForNextLevel(nivel) - xpForLevel(nivel);
  const progreso = (xpActual / xpNecesario) * 100;

  return (
    <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-gradient-to-br from-violet-500 via-fuchsia-500 to-orange-400 rounded-xl flex items-center justify-center shadow-lg">
            <Swords className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display font-black text-2xl tracking-tight leading-none">arena</h1>
            <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">estudiar es competir</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 bg-zinc-900 px-3 py-2 rounded-lg border border-zinc-800">
            <Flame className="w-4 h-4 text-orange-400" />
            <span className="font-mono text-sm font-bold">{stats.rachaActual}</span>
          </div>
          <div className="flex items-center gap-3 bg-zinc-900 px-3 py-2 rounded-lg border border-zinc-800 min-w-[150px]">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center font-display font-black text-white text-sm shadow-lg">{nivel}</div>
            <div className="flex-1">
              <div className="text-[10px] font-mono text-zinc-400 mb-1">{stats.xp} XP</div>
              <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500" style={{ width: `${progreso}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function Home({ stats, materiales, grupos, setView, setQuizActivo }) {
  const tieneFallos = stats.fallosHistoricos.length > 0;
  const tieneMateriales = materiales.length > 0;

  return (
    <div className="space-y-12 animate-slideIn">
      <section className="pt-8">
        <div className="text-zinc-500 font-mono text-xs tracking-widest uppercase mb-3">bienvenido a la arena</div>
        <h2 className="font-display text-5xl md:text-7xl font-black tracking-tighter leading-[0.9] mb-6">
          Tu temario.<br />
          <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-orange-300 bg-clip-text text-transparent">Tu reto.</span>
        </h2>
        <p className="text-zinc-400 max-w-xl text-lg leading-relaxed">
          Sube tus apuntes, genera quizzes con IA y compite contra tus compañeros de clase. Tres modos de competición. Una arena.
        </p>
      </section>

      {!tieneMateriales ? (
        <button onClick={() => setView('biblioteca')}
          className="w-full bg-gradient-to-br from-violet-600 via-fuchsia-600 to-orange-500 hover:opacity-90 transition-all p-8 rounded-2xl text-left group shadow-2xl">
          <Upload className="w-10 h-10 mb-4 text-white" />
          <h3 className="font-display text-3xl font-black mb-2">Empieza por aquí</h3>
          <p className="text-white/90">Sube tu primer PDF o archivo de texto. La IA generará preguntas tipo examen automáticamente.</p>
          <div className="mt-6 inline-flex items-center gap-2 font-mono text-sm font-bold">
            SUBIR MATERIAL <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>
      ) : (
        <>
          <section>
            <div className="flex items-end justify-between mb-4">
              <h3 className="font-mono text-xs tracking-widest uppercase text-zinc-500">Modos en solitario</h3>
              <button onClick={() => setView('biblioteca')} className="text-xs font-mono text-violet-400 hover:text-violet-300">ELEGIR MATERIAL →</button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <ModoCard icon={<Target className="w-5 h-5" />} titulo="Clásico" desc="10 preguntas a tu ritmo." color="emerald" onClick={() => setView('biblioteca')} />
              <ModoCard icon={<Zap className="w-5 h-5" />} titulo="Contrarreloj" desc="60 segundos. Máxima velocidad." color="amber" onClick={() => setView('biblioteca')} />
              <ModoCard icon={<RotateCcw className="w-5 h-5" />} titulo="Repaso" desc={tieneFallos ? `${stats.fallosHistoricos.length} fallos por repasar.` : 'Falla algo primero.'} color="blue" disabled={!tieneFallos} onClick={() => tieneFallos && setQuizActivo({ modo: 'fallos', preguntas: stats.fallosHistoricos.slice(0, 10) })} />
              <ModoCard icon={<Crown className="w-5 h-5" />} titulo="Competitivo" desc="15 preguntas. Doble XP." color="red" onClick={() => setView('biblioteca')} />
            </div>
          </section>

          <section>
            <div className="flex items-end justify-between mb-4">
              <h3 className="font-mono text-xs tracking-widest uppercase text-zinc-500">Modos en grupo</h3>
              <button onClick={() => setView('grupos')} className="text-xs font-mono text-violet-400 hover:text-violet-300">IR A GRUPOS →</button>
            </div>
            {grupos.length === 0 ? (
              <button onClick={() => setView('grupos')}
                className="w-full bg-zinc-900 hover:bg-zinc-800 border-2 border-dashed border-zinc-700 hover:border-violet-500 p-6 rounded-2xl text-left transition-all">
                <Users className="w-8 h-8 text-violet-400 mb-3" />
                <div className="font-display text-xl font-bold mb-1">Crea tu primer grupo</div>
                <div className="text-sm text-zinc-400">Invita a tu clase. Compite. Sube en el ranking semanal.</div>
              </button>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {grupos.slice(0, 4).map(g => (
                  <button key={g.id} onClick={() => setView('grupos')}
                    className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-violet-500 p-5 rounded-2xl text-left transition-all">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="text-3xl">{g.emoji}</div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold truncate">{g.nombre}</div>
                        <div className="text-xs text-zinc-500 font-mono">{g.miembros.length} miembros</div>
                      </div>
                    </div>
                    <div className="text-xs text-zinc-400">
                      {g.retos.filter(r => !r.resultados.find(res => res.userId === 'me')).length > 0 ?
                        <span className="text-orange-400 font-mono font-bold animate-pulse">⚡ RETO PENDIENTE</span> :
                        <span>Sin retos activos</span>}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section>
            <h3 className="font-mono text-xs tracking-widest uppercase text-zinc-500 mb-4">Logros</h3>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
              {ACHIEVEMENTS.map(a => {
                const desb = stats.logros.includes(a.id);
                return (
                  <div key={a.id} title={`${a.titulo}: ${a.desc}`}
                    className={`aspect-square rounded-xl flex flex-col items-center justify-center text-center p-2 border ${
                      desb ? 'bg-violet-500/10 border-violet-500/40' : 'bg-zinc-900 border-zinc-800 opacity-40 grayscale'
                    }`}>
                    <div className="text-2xl mb-1">{a.icon}</div>
                    <div className="text-[9px] font-mono leading-tight">{a.titulo}</div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function ModoCard({ icon, titulo, desc, color, onClick, disabled }) {
  const colors = {
    emerald: 'bg-emerald-500/10 border-emerald-500/30 hover:border-emerald-500 text-emerald-300',
    amber: 'bg-amber-400/10 border-amber-400/30 hover:border-amber-400 text-amber-300',
    blue: 'bg-blue-500/10 border-blue-500/30 hover:border-blue-500 text-blue-300',
    red: 'bg-red-500/10 border-red-500/30 hover:border-red-500 text-red-300',
  };
  return (
    <button onClick={onClick} disabled={disabled}
      className={`p-5 rounded-xl border-2 text-left transition-all ${colors[color]} ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}>
      <div className="mb-2">{icon}</div>
      <div className="font-display text-lg font-bold text-zinc-100 mb-0.5">{titulo}</div>
      <div className="text-xs text-zinc-400">{desc}</div>
    </button>
  );
}

function Biblioteca({ materiales, setMateriales, setQuizActivo, showNotif }) {
  const [procesando, setProcesando] = useState(null);
  const [previewMat, setPreviewMat] = useState(null);
  const fileInputRef = useRef(null);

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    
    for (const file of files) {
      try {
        setProcesando({ archivo: file.name, fase: 'extrayendo', progreso: 0, total: 0 });
        const { texto, paginas } = await extractTextFromFile(file);
        
        if (texto.length < 200) {
          showNotif(`⚠️ ${file.name}: texto insuficiente (${texto.length} caracteres)`, 'error');
          continue;
        }

        const bloques = trocearTexto(texto);
        setProcesando({ archivo: file.name, fase: 'generando', progreso: 0, total: bloques.length });
        
        let todasLasPreguntas = [];
        let bloquesCompletados = 0;
        let bloquesFallidos = 0;
        
        for (let inicio = 0; inicio < bloques.length; inicio += TAMANO_LOTE) {
          const fin = Math.min(inicio + TAMANO_LOTE, bloques.length);
          const lote = bloques.slice(inicio, fin);
          
          const resultados = await Promise.allSettled(
            lote.map(bloque => generarPreguntasConClaude(bloque, PREGUNTAS_POR_BLOQUE))
          );
          
          resultados.forEach((res, idx) => {
            bloquesCompletados++;
            if (res.status === 'fulfilled') {
              todasLasPreguntas = [...todasLasPreguntas, ...res.value];
            } else {
              bloquesFallidos++;
              console.warn(`Bloque ${inicio + idx + 1} falló:`, res.reason?.message || res.reason);
            }
          });
          
          setProcesando(p => ({ ...p, progreso: bloquesCompletados }));
        }

        if (todasLasPreguntas.length === 0) {
          showNotif(`❌ ${file.name}: la IA no pudo generar preguntas válidas`, 'error');
          continue;
        }
        
        if (bloquesFallidos > 0) {
          showNotif(`⚠️ ${bloquesFallidos} bloque${bloquesFallidos > 1 ? 's' : ''} fallaron, pero se generaron ${todasLasPreguntas.length} preguntas`, 'error');
        }

        const nuevo = {
          id: `mat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          nombre: file.name,
          tipo: file.type || 'desconocido',
          tamano: file.size,
          texto: texto.slice(0, 8000),
          textoCompleto: texto.length,
          paginas,
          preguntas: todasLasPreguntas,
          numBloques: bloques.length,
          fechaSubida: new Date().toISOString(),
        };
        setMateriales(prev => [nuevo, ...prev]);
        showNotif(`✓ ${file.name} · ${todasLasPreguntas.length} preguntas generadas`);
      } catch (err) {
        showNotif(`❌ ${file.name}: ${err.message}`, 'error');
      }
    }
    setProcesando(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const eliminar = (id) => setMateriales(prev => prev.filter(m => m.id !== id));

  const iniciarQuiz = (material, modo) => {
    let preguntas = [...material.preguntas];
    let cantidad = 10, tiempo = null;
    if (modo === 'contrarreloj') { tiempo = 60; cantidad = 20; }
    if (modo === 'competitivo') cantidad = 15;
    preguntas = preguntas.sort(() => Math.random() - 0.5).slice(0, Math.min(cantidad, preguntas.length));
    setQuizActivo({ modo, preguntas, tiempo, materialNombre: material.nombre });
  };

  return (
    <div className="space-y-8 animate-slideIn">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <div className="text-zinc-500 font-mono text-xs tracking-widest uppercase mb-2">tu material</div>
          <h2 className="font-display text-4xl md:text-5xl font-black tracking-tighter">Biblioteca</h2>
        </div>
        <button onClick={() => fileInputRef.current?.click()} disabled={!!procesando}
          className="bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white font-mono font-bold text-sm px-5 py-3 rounded-xl flex items-center gap-2 shadow-lg disabled:opacity-50">
          {procesando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          {procesando ? 'PROCESANDO...' : 'SUBIR MATERIAL'}
        </button>
        <input ref={fileInputRef} type="file" multiple accept=".pdf,.txt,.md,text/*" onChange={handleUpload} className="hidden" />
      </div>

      {procesando && (
        <div className="bg-violet-500/10 border border-violet-500/40 rounded-2xl p-5 animate-slideIn">
          <div className="flex items-center gap-3 mb-3">
            <Sparkles className="w-5 h-5 text-violet-400 animate-pulse" />
            <div className="flex-1 min-w-0">
              <div className="font-bold truncate">{procesando.archivo}</div>
              <div className="text-xs text-zinc-400 font-mono">
                {procesando.fase === 'extrayendo' && 'Extrayendo texto...'}
                {procesando.fase === 'generando' && `Generando preguntas con IA · ${procesando.progreso}/${procesando.total} bloques`}
              </div>
            </div>
            <Loader2 className="w-5 h-5 text-violet-400 animate-spin" />
          </div>
          {procesando.fase === 'generando' && procesando.total > 0 && (
            <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all" 
                style={{ width: `${(procesando.progreso / procesando.total) * 100}%` }} />
            </div>
          )}
          <div className="text-[11px] text-zinc-500 font-mono mt-2">
            Procesando hasta {TAMANO_LOTE} bloques en paralelo. Materiales largos pueden tardar 1-2 minutos.
          </div>
        </div>
      )}

      <div className="bg-violet-500/5 border border-violet-500/20 rounded-xl p-4 flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-violet-400 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-zinc-300">
          <strong className="text-violet-300">Generación con IA.</strong> Las preguntas se generan con Claude Sonnet 4 a partir de tu material. Cada bloque de ~8000 caracteres genera 10 preguntas. Materiales largos generan más preguntas automáticamente.
        </div>
      </div>

      {previewMat && (
        <Modal onClose={() => setPreviewMat(null)} titulo={`Vista previa: ${previewMat.nombre}`}>
          <div className="space-y-3">
            <div className="text-xs font-mono text-zinc-500">
              {previewMat.textoCompleto || previewMat.texto.length} caracteres extraídos
              {previewMat.paginas && ` · ${previewMat.paginas} páginas`}
              {previewMat.numBloques && ` · ${previewMat.numBloques} bloques procesados`}
              · {previewMat.preguntas.length} preguntas generadas
            </div>
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 max-h-48 overflow-y-auto text-sm text-zinc-300 whitespace-pre-wrap">
              {previewMat.texto.slice(0, 2000)}{previewMat.texto.length > 2000 && '...'}
            </div>
            <div className="text-xs font-mono text-zinc-500 mb-2 mt-4">Primeras preguntas generadas:</div>
            {previewMat.preguntas.slice(0, 3).map((p, i) => (
              <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-sm space-y-1">
                <div className="font-bold">{p.pregunta}</div>
                <div className="text-emerald-400 text-xs">✓ {p.opciones[p.correcta]}</div>
                {p.explicacion && <div className="text-zinc-500 text-xs italic mt-1">{p.explicacion}</div>}
              </div>
            ))}
          </div>
        </Modal>
      )}

      {materiales.length === 0 && !procesando ? (
        <div className="border-2 border-dashed border-zinc-800 rounded-2xl p-12 text-center">
          <FileText className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
          <h3 className="font-display text-2xl mb-2">Aún no hay materiales</h3>
          <p className="text-zinc-500 mb-6">Sube un PDF, TXT o Markdown.</p>
          <button onClick={() => fileInputRef.current?.click()}
            className="bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-mono font-bold text-sm px-5 py-3 rounded-xl inline-flex items-center gap-2">
            <Upload className="w-4 h-4" /> SUBIR ARCHIVO
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {materiales.map(m => (
            <div key={m.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 hover:border-violet-500/40 transition-all">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 rounded-lg flex items-center justify-center flex-shrink-0 border border-violet-500/30">
                    <FileText className="w-5 h-5 text-violet-300" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold truncate">{m.nombre}</h4>
                    <p className="text-xs text-zinc-500 font-mono mt-1">{m.preguntas.length} preguntas · {(m.tamano / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
                <button onClick={() => eliminar(m.id)} className="text-zinc-600 hover:text-red-400 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => iniciarQuiz(m, 'clasico')} className="bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-mono text-xs font-bold px-3 py-2 rounded-lg flex items-center justify-center gap-1.5">
                  <Target className="w-3.5 h-3.5" /> CLÁSICO
                </button>
                <button onClick={() => iniciarQuiz(m, 'contrarreloj')} className="bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 text-amber-300 font-mono text-xs font-bold px-3 py-2 rounded-lg flex items-center justify-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" /> RELOJ
                </button>
                <button onClick={() => iniciarQuiz(m, 'competitivo')} className="bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 font-mono text-xs font-bold px-3 py-2 rounded-lg flex items-center justify-center gap-1.5">
                  <Crown className="w-3.5 h-3.5" /> COMPETITIVO
                </button>
                <button onClick={() => setPreviewMat(m)} className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-400 font-mono text-xs font-bold px-3 py-2 rounded-lg flex items-center justify-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> VER
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Grupos({ grupos, setGrupos, perfil, stats, onSelect, showNotif }) {
  const [creando, setCreando] = useState(false);
  const [nombre, setNombre] = useState('');
  const [emoji, setEmoji] = useState('🎯');
  const emojisGrupo = ['🎯', '⚔️', '🔥', '⚡', '🚀', '🎓', '📚', '🦊', '🐉', '🌟', '🎮', '🏆'];

  const crearGrupo = () => {
    if (!nombre.trim()) { showNotif('Pon un nombre al grupo', 'error'); return; }
    const numBots = 3 + Math.floor(Math.random() * 4);
    const botsElegidos = [...NOMBRES_BOT].sort(() => Math.random() - 0.5).slice(0, numBots);
    const nuevoGrupo = {
      id: `g_${Date.now()}`, nombre: nombre.trim(), emoji,
      codigo: Math.random().toString(36).slice(2, 8).toUpperCase(),
      creado: new Date().toISOString(),
      miembros: [
        { userId: 'me', nombre: perfil.nombre, avatar: perfil.avatar, xpSemanal: stats.xpSemanal, xpTotal: stats.xp, esBot: false },
        ...botsElegidos.map((b, i) => ({
          userId: `bot_${i}_${Date.now()}`, nombre: b.nombre, avatar: b.avatar,
          xpSemanal: Math.floor(Math.random() * 200), xpTotal: Math.floor(Math.random() * 800) + 200,
          esBot: true, skill: b.skill, vel: b.vel,
        })),
      ],
      retos: [], duelos: [],
    };
    setGrupos(prev => [nuevoGrupo, ...prev]);
    setCreando(false);
    setNombre('');
    showNotif(`✓ Grupo "${nombre}" creado`);
  };

  return (
    <div className="space-y-8 animate-slideIn">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <div className="text-zinc-500 font-mono text-xs tracking-widest uppercase mb-2">tus grupos</div>
          <h2 className="font-display text-4xl md:text-5xl font-black tracking-tighter">Grupos</h2>
        </div>
        <button onClick={() => setCreando(true)} className="bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-mono font-bold text-sm px-5 py-3 rounded-xl flex items-center gap-2 shadow-lg">
          <Plus className="w-4 h-4" /> CREAR GRUPO
        </button>
      </div>

      {creando && (
        <Modal onClose={() => setCreando(false)} titulo="Crear grupo">
          <div className="space-y-4">
            <div>
              <label className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-2 block">Nombre del grupo</label>
              <input value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Ej. Cálculo II - Grupo C" maxLength={40}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 focus:border-violet-500 focus:outline-none" />
            </div>
            <div>
              <label className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-2 block">Emoji</label>
              <div className="flex flex-wrap gap-2">
                {emojisGrupo.map(e => (
                  <button key={e} onClick={() => setEmoji(e)}
                    className={`w-12 h-12 rounded-xl text-2xl flex items-center justify-center transition-all ${
                      emoji === e ? 'bg-violet-500 ring-2 ring-violet-300' : 'bg-zinc-900 hover:bg-zinc-800'
                    }`}>{e}</button>
                ))}
              </div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-sm text-zinc-400">
              💡 En modo demo se añaden compañeros simulados con distintos niveles. Cuando se conecte el backend, podrás invitar a gente real con el código.
            </div>
            <button onClick={crearGrupo} className="w-full bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-mono font-bold py-3 rounded-xl">
              CREAR GRUPO
            </button>
          </div>
        </Modal>
      )}

      {grupos.length === 0 ? (
        <div className="border-2 border-dashed border-zinc-800 rounded-2xl p-12 text-center">
          <Users className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
          <h3 className="font-display text-2xl mb-2">Sin grupos todavía</h3>
          <p className="text-zinc-500 mb-6">Crea uno para empezar a competir.</p>
          <button onClick={() => setCreando(true)} className="bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-mono font-bold text-sm px-5 py-3 rounded-xl inline-flex items-center gap-2">
            <Plus className="w-4 h-4" /> CREAR GRUPO
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {grupos.map(g => {
            const ranking = [...g.miembros].sort((a, b) => (b.xpSemanal || 0) - (a.xpSemanal || 0));
            const yo = ranking.findIndex(m => m.userId === 'me') + 1;
            const retosPendientes = g.retos.filter(r => !r.resultados.find(res => res.userId === 'me')).length;
            return (
              <button key={g.id} onClick={() => onSelect(g.id)}
                className="bg-zinc-900 border border-zinc-800 hover:border-violet-500/50 rounded-2xl p-5 text-left transition-all group">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="text-3xl">{g.emoji}</div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold truncate">{g.nombre}</h4>
                      <div className="text-xs text-zinc-500 font-mono mt-0.5">{g.miembros.length} miembros</div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-zinc-600 group-hover:text-violet-400 group-hover:translate-x-1 transition-all" />
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="bg-zinc-800 px-2.5 py-1 rounded-md font-mono">
                    <span className="text-zinc-500">Posición:</span>{' '}
                    <span className={yo === 1 ? 'text-amber-400 font-bold' : yo <= 3 ? 'text-violet-300 font-bold' : 'text-zinc-300'}>#{yo}</span>
                  </span>
                  {retosPendientes > 0 && (
                    <span className="bg-orange-500/20 text-orange-300 px-2.5 py-1 rounded-md font-mono font-bold animate-pulse">
                      ⚡ {retosPendientes} reto{retosPendientes > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}function GrupoDetalle({ grupo, materiales, perfil, stats, onBack, setGrupos, setQuizActivo, showNotif }) {
  const [tab, setTab] = useState('ranking');
  const [creandoReto, setCreandoReto] = useState(false);
  const [creandoDuelo, setCreandoDuelo] = useState(false);

  if (!grupo) {
    return (
      <div className="text-center py-12">
        <p className="text-zinc-500">Grupo no encontrado.</p>
        <button onClick={onBack} className="mt-4 text-violet-400 font-mono">← Volver</button>
      </div>
    );
  }

  const ranking = [...grupo.miembros].sort((a, b) => (b.xpSemanal || 0) - (a.xpSemanal || 0));

  return (
    <div className="space-y-6 animate-slideIn">
      <button onClick={onBack} className="text-zinc-500 hover:text-zinc-300 font-mono text-sm flex items-center gap-2">
        <ArrowLeft className="w-4 h-4" /> VOLVER A GRUPOS
      </button>

      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="text-5xl">{grupo.emoji}</div>
          <div>
            <h2 className="font-display text-3xl md:text-4xl font-black tracking-tighter">{grupo.nombre}</h2>
            <button onClick={() => { navigator.clipboard?.writeText(grupo.codigo); showNotif(`Código ${grupo.codigo} copiado`); }}
              className="text-xs font-mono text-zinc-500 hover:text-violet-400 flex items-center gap-1 mt-1">
              <Copy className="w-3 h-3" /> Código: <span className="text-violet-300">{grupo.codigo}</span>
            </button>
          </div>
        </div>
        <button onClick={() => { if (confirm(`¿Eliminar el grupo "${grupo.nombre}"?`)) { setGrupos(prev => prev.filter(g => g.id !== grupo.id)); onBack(); } }}
          className="text-zinc-600 hover:text-red-400 p-2">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex gap-2 border-b border-zinc-800 -mx-6 px-6 overflow-x-auto">
        {[
          { id: 'ranking', label: 'Ranking', icon: <Trophy className="w-4 h-4" /> },
          { id: 'retos', label: 'Retos', icon: <Target className="w-4 h-4" />, badge: grupo.retos.filter(r => !r.resultados.find(res => res.userId === 'me')).length },
          { id: 'duelos', label: 'Duelos', icon: <Swords className="w-4 h-4" /> },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-3 font-mono text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
              tab === t.id ? 'border-violet-500 text-violet-300' : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}>
            {t.icon} {t.label}
            {t.badge > 0 && <span className="bg-orange-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">{t.badge}</span>}
          </button>
        ))}
      </div>

      {tab === 'ranking' && <RankingTab ranking={ranking} />}
      {tab === 'retos' && <RetosTab grupo={grupo} materiales={materiales} perfil={perfil} setGrupos={setGrupos} setQuizActivo={setQuizActivo} showNotif={showNotif} creando={creandoReto} setCreando={setCreandoReto} />}
      {tab === 'duelos' && <DuelosTab grupo={grupo} materiales={materiales} setQuizActivo={setQuizActivo} creando={creandoDuelo} setCreando={setCreandoDuelo} />}
    </div>
  );
}

function RankingTab({ ranking }) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-3">Ranking semanal · Se reinicia cada lunes</div>
      {ranking.map((m, i) => {
        const esYo = m.userId === 'me';
        const medalla = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : null;
        return (
          <div key={m.userId} className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
            esYo ? 'bg-violet-500/10 border-violet-500/40' : 'bg-zinc-900 border-zinc-800'
          } ${i === 0 ? 'animate-glow' : ''}`}>
            <div className="font-display font-black text-2xl w-10 text-center">
              {medalla || <span className="text-zinc-600">#{i + 1}</span>}
            </div>
            <div className="text-3xl">{m.avatar}</div>
            <div className="flex-1 min-w-0">
              <div className="font-bold truncate flex items-center gap-2">
                {m.nombre}
                {esYo && <span className="text-[10px] font-mono bg-violet-500 text-white px-1.5 py-0.5 rounded">TÚ</span>}
              </div>
              <div className="text-xs text-zinc-500 font-mono">Total: {m.xpTotal} XP</div>
            </div>
            <div className="text-right">
              <div className="font-display font-black text-xl">{m.xpSemanal || 0}</div>
              <div className="text-[10px] font-mono text-zinc-500 uppercase">XP esta sem.</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RetosTab({ grupo, materiales, perfil, setGrupos, setQuizActivo, showNotif, creando, setCreando }) {
  const crearReto = (material) => {
    const preguntas = [...material.preguntas].sort(() => Math.random() - 0.5).slice(0, 10);
    const nuevoReto = {
      id: `r_${Date.now()}`,
      materialId: material.id, materialNombre: material.nombre,
      creadoPor: perfil.nombre, fechaCreado: new Date().toISOString(),
      preguntas, resultados: [],
    };
    grupo.miembros.filter(m => m.esBot).forEach(bot => {
      const sim = simularBotEnQuiz(bot, preguntas);
      nuevoReto.resultados.push({
        userId: bot.userId, nombre: bot.nombre, avatar: bot.avatar,
        aciertos: sim.aciertos, fallos: sim.fallos, tiempoMs: sim.tiempoTotal * 1000,
      });
    });
    nuevoReto.resultados.sort((a, b) => b.aciertos - a.aciertos || a.tiempoMs - b.tiempoMs);
    setGrupos(prev => prev.map(g => g.id === grupo.id ? { ...g, retos: [nuevoReto, ...g.retos] } : g));
    setCreando(false);
    showNotif(`✓ Reto creado · ${preguntas.length} preguntas`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-xs font-mono uppercase tracking-widest text-zinc-500">Retos · Mismo quiz, gana el mejor</div>
        <button onClick={() => setCreando(true)} disabled={materiales.length === 0}
          className="bg-violet-500 hover:bg-violet-400 text-white font-mono font-bold text-xs px-3 py-2 rounded-lg flex items-center gap-1.5 disabled:opacity-50">
          <Plus className="w-3.5 h-3.5" /> NUEVO RETO
        </button>
      </div>

      {creando && (
        <Modal onClose={() => setCreando(false)} titulo="Elige el material del reto">
          <div className="space-y-2">
            {materiales.length === 0 ? (
              <p className="text-zinc-500 text-sm">Sube material primero en la Biblioteca.</p>
            ) : materiales.map(m => (
              <button key={m.id} onClick={() => crearReto(m)}
                className="w-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-violet-500 p-4 rounded-xl text-left transition-all">
                <div className="font-bold">{m.nombre}</div>
                <div className="text-xs text-zinc-500 font-mono mt-1">{m.preguntas.length} preguntas disponibles</div>
              </button>
            ))}
          </div>
        </Modal>
      )}

      {grupo.retos.length === 0 ? (
        <div className="border-2 border-dashed border-zinc-800 rounded-2xl p-10 text-center">
          <Target className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
          <p className="text-zinc-500 mb-1">No hay retos en este grupo</p>
          <p className="text-xs text-zinc-600 font-mono">Crea uno con material de tu biblioteca</p>
        </div>
      ) : grupo.retos.map(r => {
        const yaJugue = r.resultados.find(res => res.userId === 'me');
        const yo = r.resultados.findIndex(res => res.userId === 'me') + 1;
        return (
          <div key={r.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex-1 min-w-0">
                <div className="font-bold truncate">{r.materialNombre}</div>
                <div className="text-xs text-zinc-500 font-mono mt-1">{r.preguntas.length} preguntas · creado por {r.creadoPor}</div>
              </div>
              {yaJugue ? (
                <span className="text-xs font-mono font-bold bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded">
                  #{yo} de {r.resultados.length}
                </span>
              ) : (
                <button onClick={() => setQuizActivo({ modo: 'reto_grupo', preguntas: r.preguntas, materialNombre: r.materialNombre, contextoGrupo: { grupoId: grupo.id, retoId: r.id } })}
                  className="bg-orange-500 hover:bg-orange-400 text-white font-mono font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 animate-pulse">
                  <Play className="w-3.5 h-3.5" /> JUGAR
                </button>
              )}
            </div>
            {r.resultados.length > 0 && (
              <div className="space-y-1.5 pt-3 border-t border-zinc-800">
                {r.resultados.slice(0, 5).map((res, i) => (
                  <div key={res.userId} className={`flex items-center gap-3 text-sm ${res.userId === 'me' ? 'text-violet-300' : 'text-zinc-300'}`}>
                    <span className="font-mono font-bold w-6 text-zinc-500">{i + 1}</span>
                    <span className="text-lg">{res.avatar}</span>
                    <span className="flex-1 truncate">{res.nombre}</span>
                    <span className="font-mono text-xs">{res.aciertos}/{r.preguntas.length}</span>
                    <span className="font-mono text-xs text-zinc-500">{Math.round(res.tiempoMs / 1000)}s</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function DuelosTab({ grupo, materiales, setQuizActivo, creando, setCreando }) {
  const [rivalSel, setRivalSel] = useState(null);
  const rivales = grupo.miembros.filter(m => m.userId !== 'me');

  const iniciarDuelo = (rival, material) => {
    const preguntas = [...material.preguntas].sort(() => Math.random() - 0.5).slice(0, 8);
    const rivalResultado = simularBotEnQuiz(rival, preguntas);
    setQuizActivo({
      modo: 'duelo', preguntas, materialNombre: material.nombre,
      contextoGrupo: { grupoId: grupo.id, rivalNombre: rival.nombre, rivalAvatar: rival.avatar, rivalResultado },
    });
    setCreando(false);
    setRivalSel(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-xs font-mono uppercase tracking-widest text-zinc-500">Duelos 1 vs 1 · 8 preguntas</div>
        <button onClick={() => setCreando(true)} disabled={materiales.length === 0 || rivales.length === 0}
          className="bg-red-500 hover:bg-red-400 text-white font-mono font-bold text-xs px-3 py-2 rounded-lg flex items-center gap-1.5 disabled:opacity-50">
          <Swords className="w-3.5 h-3.5" /> RETAR
        </button>
      </div>

      {creando && (
        <Modal onClose={() => { setCreando(false); setRivalSel(null); }} titulo={rivalSel ? 'Elige el material' : 'Elige tu rival'}>
          {!rivalSel ? (
            <div className="space-y-2">
              {rivales.map(r => (
                <button key={r.userId} onClick={() => setRivalSel(r)}
                  className="w-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-red-500 p-4 rounded-xl text-left flex items-center gap-3 transition-all">
                  <div className="text-3xl">{r.avatar}</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold truncate">{r.nombre}</div>
                    <div className="text-xs text-zinc-500 font-mono">{r.xpTotal} XP totales</div>
                  </div>
                  <Swords className="w-4 h-4 text-red-400" />
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 mb-3 flex items-center gap-3">
                <span className="text-xs font-mono uppercase text-zinc-500">Rival:</span>
                <span className="text-2xl">{rivalSel.avatar}</span>
                <span className="font-bold">{rivalSel.nombre}</span>
              </div>
              {materiales.map(m => (
                <button key={m.id} onClick={() => iniciarDuelo(rivalSel, m)}
                  className="w-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-red-500 p-4 rounded-xl text-left transition-all">
                  <div className="font-bold">{m.nombre}</div>
                  <div className="text-xs text-zinc-500 font-mono mt-1">{m.preguntas.length} preguntas</div>
                </button>
              ))}
            </div>
          )}
        </Modal>
      )}

      <div className="border-2 border-dashed border-zinc-800 rounded-2xl p-10 text-center">
        <Swords className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
        <p className="text-zinc-500 mb-1">Reta a un compañero</p>
        <p className="text-xs text-zinc-600 font-mono">8 preguntas · gana quien más acierte</p>
      </div>
    </div>
  );
}

function Modal({ children, titulo, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 flex items-center justify-center p-4 animate-slideIn">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display text-2xl font-bold">{titulo}</h3>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300">
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function QuizPlayer({ config, onFinish, onExit }) {
  const { modo, preguntas, tiempo: tiempoTotal, materialNombre, contextoGrupo } = config;
  const [idx, setIdx] = useState(0);
  const [seleccion, setSeleccion] = useState(null);
  const [mostrarResp, setMostrarResp] = useState(false);
  const [aciertos, setAciertos] = useState(0);
  const [fallos, setFallos] = useState(0);
  const [falladas, setFalladas] = useState([]);
  const [tiempoRestante, setTiempoRestante] = useState(tiempoTotal);
  const [acabado, setAcabado] = useState(false);
  const [combo, setCombo] = useState(0);
  const [comboMax, setComboMax] = useState(0);
  const [tiempoInicio] = useState(Date.now());

  const pregunta = preguntas[idx];
  const esCompetitivo = modo === 'competitivo' || modo === 'duelo';

  useEffect(() => {
    if (modo !== 'contrarreloj' || acabado) return;
    if (tiempoRestante <= 0) { setAcabado(true); return; }
    const t = setTimeout(() => setTiempoRestante(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [tiempoRestante, modo, acabado]);

  const responder = (i) => {
    if (mostrarResp) return;
    setSeleccion(i);
    const correcto = i === pregunta.correcta;
    if (correcto) {
      setAciertos(a => a + 1);
      const c = combo + 1;
      setCombo(c);
      setComboMax(cm => Math.max(cm, c));
    } else {
      setFallos(f => f + 1);
      setCombo(0);
      setFalladas(prev => [...prev, pregunta]);
    }
    if (esCompetitivo) {
      setTimeout(() => siguiente(), 700);
    } else {
      setMostrarResp(true);
    }
  };

  const siguiente = () => {
    if (idx + 1 >= preguntas.length) setAcabado(true);
    else { setIdx(i => i + 1); setSeleccion(null); setMostrarResp(false); }
  };

  if (acabado) {
    return <ResultadoQuiz aciertos={aciertos} fallos={fallos} totalPreguntas={preguntas.length} comboMax={comboMax} modo={modo} contextoGrupo={contextoGrupo}
      onContinuar={() => onFinish({ aciertos, fallos, modo, preguntasFalladas: falladas, tiempoTotal: Date.now() - tiempoInicio, contextoGrupo })} />;
  }

  if (!pregunta) return null;

  const progreso = ((idx + (mostrarResp ? 1 : 0)) / preguntas.length) * 100;
  const titulosModo = {
    clasico: 'Quiz clásico', contrarreloj: 'Contrarreloj', competitivo: 'Modo competitivo',
    fallos: 'Repaso de fallos', duelo: `Duelo vs ${contextoGrupo?.rivalNombre || ''}`, reto_grupo: 'Reto de grupo',
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <button onClick={onExit} className="text-zinc-500 hover:text-zinc-300"><X className="w-5 h-5" /></button>
            <div className="flex items-center gap-4 font-mono text-sm">
              <span className="text-zinc-400">{idx + 1} / {preguntas.length}</span>
              {combo >= 3 && <span className="bg-orange-500/20 text-orange-300 px-2 py-1 rounded font-bold animate-pop">🔥 x{combo}</span>}
              {modo === 'contrarreloj' && (
                <span className={`flex items-center gap-1 font-bold ${tiempoRestante <= 10 ? 'text-red-400 animate-pulse' : 'text-amber-300'}`}>
                  <Clock className="w-4 h-4" /> {tiempoRestante}s
                </span>
              )}
              {modo === 'duelo' && contextoGrupo && <span className="text-2xl">{contextoGrupo.rivalAvatar}</span>}
            </div>
          </div>
          <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500" style={{ width: `${progreso}%` }} />
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-3xl w-full animate-slideIn" key={idx}>
          <div className="font-mono text-xs tracking-widest uppercase text-zinc-500 mb-4">
            {titulosModo[modo] || materialNombre}
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-bold leading-tight mb-10">
            {pregunta.pregunta}
          </h2>
          <div className="space-y-3">
            {pregunta.opciones.map((op, i) => {
              const esCorrecta = i === pregunta.correcta;
              const esSel = i === seleccion;
              let estilo = 'bg-zinc-900 border-zinc-800 hover:border-zinc-600 hover:bg-zinc-800';
              let icon = null;
              if (mostrarResp || (esCompetitivo && seleccion !== null)) {
                if (esCorrecta) { estilo = 'bg-emerald-500/15 border-emerald-500 text-emerald-100'; icon = <Check className="w-5 h-5 text-emerald-400" />; }
                else if (esSel) { estilo = 'bg-red-500/15 border-red-500 text-red-100 animate-shake'; icon = <X className="w-5 h-5 text-red-400" />; }
                else estilo = 'bg-zinc-900 border-zinc-800 opacity-50';
              }
              return (
                <button key={i} onClick={() => responder(i)} disabled={mostrarResp || (esCompetitivo && seleccion !== null)}
                  className={`w-full p-4 md:p-5 rounded-xl border-2 text-left transition-all flex items-center gap-4 ${estilo}`}>
                  <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center font-mono font-bold text-sm flex-shrink-0">
                    {String.fromCharCode(65 + i)}
                  </div>
                  <div className="flex-1">{op}</div>
                  {icon}
                </button>
              );
            })}
          </div>

          {mostrarResp && pregunta.explicacion && (
            <div className="mt-6 p-4 bg-zinc-900 border border-zinc-800 rounded-xl animate-slideIn">
              <div className="font-mono text-xs tracking-widest uppercase text-violet-400 mb-2">Explicación</div>
              <p className="text-zinc-300 leading-relaxed">{pregunta.explicacion}</p>
            </div>
          )}

          {mostrarResp && (
            <button onClick={siguiente}
              className="mt-6 w-full bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white font-mono font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2 animate-slideIn">
              {idx + 1 >= preguntas.length ? 'VER RESULTADO' : 'SIGUIENTE'}
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <div className="border-t border-zinc-800 bg-zinc-950/90 backdrop-blur-sm p-4">
        <div className="max-w-3xl mx-auto flex items-center justify-around font-mono text-sm">
          <div className="flex items-center gap-2 text-emerald-400"><Check className="w-4 h-4" /><span className="font-bold">{aciertos}</span></div>
          <div className="flex items-center gap-2 text-red-400"><X className="w-4 h-4" /><span className="font-bold">{fallos}</span></div>
          <div className="flex items-center gap-2 text-orange-400"><Flame className="w-4 h-4" /><span className="font-bold">{comboMax}</span></div>
        </div>
      </div>
    </div>
  );
}

function ResultadoQuiz({ aciertos, fallos, totalPreguntas, comboMax, modo, contextoGrupo, onContinuar }) {
  const total = aciertos + fallos || 1;
  const precision = Math.round((aciertos / total) * 100);
  const perfecto = fallos === 0 && aciertos > 0;

  let mensaje = perfecto ? '¡Perfecto!' : precision >= 80 ? '¡Excelente!' : precision >= 50 ? 'Buen trabajo' : 'A seguir entrenando';
  let resultadoDuelo = null;

  if (modo === 'duelo' && contextoGrupo) {
    const r = contextoGrupo.rivalResultado;
    if (aciertos > r.aciertos) { mensaje = '¡Victoria!'; resultadoDuelo = 'gana'; }
    else if (aciertos < r.aciertos) { mensaje = 'Derrota'; resultadoDuelo = 'pierde'; }
    else { mensaje = '¡Empate!'; resultadoDuelo = 'empate'; }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 animate-slideIn">
      <div className="max-w-md w-full text-center">
        <div className="text-7xl mb-6">
          {modo === 'duelo' ? (resultadoDuelo === 'gana' ? '🏆' : resultadoDuelo === 'pierde' ? '😤' : '🤝') : (perfecto ? '💎' : precision >= 80 ? '⭐' : precision >= 50 ? '👍' : '💪')}
        </div>
        <h2 className="font-display text-5xl font-black mb-3 tracking-tighter">{mensaje}</h2>
        <div className="text-zinc-400 mb-8">
          {aciertos} de {totalPreguntas} aciertos · precisión {precision}%
        </div>

        {modo === 'duelo' && contextoGrupo && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-6">
            <div className="grid grid-cols-2 gap-4">
              <div className={`p-4 rounded-xl ${resultadoDuelo === 'gana' ? 'bg-emerald-500/20 border border-emerald-500' : 'bg-zinc-800'}`}>
                <div className="text-3xl mb-2">🎓</div>
                <div className="text-xs font-mono text-zinc-400 mb-1">TÚ</div>
                <div className="font-display text-3xl font-black">{aciertos}</div>
              </div>
              <div className={`p-4 rounded-xl ${resultadoDuelo === 'pierde' ? 'bg-emerald-500/20 border border-emerald-500' : 'bg-zinc-800'}`}>
                <div className="text-3xl mb-2">{contextoGrupo.rivalAvatar}</div>
                <div className="text-xs font-mono text-zinc-400 mb-1 truncate">{contextoGrupo.rivalNombre}</div>
                <div className="font-display text-3xl font-black">{contextoGrupo.rivalResultado.aciertos}</div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 mb-8">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
            <div className="text-xs font-mono text-zinc-500 uppercase mb-1">Aciertos</div>
            <div className="font-display text-2xl font-black text-emerald-400">{aciertos}</div>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
            <div className="text-xs font-mono text-zinc-500 uppercase mb-1">Fallos</div>
            <div className="font-display text-2xl font-black text-red-400">{fallos}</div>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
            <div className="text-xs font-mono text-zinc-500 uppercase mb-1">Combo</div>
            <div className="font-display text-2xl font-black text-orange-400">{comboMax}</div>
          </div>
        </div>

        <button onClick={onContinuar}
          className="w-full bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white font-mono font-bold py-4 rounded-xl">
          CONTINUAR
        </button>
      </div>
    </div>
  );
}

function Estadisticas({ stats }) {
  const total = stats.aciertos + stats.fallos;
  const precision = total > 0 ? Math.round((stats.aciertos / total) * 100) : 0;
  const nivel = calculateLevel(stats.xp);

  return (
    <div className="space-y-8 animate-slideIn">
      <div>
        <div className="text-zinc-500 font-mono text-xs tracking-widest uppercase mb-2">tu progreso</div>
        <h2 className="font-display text-4xl md:text-5xl font-black tracking-tighter">Estadísticas</h2>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Nivel" valor={nivel} sub={`${stats.xp} XP`} icon={<Star className="w-5 h-5" />} color="violet" />
        <StatCard label="Quizzes" valor={stats.quizzesCompletados} sub="completados" icon={<Trophy className="w-5 h-5" />} color="emerald" />
        <StatCard label="Precisión" valor={`${precision}%`} sub={`${stats.aciertos}/${total}`} icon={<Target className="w-5 h-5" />} color="blue" />
        <StatCard label="Mejor racha" valor={stats.rachaMaxima} sub={`actual: ${stats.rachaActual}`} icon={<Flame className="w-5 h-5" />} color="orange" />
        <StatCard label="Duelos ganados" valor={stats.duelosGanados || 0} sub="victorias" icon={<Swords className="w-5 h-5" />} color="red" />
        <StatCard label="XP semana" valor={stats.xpSemanal} sub="esta semana" icon={<Zap className="w-5 h-5" />} color="amber" />
        <StatCard label="Por repasar" valor={stats.fallosHistoricos.length} sub="preguntas" icon={<RotateCcw className="w-5 h-5" />} color="blue" />
        <StatCard label="Logros" valor={`${stats.logros.length}/${ACHIEVEMENTS.length}`} sub="desbloqueados" icon={<Medal className="w-5 h-5" />} color="violet" />
      </div>

      <section>
        <h3 className="font-mono text-xs tracking-widest uppercase text-zinc-500 mb-4">Logros</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map(a => {
            const desb = stats.logros.includes(a.id);
            return (
              <div key={a.id} className={`p-4 rounded-xl border flex items-center gap-4 ${
                desb ? 'bg-violet-500/10 border-violet-500/40' : 'bg-zinc-900 border-zinc-800 opacity-50'
              }`}>
                <div className="text-3xl">{a.icon}</div>
                <div>
                  <div className="font-bold">{a.titulo}</div>
                  <div className="text-sm text-zinc-400">{a.desc}</div>
                </div>
                {desb && <Check className="w-5 h-5 text-violet-400 ml-auto" />}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, valor, sub, icon, color }) {
  const colors = {
    violet: 'text-violet-400', amber: 'text-amber-400', emerald: 'text-emerald-400',
    blue: 'text-blue-400', orange: 'text-orange-400', red: 'text-red-400',
  };
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
      <div className={`${colors[color]} mb-3`}>{icon}</div>
      <div className="font-display text-3xl md:text-4xl font-black">{valor}</div>
      <div className="text-sm text-zinc-400 mt-1">{label}</div>
      <div className="text-xs text-zinc-600 font-mono mt-1">{sub}</div>
    </div>
  );
}

function Nav({ view, setView }) {
  const items = [
    { id: 'home', label: 'Inicio', icon: <HomeIcon className="w-5 h-5" /> },
    { id: 'biblioteca', label: 'Material', icon: <Library className="w-5 h-5" /> },
    { id: 'grupos', label: 'Grupos', icon: <Users className="w-5 h-5" /> },
    { id: 'estadisticas', label: 'Stats', icon: <BarChart3 className="w-5 h-5" /> },
  ];
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800 z-30">
      <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-around">
        {items.map(item => (
          <button key={item.id} onClick={() => setView(item.id)}
            className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all ${
              view === item.id ? 'text-violet-400' : 'text-zinc-500 hover:text-zinc-300'
            }`}>
            {item.icon}
            <span className="text-[10px] font-mono font-bold tracking-wider uppercase">{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}