import { EXERCISE_ORDER, EXERCISES, SHOP_ITEMS, STAGE_SHOWS } from './data';
import { IronSparkEngine } from './engine';
import { HUDState } from './types';
import {
  checkForGitHubUpdate,
  downloadFileFromUrl,
  isRunningInDesktopExe,
  startBackgroundUpdateWatcher,
  UpdateCheckResult,
} from './updater';
import { APP_VERSION, GITHUB_RELEASES_URL } from './version';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = ''
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function mountStandalone(): void {
  document.body.innerHTML = '';

  const root = el('div', 'is-root');
  const topbar = el('header', 'is-topbar');
  const main = el('main', 'is-main');
  const canvas = el('canvas', 'is-canvas');
  const dock = el('footer', 'is-dock');
  const overlayHost = el('div', 'is-overlay-host');

  main.appendChild(canvas);
  main.appendChild(overlayHost);
  root.appendChild(topbar);
  root.appendChild(main);
  root.appendChild(dock);
  document.body.appendChild(root);

  let modal: 'none' | 'shop' | 'stats' | 'show' | 'update' = 'none';
  let shopTab: 'supplements' | 'gear' | 'gym' = 'supplements';
  let lastHud: HUDState | null = null;
  let lastRenderedKey = '';
  let updateResult: UpdateCheckResult | null = null;
  let checkingUpdate = false;
  let installingExe = false;
  let updateProgress = 0;

  if (window.ironSparkDesktop?.onUpdateProgress) {
    window.ironSparkDesktop.onUpdateProgress((pct) => {
      updateProgress = pct;
      if (lastHud && modal === 'update') renderUI(lastHud, true);
    });
  }

  const engine = new IronSparkEngine(canvas, (hud) => {
    lastHud = hud;
    renderUI(hud);
  });

  // Check GitHub silently in the background (launch, every 10 min, and on focus)
  startBackgroundUpdateWatcher((res) => {
    updateResult = res;
    if (lastHud && res.status === 'update-available') renderUI(lastHud, true);
  });

  function setModal(next: 'none' | 'shop' | 'stats' | 'show' | 'update'): void {
    modal = next;
    engine.setPaused(next !== 'none');
    if (lastHud) renderUI(lastHud, true);
  }

  function renderUI(hud: HUDState, force = false): void {
    // Only rebuild DOM when meaningful values change (smooth 60fps canvas!)
    const key = [
      hud.screen,
      modal,
      shopTab,
      hud.day,
      hud.cash,
      hud.energy,
      hud.maxEnergy,
      hud.pump,
      hud.megaPump,
      hud.exercise,
      hud.weightLevel,
      hud.tier.tier,
      Math.round(hud.overall),
      hud.muted,
      hud.musicMuted,
      hud.totalReps,
      hud.unlockedItems.length,
      hud.equipped.hair,
      hud.equipped.top,
      hud.equipped.accessories.join(','),
      hud.gymUpgrades.length,
      hud.trophies.length,
      hud.stageShow?.phase ?? '',
      hud.tierUpBanner?.tier.tier ?? 0,
      hud.dailyQuests.map((q) => `${q.progress}:${q.claimed}`).join('|'),
    ].join(';');

    if (!force && key === lastRenderedKey) return;
    lastRenderedKey = key;

    // TOP BAR
    topbar.innerHTML = '';
    const brand = el('button', 'is-brand', 'IRON SPARK');
    brand.onclick = () => engine.returnToTitle();
    topbar.appendChild(brand);

    if (hud.screen !== 'TITLE_MENU') {
      const stats = el('div', 'is-stats');
      stats.appendChild(el('span', '', `Day ${hud.day}`));
      const cash = el('span', 'is-cash', `$${hud.cash}`);
      stats.appendChild(cash);
      stats.appendChild(el('span', '', `EN ${hud.energy}/${hud.maxEnergy}`));
      stats.appendChild(el('span', 'is-pump', hud.megaPump ? 'PUMP MAX!' : `PUMP ${hud.pump}%`));
      stats.appendChild(el('span', '', `${hud.tier.name} (T${hud.tier.tier})`));
      topbar.appendChild(stats);
    }

    const actions = el('div', 'is-actions');
    if (hud.screen !== 'TITLE_MENU') {
      const shopBtn = el('button', 'is-btn is-gold', 'Shop');
      shopBtn.onclick = () => setModal('shop');
      const statsBtn = el('button', 'is-btn', 'Stats');
      statsBtn.onclick = () => setModal('stats');
      const showBtn = el('button', 'is-btn is-red', 'Show');
      showBtn.onclick = () => setModal('show');
      actions.append(shopBtn, statsBtn, showBtn);
    }
    const updateBtn = el(
      'button',
      `is-btn ${updateResult?.status === 'update-available' ? 'is-gold' : ''}`,
      updateResult?.status === 'update-available'
        ? `Update v${updateResult.latestVersion}`
        : `v${APP_VERSION}`
    );
    updateBtn.onclick = () => setModal('update');
    actions.appendChild(updateBtn);
    const musicBtn = el('button', `is-btn ${hud.musicMuted ? '' : 'is-teal'}`, hud.musicMuted ? 'Music Off' : 'Music On');
    musicBtn.onclick = () => engine.toggleMusic();
    actions.appendChild(musicBtn);
    const muteBtn = el('button', 'is-btn', hud.muted ? 'Sound Off' : 'Sound On');
    muteBtn.onclick = () => engine.toggleMute();
    actions.appendChild(muteBtn);
    topbar.appendChild(actions);

    // OVERLAYS
    overlayHost.innerHTML = '';
    if (hud.screen === 'TITLE_MENU') {
      const wrap = el('div', 'is-title-wrap');
      const h1 = el('h1', 'is-title', 'IRON SPARK');
      const sub = el('p', 'is-sub', 'From Twiggy Rookie to Golden Titan');
      const row = el('div', 'is-title-row');
      if (hud.hasSave) {
        const cont = el('button', 'is-btn is-red is-lg', `Continue (Day ${hud.day})`);
        cont.onclick = () => engine.continueGame();
        const nw = el('button', 'is-btn is-lg', 'New Game');
        nw.onclick = () => engine.startNewGame();
        row.append(cont, nw);
      } else {
        const play = el('button', 'is-btn is-red is-lg', 'Play Game');
        play.onclick = () => engine.startNewGame();
        row.append(play);
      }
      const hint = el('p', 'is-hint', 'Space / Click to Lift · A/D Sprint · 1-5 Switch · F Flex · W Water · R Rest');
      wrap.append(h1, sub, row, hint);
      overlayHost.appendChild(wrap);
    } else if (hud.stageShow && hud.stageShow.phase === 'RESULT') {
      const card = el('div', 'is-banner');
      card.appendChild(el('div', 'is-kicker', `${hud.stageShow.name} · ${hud.stageShow.rank}`));
      card.appendChild(el('h2', '', hud.stageShow.won ? 'CHAMPION VICTORY!' : 'Keep Training!'));
      card.appendChild(
        el(
          'p',
          '',
          `Score ${hud.stageShow.finalScore}/40 (Needed ${hud.stageShow.targetScore})${
            hud.stageShow.won ? ` · +$${hud.stageShow.prizeCash}` : ''
          }`
        )
      );
      const back = el('button', 'is-btn is-gold', 'Back to Gym');
      back.onclick = () => engine.exitStageShow();
      card.appendChild(back);
      overlayHost.appendChild(card);
    } else if (hud.tierUpBanner && hud.tierUpBanner.timer > 0) {
      const banner = el('div', 'is-tier-banner', `TIER ${hud.tierUpBanner.tier.tier}: ${hud.tierUpBanner.tier.name.toUpperCase()}!`);
      overlayHost.appendChild(banner);
    }

    // MODALS
    if (modal !== 'none') {
      const backdrop = el('div', 'is-modal-bg');
      backdrop.onclick = () => setModal('none');
      const box = el('div', 'is-modal');
      box.onclick = (e) => e.stopPropagation();

      const head = el('div', 'is-modal-head');
      const titleMap: Record<typeof modal, string> = {
        shop: `Gym Shop · $${hud.cash}`,
        stats: 'Progress & Quests',
        show: 'Stage Shows',
        update: `GitHub Updates (v${APP_VERSION})`,
      };
      head.appendChild(el('h2', '', titleMap[modal]));
      const close = el('button', 'is-btn', 'Close');
      close.onclick = () => setModal('none');
      head.appendChild(close);
      box.appendChild(head);

      if (modal === 'shop') {
        const tabs = el('div', 'is-tabs');
        (['supplements', 'gear', 'gym'] as const).forEach((t) => {
          const b = el('button', `is-btn ${shopTab === t ? 'is-gold' : ''}`, t.toUpperCase());
          b.onclick = () => {
            shopTab = t;
            renderUI(hud, true);
          };
          tabs.appendChild(b);
        });
        box.appendChild(tabs);

        const grid = el('div', 'is-grid');
        SHOP_ITEMS.filter((i) => i.category === shopTab).forEach((item) => {
          const card = el('div', 'is-card');
          card.appendChild(el('h3', '', item.name));
          card.appendChild(el('p', '', item.description));
          const owned =
            item.category === 'gym'
              ? hud.gymUpgrades.includes(item.id)
              : item.category === 'gear'
              ? hud.unlockedItems.includes(item.id)
              : false;
          const btn = el(
            'button',
            `is-btn ${owned ? 'is-teal' : 'is-gold'}`,
            item.category === 'gym' && owned
              ? 'Installed'
              : item.category === 'gear' && owned
              ? 'Equip / Toggle'
              : item.price === 0
              ? 'Free'
              : `Buy $${item.price}`
          );
          btn.disabled = (item.category === 'gym' && owned) || (!owned && hud.cash < item.price);
          btn.onclick = () => engine.buyOrEquipItem(item.id);
          card.appendChild(btn);
          grid.appendChild(card);
        });
        box.appendChild(grid);
      } else if (modal === 'stats') {
        const body = el('div', 'is-stats-modal');
        const info = el(
          'p',
          'is-summary',
          `Tier ${hud.tier.tier}: ${hud.tier.name} · Overall ${Math.round(hud.overall)}% · Arms ${Math.round(hud.muscles.arms)} · Chest ${Math.round(hud.muscles.chest)} · Core ${Math.round(hud.muscles.core)} · Legs ${Math.round(hud.muscles.legs)}`
        );
        body.appendChild(info);

        const qTitle = el('h3', '', `Day ${hud.day} Quests`);
        body.appendChild(qTitle);
        hud.dailyQuests.forEach((q) => {
          const row = el('div', 'is-qrow');
          row.appendChild(el('span', '', `${q.label} (${Math.min(q.target, q.progress)}/${q.target})`));
          if (q.claimed) row.appendChild(el('strong', '', 'Claimed'));
          else if (q.progress >= q.target) {
            const c = el('button', 'is-btn is-gold', `Claim $${q.rewardCash}`);
            c.onclick = () => engine.claimQuest(q.id);
            row.appendChild(c);
          } else {
            row.appendChild(el('span', '', `$${q.rewardCash}`));
          }
          body.appendChild(row);
        });

        const snapWrap = el('div', 'is-snaps');
        hud.snapshots.forEach((sn) => {
          const sc = el('div', 'is-snap');
          const img = el('img');
          img.src = sn.dataUrl;
          img.alt = sn.tierName;
          sc.appendChild(img);
          sc.appendChild(el('div', '', `S${sn.tier} · ${sn.tierName}`));
          snapWrap.appendChild(sc);
        });
        body.appendChild(snapWrap);
        box.appendChild(body);
      } else if (modal === 'show') {
        const grid = el('div', 'is-grid');
        STAGE_SHOWS.forEach((s) => {
          const card = el('div', 'is-card');
          card.appendChild(el('h3', '', `${s.name} (${s.rank})`));
          card.appendChild(el('p', '', `Target ${s.targetScore}/40 · Tier ${s.requiredTier}+ · Prize $${s.prizeCash}`));
          const btn = el('button', 'is-btn is-red', hud.tier.tier < s.requiredTier ? `Need Tier ${s.requiredTier}` : s.entryFee === 0 ? 'Enter Free' : `Enter ($${s.entryFee})`);
          btn.disabled = hud.tier.tier < s.requiredTier || hud.cash < s.entryFee;
          btn.onclick = () => {
            const res = engine.startStageShow(s.id);
            if (res.ok) setModal('none');
          };
          card.appendChild(btn);
          grid.appendChild(card);
        });
        box.appendChild(grid);
      } else if (modal === 'update') {
        const body = el('div', 'is-stats-modal');
        const msg =
          updateResult?.status === 'update-available'
            ? `New version v${updateResult.latestVersion} is available! ${updateResult.notes ?? ''}`
            : updateResult?.status === 'up-to-date'
            ? `You are playing the latest version (v${updateResult.latestVersion}).`
            : updateResult?.status === 'offline'
            ? updateResult.message
            : 'Check GitHub for the newest standalone PC build. Your saved progress stays safe in your browser.';
        body.appendChild(el('p', 'is-summary', msg));

        const row = el('div', 'is-row');
        const checkBtn = el('button', 'is-btn', checkingUpdate ? 'Checking...' : 'Check for Updates');
        checkBtn.disabled = checkingUpdate;
        checkBtn.onclick = () => {
          checkingUpdate = true;
          renderUI(hud, true);
          void checkForGitHubUpdate().then((res) => {
            updateResult = res;
            checkingUpdate = false;
            if (lastHud) renderUI(lastHud, true);
          });
        };
        row.appendChild(checkBtn);

        if (updateResult?.status === 'update-available') {
          const isExe = isRunningInDesktopExe();
          const dlLabel = installingExe
            ? `Updating ${updateProgress}%...`
            : isExe
            ? `Update EXE & Restart (v${updateResult.latestVersion})`
            : `Download v${updateResult.latestVersion}`;
          const dl = el('button', 'is-btn is-teal', dlLabel);
          dl.disabled = installingExe;
          dl.onclick = () => {
            if (updateResult?.status !== 'update-available') return;
            if (isExe && window.ironSparkDesktop) {
              installingExe = true;
              updateProgress = 0;
              renderUI(hud, true);
              void window.ironSparkDesktop
                .installExeUpdate(updateResult.exeDownloadUrl)
                .then((res) => {
                  if (!res.ok || res.mode !== 'restarting') {
                    installingExe = false;
                    if (lastHud) renderUI(lastHud, true);
                  }
                });
            } else {
              void downloadFileFromUrl(updateResult.rawUrl, `IronSpark-v${updateResult.latestVersion}.html`);
            }
          };
          row.appendChild(dl);
        }

        const relLink = el('a', 'is-btn is-gold', 'Open GitHub Releases');
        relLink.href = GITHUB_RELEASES_URL;
        relLink.target = '_blank';
        relLink.rel = 'noopener noreferrer';
        relLink.style.textDecoration = 'none';
        if (window.ironSparkDesktop) {
          relLink.onclick = (e) => {
            e.preventDefault();
            void window.ironSparkDesktop?.openExternal(GITHUB_RELEASES_URL);
          };
        }
        row.appendChild(relLink);

        body.appendChild(row);
        box.appendChild(body);
      }

      backdrop.appendChild(box);
      overlayHost.appendChild(backdrop);
    }

    // BOTTOM DOCK
    dock.innerHTML = '';
    if (hud.screen === 'PLAYING') {
      dock.style.display = 'flex';
      const exRow = el('div', 'is-row');
      EXERCISE_ORDER.forEach((id) => {
        const ex = EXERCISES[id];
        const b = el('button', `is-btn ${hud.exercise === id ? 'is-dark' : ''}`, `${ex.keyHint} ${ex.shortName}`);
        b.onclick = () => engine.selectExercise(id);
        exRow.appendChild(b);
      });

      const wRow = el('div', 'is-row');
      const cur = EXERCISES[hud.exercise];
      const minus = el('button', 'is-btn', '-');
      minus.disabled = hud.weightLevel <= 1;
      minus.onclick = () => engine.adjustWeight(-1);
      const wLabel = el('span', 'is-weight', `${cur.weights[hud.weightLevel - 1]} ${cur.weightUnits}`);
      const plus = el('button', 'is-btn', '+');
      plus.disabled = hud.weightLevel >= 6;
      plus.onclick = () => engine.adjustWeight(1);
      wRow.append(minus, wLabel, plus);

      const qRow = el('div', 'is-row');
      const shirtBtn = el(
        'button',
        `is-btn ${hud.equipped.top === 'shirtless' ? 'is-red' : 'is-gold'}`,
        hud.equipped.top === 'shirtless' ? 'Shirt On' : 'Shirt Off'
      );
      shirtBtn.onclick = () => engine.toggleShirt();
      const flex = el('button', 'is-btn is-gold', 'Flex');
      flex.onclick = () => engine.triggerFlex();
      const water = el('button', 'is-btn is-blue', 'Water');
      water.onclick = () => engine.sipWater();
      const rest = el('button', 'is-btn', 'Rest');
      rest.onclick = () => engine.restNextDay();
      qRow.append(shirtBtn, flex, water, rest);

      dock.append(exRow, wRow, qRow);
    } else {
      dock.style.display = 'none';
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountStandalone);
} else {
  mountStandalone();
}
