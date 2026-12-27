import { getUiIcon } from '../components/Icons.js';
import { LEADERBOARD_PEERS } from '../data/exercises.js';
import { STUDENT_PROFILE } from '../data/homeData.js';
import { escapeHtml } from '../utils/html.js';

const TEAM_LABELS = ['A', 'B', 'C', 'D'];

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  return parts.map((part) => part[0]).join('').slice(0, 2).toUpperCase() || '?';
}

function buildFallbackStudentRows({ studentName, displayClass, totalPoints, exercise, exercisePoints, studentTeam }) {
  return [
    ...LEADERBOARD_PEERS.map((player, index) => ({
      ...player,
      team: TEAM_LABELS[index % TEAM_LABELS.length],
      points: exercise ? exercise.leaderboardScores[index] ?? 0 : player.points,
      isCurrentUser: false,
    })),
    {
      name: `${studentName} (Kamu)`,
      shortName: `${studentName.split(' ')[0]} (Kamu)`,
      initials: getInitials(studentName),
      className: displayClass,
      team: studentTeam || 'A',
      points: exercise ? exercisePoints : totalPoints,
      movement: '↑ 1',
      isCurrentUser: true,
    },
  ].sort((a, b) => b.points - a.points);
}

function buildFallbackTeamRows(studentRows, studentTeam) {
  const myTeam = String(studentTeam || '').trim().toUpperCase();
  return TEAM_LABELS.map((team) => {
    const members = studentRows.filter((row) => String(row.team || '').toUpperCase() === team);
    const points = members.reduce((sum, row) => sum + (Number(row.points) || 0), 0);
    return {
      team,
      name: `Tim ${team}`,
      shortName: `Tim ${team}`,
      initials: team,
      memberCount: members.length,
      points,
      isCurrentTeam: Boolean(myTeam && team === myTeam),
    };
  })
    .sort((a, b) => b.points - a.points || a.team.localeCompare(b.team))
    .map((item, index) => ({ ...item, rank: index + 1 }));
}

function mapApiStudents(apiStudents, displayClass, studentName) {
  return (apiStudents || []).map((item) => {
    const isMe = Boolean(item.saya);
    const rawName = String(item.nama || (isMe ? studentName : 'Siswa')).trim();
    const firstWord = rawName.split(/\s+/)[0] || rawName;
    const teamText = item.tim ? `Tim ${item.tim}` : displayClass;
    return {
      rank: Number(item.peringkat) || 0,
      name: isMe ? `${rawName} (Kamu)` : rawName,
      shortName: isMe ? `${firstWord} (Kamu)` : firstWord,
      initials: getInitials(rawName),
      className: item.tim ? `${displayClass} · ${teamText}` : displayClass,
      team: String(item.tim || '').toUpperCase(),
      points: Number(item.poin) || 0,
      movement: '—',
      isCurrentUser: isMe,
    };
  });
}

function mapApiTeams(apiTeams, studentTeam) {
  const myTeam = String(studentTeam || '').trim().toUpperCase();
  return (apiTeams || []).map((item, index) => {
    const team = String(item.tim || '').toUpperCase();
    const memberCount = Number(item.jumlahSiswa) || 0;
    return {
      rank: Number(item.peringkat) || index + 1,
      team,
      name: myTeam && team === myTeam ? `Tim ${team} (Timmu)` : `Tim ${team}`,
      shortName: `Tim ${team}`,
      initials: team || '?',
      memberCount,
      points: Number(item.poin) || 0,
      isCurrentTeam: Boolean(myTeam && team === myTeam),
    };
  });
}

export function createRankingsPage({
  totalPoints = 0,
  exercise = null,
  exercisePoints = 0,
  studentName = STUDENT_PROFILE.name,
  studentClass = STUDENT_PROFILE.className,
  studentTeam = '',
  loadRanking,
  onBackToExercises,
} = {}) {
  const displayClass = studentClass.replace(/^Kelas\s+/i, '');
  const page = document.createElement('section');
  page.className = 'rankings-page page-enter';
  page.setAttribute('aria-label', exercise ? `Leaderboard ${exercise.title}` : 'Peringkat siswa');

  let activeTab = 'siswa'; // 'siswa' | 'tim'
  let activePeriod = 'minggu'; // 'minggu' | 'bulan'
  let isLoading = false;
  let apiError = '';
  let destroyed = false;
  const periodCache = new Map();

  const fallbackStudents = buildFallbackStudentRows({
    studentName,
    displayClass,
    totalPoints,
    exercise,
    exercisePoints,
    studentTeam,
  });

  const getCurrentData = () => {
    const cached = !exercise ? periodCache.get(activePeriod) : null;
    if (cached) {
      return {
        students: mapApiStudents(cached.siswa, displayClass, studentName),
        teams: mapApiTeams(cached.tim, studentTeam),
        source: 'api',
      };
    }
    return {
      students: fallbackStudents,
      teams: buildFallbackTeamRows(fallbackStudents, studentTeam),
      source: 'fallback',
    };
  };

  const renderPodiumItem = (item, rank, isTeam) => {
    const isCurrent = isTeam ? item.isCurrentTeam : item.isCurrentUser;
    const label = item.shortName || item.name;
    const sublabel = isTeam
      ? `${(Number(item.points) || 0).toLocaleString('id-ID')} poin · ${item.memberCount} siswa`
      : `${(Number(item.points) || 0).toLocaleString('id-ID')} poin`;
    return `
      <article class="podium-player podium-player--${rank} ${isCurrent ? 'is-current-user' : ''}">
        <div class="podium-avatar-wrap">
          ${rank === 1 ? '<span class="podium-crown" aria-label="Juara pertama">♛</span>' : ''}
          <span class="podium-avatar">${escapeHtml(item.initials)}</span>
        </div>
        <strong>${escapeHtml(label)}</strong>
        <small>${escapeHtml(sublabel)}</small>
        <span class="podium-place">${rank === 1 ? '♛' : rank}</span>
      </article>
    `;
  };

  const render = () => {
    const { students, teams, source } = getCurrentData();
    const isTeam = activeTab === 'tim';
    const items = isTeam ? teams : students;
    const currentIndex = items.findIndex((item) => (isTeam ? item.isCurrentTeam : item.isCurrentUser));
    const currentRank = currentIndex >= 0 ? currentIndex + 1 : 0;
    const currentItem = currentIndex >= 0 ? items[currentIndex] : null;
    const nextItem = currentRank > 1 ? items[currentRank - 2] : null;
    const pointsToNext = nextItem && currentItem
      ? Math.max(0, nextItem.points - currentItem.points)
      : 0;

    const podiumHtml = items.length
      ? items.slice(0, 3).map((item, idx) => renderPodiumItem(item, idx + 1, isTeam)).join('')
      : '<p class="ranking-empty-state">Belum ada data peringkat.</p>';

    const listRows = items.slice(3).map((item, idx) => {
      const rank = idx + 4;
      const isCurrent = isTeam ? item.isCurrentTeam : item.isCurrentUser;
      const subtitle = isTeam ? `${item.memberCount} siswa` : item.className;
      const movement = isTeam ? '' : (item.movement || '—');
      const movementClass = movement.startsWith('↑')
        ? 'is-up'
        : movement.startsWith('↓')
        ? 'is-down'
        : 'is-neutral';
      return `
        <li class="ranking-row ${isCurrent ? 'is-current-user' : ''}">
          <span class="ranking-number">${rank}</span>
          <span class="ranking-avatar ranking-avatar--${rank % 4}">${escapeHtml(item.initials)}</span>
          <span class="ranking-player">
            <strong>${escapeHtml(item.name)}</strong>
            <small>${escapeHtml(subtitle)}</small>
          </span>
          <span class="ranking-movement ${movementClass}">${escapeHtml(movement || '—')}</span>
          <strong class="ranking-points">${(Number(item.points) || 0).toLocaleString('id-ID')} <small>poin</small></strong>
        </li>
      `;
    }).join('');

    const noteText = currentItem
      ? nextItem
        ? `${isTeam ? `Tim ${currentItem.team}` : 'Kamu'} - ${pointsToNext.toLocaleString('id-ID')} poin lagi untuk naik ke #${currentRank - 1}`
        : `${isTeam ? `Tim ${currentItem.team}` : 'Kamu'} berada di posisi #1`
      : isTeam
      ? 'Tim kamu belum tergabung pada daftar peringkat.'
      : 'Data peringkat kamu belum tersedia.';

    const statusBanner = !exercise && isLoading && source !== 'api'
      ? '<p class="ranking-status-note" role="status">Memuat peringkat dari server...</p>'
      : !exercise && apiError
      ? `<p class="ranking-status-note is-warning" role="status">${escapeHtml(apiError)}</p>`
      : '';

    page.innerHTML = `
      <header class="ranking-page-top">
        <button type="button" class="ranking-back-icon" data-back aria-label="Kembali">
          ${getUiIcon('arrowLeft', 'learning-header-icon')}
        </button>
        <h1>Peringkat</h1>
        <span class="ranking-class-badge">${escapeHtml(displayClass)}</span>
      </header>
      <span class="ranking-spark ranking-spark--one" aria-hidden="true">✦</span>
      <span class="ranking-spark ranking-spark--two" aria-hidden="true">✦</span>
      <span class="ranking-spark ranking-spark--three" aria-hidden="true">✧</span>

      ${exercise ? `
        <div class="ranking-exercise-banner">
          <div><span>Latihan</span><strong>${escapeHtml(exercise.title)}</strong></div>
          <div><span>Poin kamu</span><strong>${exercisePoints.toLocaleString('id-ID')}</strong></div>
        </div>
      ` : ''}

      <div class="ranking-tabs" role="tablist" aria-label="Jenis peringkat">
        <button type="button" role="tab" aria-selected="${activeTab === 'siswa'}" class="ranking-tab ${activeTab === 'siswa' ? 'is-active' : ''}" data-tab="siswa">Siswa</button>
        <button type="button" role="tab" aria-selected="${activeTab === 'tim'}" class="ranking-tab ${activeTab === 'tim' ? 'is-active' : ''}" data-tab="tim">Tim</button>
      </div>
      <div class="ranking-period-row" aria-label="Periode peringkat">
        <button type="button" aria-pressed="${activePeriod === 'minggu'}" class="ranking-period ${activePeriod === 'minggu' ? 'is-active' : ''}" data-period="minggu">Minggu ini</button>
        <button type="button" aria-pressed="${activePeriod === 'bulan'}" class="ranking-period ${activePeriod === 'bulan' ? 'is-active' : ''}" data-period="bulan">Bulan ini</button>
      </div>

      <div class="ranking-board-card">
        ${statusBanner}
        <section class="ranking-podium" aria-label="Tiga peringkat teratas">
          ${podiumHtml}
        </section>
        ${listRows ? `<ol class="ranking-list" start="4">${listRows}</ol>` : ''}
        <div class="ranking-progress-note">
          <strong class="ranking-current-rank">${currentRank ? `#${currentRank}` : '—'}</strong>
          <span class="ranking-note-copy">${escapeHtml(noteText)}</span>
          <strong class="ranking-progress-total">${(currentItem ? currentItem.points : 0).toLocaleString('id-ID')}</strong>
        </div>
        ${exercise ? `
          <button type="button" class="ranking-back-button" data-back-exercises>
            Kembali ke daftar latihan
          </button>
        ` : ''}
      </div>
      <div class="ranking-page-waves" aria-hidden="true">
        <svg viewBox="0 0 430 84" preserveAspectRatio="none">
          <path d="M0 44c52-25 87-22 132 3 42-31 89-31 131 0 43-26 99-26 167-1v38H0V44Z" fill="#DCEBFB"/>
          <path d="M0 63c51-24 100-20 143 1 49-20 96-15 141 4 44-20 93-17 146-1v17H0V63Z" fill="#BCD8F5"/>
        </svg>
      </div>
    `;
  };

  const fetchPeriod = async (period) => {
    if (exercise || typeof loadRanking !== 'function') return;
    isLoading = true;
    apiError = '';
    render();
    try {
      const data = await loadRanking(period);
      if (destroyed) return;
      if (data) {
        periodCache.set(period, data);
      }
      isLoading = false;
      apiError = '';
      if (activePeriod === period) render();
    } catch {
      if (destroyed) return;
      isLoading = false;
      apiError = 'Menampilkan data offline karena server tidak terhubung.';
      if (activePeriod === period) render();
    }
  };

  page.addEventListener('click', (event) => {
    const tabBtn = event.target.closest('[data-tab]');
    if (tabBtn) {
      const nextTab = tabBtn.dataset.tab;
      if (nextTab === 'siswa' || nextTab === 'tim') {
        activeTab = nextTab;
        render();
      }
      return;
    }

    const periodBtn = event.target.closest('[data-period]');
    if (periodBtn) {
      const nextPeriod = periodBtn.dataset.period;
      if ((nextPeriod === 'minggu' || nextPeriod === 'bulan') && nextPeriod !== activePeriod) {
        activePeriod = nextPeriod;
        if (!periodCache.has(nextPeriod)) {
          fetchPeriod(nextPeriod);
        } else {
          apiError = '';
          render();
        }
      }
      return;
    }

    if (event.target.closest('[data-back], [data-back-exercises]')) {
      onBackToExercises?.();
    }
  });

  render();
  if (!exercise && typeof loadRanking === 'function') {
    fetchPeriod(activePeriod);
  }

  const initialStudents = getCurrentData().students;
  const initialRank = initialStudents.findIndex((player) => player.isCurrentUser) + 1;

  return {
    element: page,
    rank: initialRank,
    destroy() {
      destroyed = true;
    },
  };
}
