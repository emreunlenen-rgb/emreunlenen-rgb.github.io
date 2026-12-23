// TALAŞ Standalone Page Bootloader
import { getProductProgress, saveProductProgress } from './progress.js';
import { calculateScore } from './gamification.js';
import { DEFAULT_SAFETY_STATE } from './safety.js';
import { MachineSimulationEngine, resolveSimulationProfile } from './simulation.js';

export function bootStandaloneProductPage(config) {
  const totalParts = config.totalParts || (config.parts ? config.parts.length : 8);
  const progress = getProductProgress(config.slug);
  const score = calculateScore(progress, totalParts);

  const scoreEl = document.getElementById('talas-score-readout');
  if (scoreEl) {
    scoreEl.textContent = `Puan: ${score.total}/100 · Güç: Kapalı (Güvenli İnceleme)`;
  }

  const noticeEl = document.getElementById('talas-safety-notice');
  if (noticeEl) {
    noticeEl.textContent = DEFAULT_SAFETY_STATE.disclaimer;
  }

  const modeButtons = document.querySelectorAll('[data-mode-btn]');
  const modePanels = document.querySelectorAll('[data-mode-panel]');

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetMode = btn.getAttribute('data-mode-btn');
      modeButtons.forEach((b) => b.classList.toggle('active', b === btn));
      modePanels.forEach((p) => {
        p.hidden = p.getAttribute('data-mode-panel') !== targetMode;
      });
      saveProductProgress(config.slug, { lastMode: targetMode });
    });
  });

  // Universal simulation timeline button on standalone pages
  const simBtn = document.getElementById('talas-sim-run');
  const simFill = document.getElementById('talas-sim-fill');
  const simLabel = document.getElementById('talas-sim-status');
  if (simBtn && config.typeSlug) {
    const profile = resolveSimulationProfile(config.typeSlug);
    const simEngine = new MachineSimulationEngine(profile);
    let rafId = 0;
    let lastTs = 0;
    const phaseText = {
      idle: 'Hazır · Güvenli bekleme',
      spinup: 'Motor devirleniyor...',
      operating: 'Çalışma döngüsü aktif...',
      spindown: 'Güvenli duruş...',
      complete: 'Döngü başarıyla tamamlandı',
    };

    const tick = (ts) => {
      const dt = lastTs ? (ts - lastTs) / 1000 : 0.016;
      lastTs = ts;
      const frame = simEngine.step(dt);
      if (simFill) simFill.style.width = `${Math.round(frame.normalizedProgress * 100)}%`;
      if (simLabel) simLabel.textContent = phaseText[frame.phase] || phaseText.idle;
      if (frame.running) {
        rafId = requestAnimationFrame(tick);
      } else {
        simBtn.textContent = `Tekrar Çalıştır (${profile.actionVerbTr})`;
      }
    };

    simBtn.addEventListener('click', () => {
      cancelAnimationFrame(rafId);
      if (simEngine.running) {
        simEngine.stop();
        if (simFill) simFill.style.width = '0%';
        if (simLabel) simLabel.textContent = phaseText.idle;
        simBtn.textContent = profile.actionVerbTr;
        return;
      }
      lastTs = 0;
      simEngine.start();
      simBtn.textContent = 'Durdur';
      rafId = requestAnimationFrame(tick);
    });
  }

  document.querySelectorAll('[data-inspect-part]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const partId = btn.getAttribute('data-inspect-part');
      const current = getProductProgress(config.slug);
      const next = Array.from(new Set([...(current.inspectedPartIds || []), partId]));
      const saved = saveProductProgress(config.slug, { inspectedPartIds: next });
      const updatedScore = calculateScore(saved, totalParts);
      if (scoreEl) {
        scoreEl.textContent = `Puan: ${updatedScore.total}/100 · Güç: Kapalı (Güvenli İnceleme)`;
      }
      const detailBox = document.getElementById('talas-part-detail');
      if (detailBox && config.parts) {
        const found = config.parts.find((p) => p.id === partId);
        if (found) {
          detailBox.innerHTML = `
            <h3 style="margin:0 0 6px;color:#F4F0E8;">${found.name}</h3>
            <p style="margin:0 0 8px;color:#D8BE98;font-size:0.9rem;">${found.function}</p>
            <p style="margin:0;color:rgba(244,240,232,0.82);font-size:0.85rem;">${found.description}</p>
            <p style="margin:8px 0 0;color:#87917F;font-size:0.78rem;">Kaynak: ${found.manualPage} · Durum: ${found.verificationStatus}</p>
          `;
        }
      }
    });
  });
}
