import { StudentAvatarSvg, getUiIcon } from '../components/Icons.js';

const DEFAULT_QUESTION_SECONDS = 45;
const SAWAH_VALUES = [
  10, 20, 10, 30, 10,
  20, 50, 20, 10, 20,
  10, 20, 50, 20, 10,
  20, 10, 20, 50, 20,
  10, 30, 10, 20, 10,
];
const TEAM_COLORS = {
  A: '#3b82f6',
  B: '#ef4444',
  C: '#10b981',
  D: '#f59e0b',
};

export function createArenaQuizPage({
  onBack,
  onShowResult,
  onSubmitAnswer,
  playerName = 'Siswa',
  playerTeam = 'A',
  session,
  questions = [],
  initialProgress = null,
} = {}) {
  if (!questions.length) throw new Error('Sesi ini belum memiliki soal.');
  const sessionTitle = session?.nama || 'Sesi Arena';
  const isRebutSawah = session?.template === 'rebut_sawah';
  const myTeam = ['A', 'B', 'C', 'D'].includes(String(playerTeam).toUpperCase())
    ? String(playerTeam).toUpperCase()
    : 'A';
  const sawahPlots = SAWAH_VALUES.map((nilai, idx) => ({
    id: idx + 1,
    baris: Math.floor(idx / 5) + 1,
    kolom: (idx % 5) + 1,
    nilai,
    timPemilik: null,
  }));
  const page = document.createElement('section');
  page.className = 'quiz-page arena-quiz-page page-enter';
  page.setAttribute('aria-label', 'Arena sesi');
  page.innerHTML = `
    <header class="quiz-header">
      <button type="button" class="quiz-back" data-action="back" aria-label="Keluar dari arena">
        ${getUiIcon('arrowLeft', 'quiz-back-icon')}
      </button>
      <div class="quiz-brand">
        <strong class="arena-session-title"></strong>
        <span class="arena-player-label"></span>
      </div>
      <div class="quiz-avatar">${StudentAvatarSvg()}</div>
      <span class="quiz-chevron" aria-hidden="true">⌄</span>
    </header>

    <main class="quiz-panel">
      <section class="quiz-status">
        <div class="quiz-status-row">
          <span class="quiz-help-icon" aria-hidden="true">?</span>
          <strong class="quiz-counter"></strong>
          <span class="quiz-clock" aria-hidden="true">${clockIcon()}</span>
          <strong class="quiz-timer" aria-live="off"></strong>
        </div>
        <div class="quiz-progress-track" role="progressbar" aria-label="Progress soal" aria-valuemin="0" aria-valuemax="${questions.length}" aria-valuenow="1">
          <span class="quiz-progress-fill"></span>
        </div>
      </section>

      <div class="quiz-body">
        <section class="quiz-question-card">
          <h1 class="quiz-prompt"></h1>
        </section>
        <div class="quiz-answers" role="group" aria-label="Pilihan jawaban"></div>
        <p class="quiz-feedback" role="status" aria-live="polite"></p>

        <section class="quiz-score-card" aria-label="Statistik jawaban">
          <div class="quiz-score-item">
            <span class="quiz-score-icon quiz-star" aria-hidden="true">★</span>
            <span>Poin Saat Ini</span>
            <strong class="quiz-points">0</strong>
          </div>
          <div class="quiz-score-item">
            <span class="quiz-score-icon quiz-bolt" aria-hidden="true">ϟ</span>
            <span>Kecepatan Jawab</span>
            <strong><b class="quiz-speed">0.0</b> <small>s/soal</small></strong>
          </div>
        </section>

        <div class="quiz-actions">
          ${isRebutSawah ? `
            <button type="button" class="quiz-statistics-btn sawah-board-btn" data-action="open-sawah">
              <span>Papan Sawah</span>
            </button>
          ` : `
            <button type="button" class="quiz-statistics-btn" data-action="statistics">
              ${chartIcon()}<span>Lihat Statistik</span>
            </button>
          `}
          <button type="button" class="quiz-submit-btn" data-action="submit">
            <span class="quiz-submit-check" aria-hidden="true">✓</span>
            <span class="quiz-submit-label">Kirim Jawaban</span>
          </button>
        </div>
      </div>
    </main>
    <div class="quiz-landscape" aria-hidden="true">${landscapeSvg()}</div>

    <div class="quiz-modal" hidden>
      <section class="quiz-modal-card" role="dialog" aria-modal="true" aria-labelledby="quiz-modal-title">
        <button type="button" class="quiz-modal-close" data-action="close-statistics" aria-label="Tutup statistik">×</button>
        <span class="quiz-modal-kicker">Perjalanan belajarmu</span>
        <h2 id="quiz-modal-title">Statistik Kuis</h2>
        <p class="quiz-modal-summary"></p>
        <div class="quiz-modal-metrics"></div>
      </section>
    </div>

    ${isRebutSawah ? `
      <div class="sawah-modal" hidden>
        <section class="sawah-modal-card" role="dialog" aria-modal="true" aria-labelledby="sawah-modal-title">
          <div class="sawah-modal-head">
            <div>
              <span class="sawah-modal-kicker">Mode Rebut Sawah · Tim ${myTeam}</span>
              <h2 id="sawah-modal-title">Papan Sawah 5×5</h2>
            </div>
            <button type="button" class="quiz-modal-close" data-action="close-sawah" aria-label="Tutup papan sawah">×</button>
          </div>
          <p class="sawah-modal-instruction"></p>
          <div class="sawah-team-scores"></div>
          <div class="sawah-grid" role="grid" aria-label="Petak sawah 5 kali 5"></div>
          <div class="sawah-legend">
            ${Object.entries(TEAM_COLORS).map(([tim, color]) => `
              <span><i style="background:${color}"></i>Tim ${tim}${tim === myTeam ? ' (Kamu)' : ''}</span>
            `).join('')}
          </div>
        </section>
      </div>
    ` : ''}
  `;

  page.querySelector('.arena-session-title').textContent = sessionTitle;
  page.querySelector('.arena-player-label').textContent = isRebutSawah
    ? `${playerName} · Tim ${myTeam} · Rebut Sawah · Room ${session?.kodeRoom || ''}`
    : `${playerName} · Room ${session?.kodeRoom || ''}`;
  const prompt = page.querySelector('.quiz-prompt');
  const answers = page.querySelector('.quiz-answers');
  const feedback = page.querySelector('.quiz-feedback');
  const scoreLabel = page.querySelector('.quiz-points');
  const speedLabel = page.querySelector('.quiz-speed');
  const timerLabel = page.querySelector('.quiz-timer');
  const progress = page.querySelector('.quiz-progress-track');
  const progressFill = page.querySelector('.quiz-progress-fill');
  const submitLabel = page.querySelector('.quiz-submit-label');
  const submitButton = page.querySelector('.quiz-submit-btn');
  const statisticsModal = page.querySelector('.quiz-modal');
  const sawahModal = page.querySelector('.sawah-modal');
  let pendingSawahResult = null;
  let questionIndex = initialProgress?.soalId
    ? questions.findIndex((question) => question.id === initialProgress.soalId)
    : 0;
  let liveProgress = initialProgress;
  let selectedAnswer = null;
  let typedAnswer = '';
  let score = 0;
  let correctCount = 0;
  let questionSeconds = DEFAULT_QUESTION_SECONDS;
  let remainingSeconds = questionSeconds;
  let questionStartedAt = 0;
  let serverOffsetMs = Number(initialProgress?.serverOffsetMs) || 0;
  let timerDeadline = 0;
  let answerTimes = [];
  let timerId = null;
  let isAnswered = false;
  let isSubmitting = false;

  const stopTimer = () => {
    if (timerId !== null) window.clearInterval(timerId);
    timerId = null;
  };

  const averageAnswerTime = () => answerTimes.length
    ? answerTimes.reduce((total, seconds) => total + seconds, 0) / answerTimes.length
    : 0;

  const updateScoreStats = () => {
    scoreLabel.textContent = String(score);
    speedLabel.textContent = averageAnswerTime().toFixed(1);
  };

  const waktuServer = () => Date.now() + serverOffsetMs;

  const getRemainingSecondsFromProgress = () => {
    if (questionIndex < 0 || liveProgress?.jawabanDitampilkan || liveProgress?.status === 'selesai') {
      return 0;
    }
    if (questionStartedAt > 0) {
      timerDeadline = questionStartedAt + questionSeconds * 1000;
      return Math.max(0, Math.ceil((timerDeadline - waktuServer()) / 1000));
    }
    const serverRemaining = Number(liveProgress?.sisaDetik);
    if (Number.isFinite(serverRemaining)) {
      return Math.max(0, Math.ceil(serverRemaining));
    }
    return questionSeconds;
  };

  const updateTimer = () => {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;
    timerLabel.textContent = questionIndex < 0
      ? '--:--'
      : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    timerLabel.classList.toggle('is-low', questionIndex >= 0 && remainingSeconds <= 10);
  };

  const revealAnswers = () => {
    const correctAnswer = questions[questionIndex].answer ?? -1;
    answers.querySelectorAll('.quiz-answer').forEach((button, index) => {
      button.disabled = true;
      if (index === correctAnswer) button.classList.add('is-correct');
      if (index === selectedAnswer && selectedAnswer !== correctAnswer) {
        button.classList.add('is-wrong');
      }
    });
  };

  const startTimer = () => {
    stopTimer();
    if (questionIndex < 0 || liveProgress?.jawabanDitampilkan || liveProgress?.status === 'selesai') {
      return;
    }
    if (questionStartedAt <= 0) {
      questionStartedAt = Number(liveProgress?.mulaiMs) || Date.now();
    }
    timerDeadline = questionStartedAt + questionSeconds * 1000;

    const tick = () => {
      remainingSeconds = Math.max(0, Math.ceil((timerDeadline - waktuServer()) / 1000));
      updateTimer();
      if (remainingSeconds === 0) {
        stopTimer();
        if (!isAnswered && !isSubmitting) {
          finishAnswer(true);
        }
      }
    };

    tick();
    if (remainingSeconds > 0) {
      timerId = window.setInterval(tick, 200);
    }
  };

  const renderAnswers = (question) => {
    answers.replaceChildren();
    if (question.type === 'isian') {
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'practice-answer-input';
      input.placeholder = 'Tulis jawaban...';
      input.setAttribute('aria-label', 'Jawaban isian');
      answers.appendChild(input);
      return;
    }

    question.choices.forEach((choice, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `quiz-answer quiz-answer--${index % 4}`;
      button.dataset.answer = String(index);
      button.setAttribute('aria-pressed', 'false');

      const letter = document.createElement('strong');
      letter.textContent = String.fromCharCode(65 + index);
      const label = document.createElement('span');
      label.className = 'quiz-answer-label';
      label.textContent = choice;
      const indicator = document.createElement('span');
      indicator.className = 'quiz-answer-indicator';
      indicator.setAttribute('aria-hidden', 'true');
      indicator.textContent = '✓';
      button.append(letter, label, indicator);
      answers.appendChild(button);
    });
  };

  const renderQuestion = () => {
    stopTimer();
    if (questionIndex < 0) {
      selectedAnswer = null;
      typedAnswer = '';
      isAnswered = true;
      isSubmitting = false;
      prompt.textContent = 'Menunggu guru menampilkan soal...';
      answers.replaceChildren();
      feedback.textContent = '';
      page.querySelector('.quiz-counter').textContent = `Menunggu soal · ${questions.length} soal`;
      progress.setAttribute('aria-valuenow', '0');
      progressFill.style.width = '0%';
      timerLabel.textContent = '--:--';
      submitLabel.textContent = 'Menunggu soal';
      submitButton.disabled = true;
      return;
    }

    const question = questions[questionIndex];
    selectedAnswer = null;
    typedAnswer = '';
    isAnswered = Boolean(liveProgress?.jawabanDitampilkan || liveProgress?.status === 'selesai');
    isSubmitting = false;
    questionSeconds = Math.max(1, Number(question.durationSeconds) || DEFAULT_QUESTION_SECONDS);
    questionStartedAt = Number(liveProgress?.mulaiMs) || Date.now();
    remainingSeconds = getRemainingSecondsFromProgress();
    feedback.textContent = isAnswered ? 'Waktu soal ini berakhir. Menunggu soal berikutnya dari guru.' : '';
    prompt.textContent = question.prompt;
    page.querySelector('.quiz-counter').textContent = `Soal ${questionIndex + 1} / ${questions.length}`;
    progress.setAttribute('aria-valuenow', String(questionIndex + 1));
    progressFill.style.width = `${((questionIndex + 1) / questions.length) * 100}%`;
    renderAnswers(question);
    submitLabel.textContent = isAnswered ? 'Menunggu soal berikutnya' : 'Kirim Jawaban';
    submitButton.disabled = isAnswered;
    if (isAnswered) {
      answers.querySelectorAll('button, input').forEach((input) => {
        input.disabled = true;
      });
    }
    updateTimer();
    if (!isAnswered) startTimer();
  };

  const finishAnswer = async (timedOut = false) => {
    if (isAnswered || isSubmitting) return;
    if (questionIndex < 0) return;
    const question = questions[questionIndex];
    const input = answers.querySelector('input');
    typedAnswer = input?.value.trim() || '';
    if (!timedOut && question.type === 'isian' && !typedAnswer) {
      feedback.textContent = 'Tulis jawaban terlebih dahulu.';
      return;
    }
    if (!timedOut && question.type !== 'isian' && selectedAnswer === null) {
      feedback.textContent = 'Pilih salah satu jawaban terlebih dahulu.';
      return;
    }

    const elapsedBase = questionStartedAt > 0 ? waktuServer() - questionStartedAt : 0;
    const elapsedMs = timedOut
      ? questionSeconds * 1000
      : Math.max(0, Math.min(questionSeconds * 1000, elapsedBase));
    stopTimer();
    isSubmitting = true;
    submitButton.disabled = true;
    submitLabel.textContent = 'Mengirim...';

    let result;
    try {
      result = await onSubmitAnswer?.({
        question,
        selectedAnswer,
        typedAnswer,
        timeMs: elapsedMs,
        timedOut,
      });
      if (typeof result?.benar !== 'boolean') {
        throw new Error('API tidak mengembalikan hasil jawaban yang valid.');
      }
    } catch (error) {
      isSubmitting = false;
      feedback.textContent = error.message || 'Jawaban tidak dapat dikirim.';
      if (error.status === 403 || error.status === 409) {
        isAnswered = true;
      } else {
        submitButton.disabled = false;
        submitLabel.textContent = 'Coba Lagi';
        startTimer();
      }
      return;
    }

    const correctIndex = result.kunciHuruf
      ? question.options.findIndex((option) => option.huruf === result.kunciHuruf)
      : -1;
    question.answer = correctIndex;
    question.correctAnswerText = result.kunciTeks || '';
    question.explanation = result.pembahasan || '';
    const isCorrect = result.benar;
    const earnedPoints = Number(result.poin) || 0;
    const elapsedSeconds = elapsedMs / 1000;
    answerTimes.push(elapsedSeconds);
    score += earnedPoints;
    if (isCorrect) correctCount += 1;

    isSubmitting = false;
    isAnswered = true;
    revealAnswers();
    updateScoreStats();
    feedback.textContent = isCorrect
      ? `Benar! Kamu mendapat ${earnedPoints} poin.`
      : timedOut
      ? `Waktu habis. Jawaban benar: ${result.kunciTeks || '—'}.`
      : `Belum tepat. Jawaban benar: ${result.kunciTeks || '—'}.`;
    submitLabel.textContent = 'Jawaban Terkirim';
    const resultPayload = {
      isCorrect,
      question,
      questionNumber: questionIndex + 1,
      totalQuestions: questions.length,
      selectedAnswer,
      selectedText: question.type === 'isian' ? typedAnswer : '',
      earnedPoints,
      totalPoints: score,
      hasNext: questionIndex < questions.length - 1,
      exerciseId: session.id,
      exerciseTitle: sessionTitle,
      timedOut,
      questionSeconds,
      mulaiMs: questionStartedAt,
      serverOffsetMs,
    };

    if (isRebutSawah && isCorrect && sawahModal) {
      openSawahBoard({ claimMode: true, resultPayload });
      return;
    }
    onShowResult?.(resultPayload);
  };

  const renderSawahBoard = (claimMode = false) => {
    if (!sawahModal) return;
    const teamTotals = { A: 0, B: 0, C: 0, D: 0 };
    sawahPlots.forEach((p) => {
      if (p.timPemilik && teamTotals[p.timPemilik] !== undefined) {
        teamTotals[p.timPemilik] += p.nilai;
      }
    });

    const scoresEl = sawahModal.querySelector('.sawah-team-scores');
    scoresEl.innerHTML = Object.entries(teamTotals).map(([tim, total]) => `
      <div class="sawah-team-pill ${tim === myTeam ? 'is-mine' : ''}" style="--team-color:${TEAM_COLORS[tim]}">
        <span>Tim ${tim}</span>
        <strong>${total}</strong>
      </div>
    `).join('');

    const instructionEl = sawahModal.querySelector('.sawah-modal-instruction');
    instructionEl.textContent = claimMode
      ? `Jawabanmu benar! Pilih 1 petak sawah untuk direbut oleh Tim ${myTeam}.`
      : `Papan Rebut Sawah · Kamu berada di Tim ${myTeam}.`;

    const closeBtn = sawahModal.querySelector('[data-action="close-sawah"]');
    if (closeBtn) closeBtn.hidden = claimMode;

    const gridEl = sawahModal.querySelector('.sawah-grid');
    gridEl.innerHTML = sawahPlots.map((p) => {
      const owned = Boolean(p.timPemilik);
      const isMine = p.timPemilik === myTeam;
      const canClaim = claimMode && !isMine;
      const bg = owned ? TEAM_COLORS[p.timPemilik] : '';
      return `
        <button
          type="button"
          class="sawah-cell ${owned ? 'is-owned' : ''} ${canClaim ? 'is-claimable' : ''}"
          data-plot-id="${p.id}"
          ${!canClaim ? 'disabled' : ''}
          style="${owned ? `background:${bg};border-color:${bg};color:#fff;` : ''}"
          aria-label="Petak baris ${p.baris} kolom ${p.kolom}, nilai ${p.nilai}${owned ? `, milik Tim ${p.timPemilik}` : ''}"
        >
          <strong>${p.nilai}</strong>
          ${owned ? `<small>${p.timPemilik}</small>` : ''}
        </button>
      `;
    }).join('');
  };

  const openSawahBoard = ({ claimMode = false, resultPayload = null } = {}) => {
    if (!sawahModal) return;
    pendingSawahResult = claimMode ? resultPayload : null;
    renderSawahBoard(claimMode);
    sawahModal.hidden = false;
  };

  const showStatistics = () => {
    page.querySelector('.quiz-modal-summary').textContent =
      `${answerTimes.length} dari ${questions.length} soal telah dijawab.`;
    page.querySelector('.quiz-modal-metrics').innerHTML = `
      <div><span>Total poin</span><strong>${score}</strong></div>
      <div><span>Jawaban benar</span><strong>${correctCount}</strong></div>
      <div><span>Kecepatan rata-rata</span><strong>${averageAnswerTime().toFixed(1)} s/soal</strong></div>
    `;
    statisticsModal.hidden = false;
  };

  page.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'back') {
      stopTimer();
      onBack?.();
      return;
    }
    if (action === 'statistics') {
      showStatistics();
      return;
    }
    if (action === 'close-statistics') {
      statisticsModal.hidden = true;
      return;
    }
    if (action === 'open-sawah') {
      openSawahBoard({ claimMode: false });
      return;
    }
    if (action === 'close-sawah') {
      if (!pendingSawahResult && sawahModal) sawahModal.hidden = true;
      return;
    }
    const sawahCell = event.target.closest('[data-plot-id]');
    if (sawahCell && pendingSawahResult) {
      const plotId = Number(sawahCell.dataset.plotId);
      const plot = sawahPlots.find((p) => p.id === plotId);
      if (plot && plot.timPemilik !== myTeam) {
        plot.timPemilik = myTeam;
        score += plot.nilai;
        updateScoreStats();
        const resultToFinish = pendingSawahResult;
        resultToFinish.totalPoints = score;
        resultToFinish.earnedPoints += plot.nilai;
        pendingSawahResult = null;
        sawahModal.hidden = true;
        onShowResult?.(resultToFinish);
      }
      return;
    }
    if (action === 'submit') {
      if (!isAnswered) {
        finishAnswer();
      }
      return;
    }

    const answerButton = event.target.closest('[data-answer]');
    if (!answerButton || isAnswered) return;
    selectedAnswer = Number(answerButton.dataset.answer);
    answers.querySelectorAll('.quiz-answer').forEach((button) => {
      const isSelected = button === answerButton;
      button.classList.toggle('is-selected', isSelected);
      button.setAttribute('aria-pressed', String(isSelected));
    });
    feedback.textContent = '';
  });

  renderQuestion();
  updateScoreStats();

  return {
    element: page,
    destroy: stopTimer,
    resumeSync(latestProgress) {
      if (latestProgress) {
        this.syncProgress(latestProgress);
      } else {
        startTimer();
      }
    },
    syncProgress(nextProgress) {
      liveProgress = nextProgress;
      if (Number.isFinite(Number(nextProgress?.serverOffsetMs))) {
        serverOffsetMs = Number(nextProgress.serverOffsetMs);
      }
      if (nextProgress?.status === 'selesai') {
        stopTimer();
        remainingSeconds = 0;
        updateTimer();
        isAnswered = true;
        feedback.textContent = 'Sesi telah diselesaikan guru.';
        answers.querySelectorAll('button, input').forEach((input) => {
          input.disabled = true;
        });
        submitButton.disabled = true;
        submitLabel.textContent = 'Sesi selesai';
        return false;
      }
      if (!nextProgress?.soalId) {
        if (questionIndex !== -1) {
          questionIndex = -1;
          renderQuestion();
        }
        return false;
      }

      const nextIndex = questions.findIndex((question) => question.id === nextProgress.soalId);
      if (nextIndex < 0) throw new Error('Soal aktif dari API tidak termasuk dalam sesi ini.');
      const nextStartedMs = Number(nextProgress.mulaiMs) || 0;
      const questionChanged = nextIndex !== questionIndex
        || (questionStartedAt > 0 && nextStartedMs > 0 && nextStartedMs !== questionStartedAt);
      if (questionChanged) {
        questionIndex = nextIndex;
        renderQuestion();
        updateScoreStats();
        return true;
      }

      if (questionStartedAt <= 0 && nextStartedMs > 0) {
        questionStartedAt = nextStartedMs;
      }

      if (nextProgress.jawabanDitampilkan) {
        stopTimer();
        remainingSeconds = 0;
        updateTimer();
        if (!isAnswered) {
          isAnswered = true;
          revealAnswers();
        }
        feedback.textContent = 'Waktu soal ini berakhir. Menunggu soal berikutnya dari guru.';
        answers.querySelectorAll('button, input').forEach((input) => {
          input.disabled = true;
        });
        submitButton.disabled = true;
        submitLabel.textContent = 'Menunggu soal berikutnya';
      } else {
        remainingSeconds = getRemainingSecondsFromProgress();
        updateTimer();
        if (!timerId && remainingSeconds > 0) {
          startTimer();
        }
      }
      return false;
    },
    advanceQuestion() {
      if (questionIndex >= questions.length - 1) return false;
      questionIndex += 1;
      renderQuestion();
      return true;
    },
  };
}

function clockIcon() {
  return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="18" r="11"/><path d="M16 11v7l5 3M12 3h8M16 3v4"/></svg>`;
}

function chartIcon() {
  return `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="12" width="6" height="9" rx="1.5"/><rect x="11" y="7" width="6" height="14" rx="1.5"/><rect x="19" y="3" width="3" height="18" rx="1.2"/></svg>`;
}

function landscapeSvg() {
  return `<svg viewBox="0 0 430 140" preserveAspectRatio="none"><path d="M0 56C75 12 135 20 215 62C295 102 350 82 430 34V140H0Z" fill="#dce9fa"/><path d="M0 83C83 51 142 58 222 94C300 130 364 98 430 66V140H0Z" fill="#8bb9e8"/><path d="M0 111C75 80 153 94 222 116C295 140 359 116 430 92V140H0Z" fill="#4f86cb"/><path d="M72 96h70v37H72zM64 96l43-26 43 26z" fill="#fff" opacity=".55"/><path d="M97 108h14v25H97zM78 103h12v10H78zM122 103h12v10h-12z" fill="#8bb9e8"/></svg>`;
}
