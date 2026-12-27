import {
  EXERCISES,
  MAX_PROFILES,
  MUSCLE_EXERCISE_GROUPS,
  PROFILE_ACCENTS,
  SHOP_ITEMS,
  STAGE_SHOWS,
} from './data';
import { IronSparkEngine } from './engine';
import { DifficultyMode, HUDState } from './types';
import {
  checkForGitHubUpdate,
  downloadFileFromUrl,
  isRunningInDesktopExe,
  startBackgroundUpdateWatcher,
  triggerUpdateDownload,
  UpdateCheckResult,
} from './updater';
import { APP_VERSION, GITHUB_RELEASES_URL, GITHUB_REPO_URL } from './version';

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

type ModalKind = 'none' | 'shop' | 'stats' | 'show' | 'update' | 'settings' | 'profiles';
type SettingsTab = 'controls' | 'profiles' | 'credits';
type MuscleFilter = (typeof MUSCLE_EXERCISE_GROUPS)[number]['id'];

function openExternalSafe(url: string, e?: Event): void {
  if (window.ironSparkDesktop?.openExternal) {
    if (e) e.preventDefault();
    void window.ironSparkDesktop.openExternal(url);
  }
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

  let modal: ModalKind = 'none';
  let shopTab: 'supplements' | 'gear' | 'gym' = 'supplements';
  let settingsTab: SettingsTab = 'controls';
  let profileMode: 'create' | 'list' = 'create';
  let muscleFilter: MuscleFilter = 'all';
  let draftName = '';
  let draftAccent = PROFILE_ACCENTS[0].color;
  let profileError = '';
  let confirmDeleteId: string | null = null;
  let confirmReset = false;

  let lastHud: HUDState | null = null;
  let lastRenderedKey = '';
  let updateResult: UpdateCheckResult | null = null;
  let checkingUpdate = false;
  let installingExe = false;
  let updateProgress = 0;
  let downloadNote = '';

  if (window.ironSparkDesktop?.onUpdateProgress) {
    window.ironSparkDesktop.onUpdateProgress((pct) => {
      updateProgress = Math.max(0, Math.min(100, Math.round(pct)));
      if (lastHud && (modal === 'update' || modal === 'settings')) renderUI(lastHud, true);
    });
  }

  const runUpdateCheck = () => {
    checkingUpdate = true;
    downloadNote = '';
    if (lastHud) renderUI(lastHud, true);
    void checkForGitHubUpdate().then((res) => {
      updateResult = res;
      checkingUpdate = false;
      if (lastHud) renderUI(lastHud, true);
    });
  };

  const engine = new IronSparkEngine(canvas, (hud) => {
    lastHud = hud;
    renderUI(hud);
  });

  // Check GitHub silently in the background (launch, every 10 min, and on focus)
  startBackgroundUpdateWatcher((res) => {
    updateResult = res;
    if (lastHud && res.status === 'update-available') renderUI(lastHud, true);
  });

  function setModal(next: ModalKind): void {
    modal = next;
    confirmDeleteId = null;
    confirmReset = false;
    profileError = '';
    engine.setPaused(next !== 'none');
    if (lastHud) renderUI(lastHud, true);
  }

  function openProfiles(mode: 'create' | 'list'): void {
    profileMode = mode;
    draftName = '';
    const count = lastHud?.profiles.length ?? 0;
    draftAccent = PROFILE_ACCENTS[count % PROFILE_ACCENTS.length].color;
    setModal('profiles');
  }

  function renderUI(hud: HUDState, force = false): void {
    const key = [
      hud.screen,
      hud.viewMode,
      modal,
      shopTab,
      settingsTab,
      profileMode,
      muscleFilter,
      hud.profileId ?? '',
      hud.profileName,
      hud.avatarAccent,
      hud.profiles.map((p) => `${p.id}:${p.name}:${p.day}:${p.stageIndex}:${p.cash}`).join(','),
      Math.round(hud.settings.sfxVolume * 100),
      Math.round(hud.settings.musicVolume * 100),
      hud.settings.screenShake,
      hud.settings.showPopups,
      hud.settings.difficulty,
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

    const isStationRoom = hud.screen === 'PLAYING' && hud.viewMode === 'station';

    // TOP BAR (hidden inside full-screen dedicated exercise room!)
    topbar.innerHTML = '';
    topbar.style.display = isStationRoom ? 'none' : 'flex';
    const brand = el('button', 'is-brand', 'IRON SPARK');
    brand.onclick = () => engine.returnToTitle();
    topbar.appendChild(brand);

    if (hud.screen !== 'TITLE_MENU') {
      const stats = el('div', 'is-stats');
      stats.appendChild(el('span', '', `Day ${hud.day}`));
      stats.appendChild(el('span', 'is-cash', `$${hud.cash}`));
      stats.appendChild(el('span', '', `EN ${hud.energy}/${hud.maxEnergy}`));
      stats.appendChild(el('span', 'is-pump', hud.megaPump ? 'PUMP MAX!' : `PUMP ${hud.pump}%`));
      stats.appendChild(el('span', '', `${hud.tier.name} (T${hud.tier.tier})`));
      topbar.appendChild(stats);
    }

    const actions = el('div', 'is-actions');
    if (hud.screen !== 'TITLE_MENU') {
      const athleteBtn = el('button', 'is-btn is-athlete-btn');
      const dot = el('span', 'is-avatar-dot', hud.profileName.slice(0, 1).toUpperCase());
      dot.style.background = hud.avatarAccent;
      athleteBtn.append(dot, el('span', '', hud.profileName));
      athleteBtn.title = 'Switch or Manage Athlete Profiles';
      athleteBtn.onclick = () => openProfiles('list');

      const shopBtn = el('button', 'is-btn is-gold', 'Shop');
      shopBtn.onclick = () => setModal('shop');
      const statsBtn = el('button', 'is-btn', 'Stats');
      statsBtn.onclick = () => setModal('stats');
      const showBtn = el('button', 'is-btn is-red', 'Show');
      showBtn.onclick = () => setModal('show');
      actions.append(athleteBtn, shopBtn, statsBtn, showBtn);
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

    const musicBtn = el(
      'button',
      `is-btn ${hud.musicMuted ? '' : 'is-teal'}`,
      hud.musicMuted ? 'Music Off' : 'Music On'
    );
    musicBtn.onclick = () => engine.toggleMusic();
    actions.appendChild(musicBtn);

    const muteBtn = el('button', 'is-btn', hud.muted ? 'Sound Off' : 'Sound On');
    muteBtn.onclick = () => engine.toggleMute();
    actions.appendChild(muteBtn);

    const settingsBtn = el('button', 'is-btn', '⚙ Settings');
    settingsBtn.onclick = () => {
      settingsTab = 'controls';
      setModal('settings');
    };
    actions.appendChild(settingsBtn);

    topbar.appendChild(actions);

    // OVERLAYS
    overlayHost.innerHTML = '';
    if (hud.screen === 'TITLE_MENU') {
      const wrap = el('div', 'is-title-wrap');
      const header = el('div');
      header.append(
        el('h1', 'is-title', 'IRON SPARK'),
        el('p', 'is-sub', 'From Twiggy Rookie to Golden Titan')
      );

      const bottom = el('div', 'is-title-bottom');
      if (hud.profiles.length > 0) {
        const pRow = el('div', 'is-profile-strip');
        hud.profiles.slice(0, 4).forEach((p) => {
          const card = el('button', `is-btn is-pcard ${p.id === hud.profileId ? 'is-gold-soft' : ''}`);
          const av = el('span', 'is-avatar-dot', p.name.slice(0, 1).toUpperCase());
          av.style.background = p.avatarAccent;
          const info = el('span', 'is-pcard-info');
          info.append(
            el('strong', '', p.name),
            el('small', '', `D${p.day} · S${p.stageIndex}/7 · $${p.cash}`)
          );
          card.append(av, info);
          card.onclick = () => engine.switchToProfile(p.id, true);
          pRow.appendChild(card);
        });
        bottom.appendChild(pRow);
      }

      const row = el('div', 'is-title-row');
      if (hud.profiles.length > 0) {
        const cont = el('button', 'is-btn is-red is-lg', `Continue ${hud.profileName} (Day ${hud.day})`);
        cont.onclick = () => engine.continueGame();
        const nw = el(
          'button',
          'is-btn is-lg',
          hud.profiles.length < MAX_PROFILES ? '+ New Athlete' : 'Profiles'
        );
        nw.onclick = () => openProfiles(hud.profiles.length < MAX_PROFILES ? 'create' : 'list');
        row.append(cont, nw);
      } else {
        const play = el('button', 'is-btn is-red is-lg', 'Play Game');
        play.onclick = () => openProfiles('create');
        row.appendChild(play);
      }
      bottom.appendChild(row);
      bottom.appendChild(
        el('p', 'is-hint', 'Space / Click to Lift · A/D Sprint · 1-9, E, C, Q, H, 0 Switch · F Flex · T Shirt · B Music · M Mute')
      );

      wrap.append(header, bottom);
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
      const banner = el(
        'div',
        'is-tier-banner',
        `TIER ${hud.tierUpBanner.tier.tier}: ${hud.tierUpBanner.tier.name.toUpperCase()}!`
      );
      overlayHost.appendChild(banner);
    }

    // MODALS
    if (modal !== 'none') {
      const backdrop = el('div', 'is-modal-bg');
      backdrop.onclick = () => setModal('none');
      const box = el('div', 'is-modal');
      box.onclick = (e) => e.stopPropagation();

      const head = el('div', 'is-modal-head');
      const titleMap: Record<Exclude<ModalKind, 'none'>, string> = {
        shop: `Gym Shop · $${hud.cash}`,
        stats: `${hud.profileName}'s Progress & Quests`,
        show: 'Stage Shows',
        update: `GitHub Updates (v${APP_VERSION})`,
        settings: `Settings · ${hud.profileName}`,
        profiles: profileMode === 'create' ? 'Create Your Athlete' : 'Athlete Profiles',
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

        body.appendChild(el('h3', '', `Day ${hud.day} Quests`));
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
          const btn = el(
            'button',
            'is-btn is-red',
            hud.tier.tier < s.requiredTier
              ? `Need Tier ${s.requiredTier}`
              : s.entryFee === 0
              ? 'Enter Free'
              : `Enter ($${s.entryFee})`
          );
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
            : 'Check GitHub for the newest standalone PC build. Your saved profiles stay safe on this device.';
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
        relLink.onclick = (e) => openExternalSafe(GITHUB_RELEASES_URL, e);
        row.appendChild(relLink);

        body.appendChild(row);
        box.appendChild(body);
      } else if (modal === 'profiles') {
        if (hud.profiles.length > 0) {
          const tabs = el('div', 'is-tabs');
          const listTab = el('button', `is-btn ${profileMode === 'list' ? 'is-dark' : ''}`, `Saved Athletes (${hud.profiles.length})`);
          listTab.onclick = () => {
            profileMode = 'list';
            renderUI(hud, true);
          };
          const newTab = el('button', `is-btn ${profileMode === 'create' ? 'is-gold' : ''}`, '+ New Athlete');
          newTab.disabled = hud.profiles.length >= MAX_PROFILES;
          newTab.onclick = () => {
            profileMode = 'create';
            renderUI(hud, true);
          };
          tabs.append(listTab, newTab);
          box.appendChild(tabs);
        }

        if (profileMode === 'create') {
          const form = el('form', 'is-stack');
          form.appendChild(
            el(
              'p',
              'is-summary',
              'Enter your athlete name to create a dedicated save slot with your own muscles, cash, gear, and trophies.'
            )
          );
          const input = el('input', 'is-input');
          input.type = 'text';
          input.maxLength = 16;
          input.placeholder = 'e.g. Amir, Max, Titan...';
          input.value = draftName;
          input.oninput = () => {
            draftName = input.value;
            profileError = '';
          };
          form.appendChild(input);

          if (profileError) {
            form.appendChild(el('p', 'is-err', profileError));
          }

          const swatches = el('div', 'is-row');
          PROFILE_ACCENTS.forEach((a) => {
            const sb = el('button', `is-swatch ${draftAccent === a.color ? 'is-selected' : ''}`);
            sb.type = 'button';
            sb.style.background = a.color;
            sb.title = a.label;
            sb.onclick = () => {
              draftAccent = a.color;
              renderUI(hud, true);
            };
            swatches.appendChild(sb);
          });
          form.appendChild(swatches);

          const submit = el('button', 'is-btn is-red is-lg', 'Start Training');
          submit.type = 'submit';
          form.appendChild(submit);
          form.onsubmit = (e) => {
            e.preventDefault();
            const clean = draftName.trim().slice(0, 16);
            if (!clean) {
              profileError = 'Please enter your athlete name.';
              renderUI(hud, true);
              return;
            }
            engine.createAndStartProfile(clean, draftAccent);
            setModal('none');
          };
          box.appendChild(form);
          setTimeout(() => input.focus(), 20);
        } else {
          const listWrap = el('div', 'is-stack');
          hud.profiles.forEach((p) => {
            const row = el('div', `is-qrow ${p.id === hud.profileId ? 'is-gold-soft' : ''}`);
            const left = el('div', 'is-row');
            const av = el('span', 'is-avatar-dot', p.name.slice(0, 1).toUpperCase());
            av.style.background = p.avatarAccent;
            left.append(av, el('span', '', `${p.name} — Day ${p.day} · S${p.stageIndex}/7 · $${p.cash}`));
            row.appendChild(left);

            const btns = el('div', 'is-row');
            if (confirmDeleteId === p.id) {
              const yes = el('button', 'is-btn is-red', 'Confirm Delete');
              yes.onclick = () => {
                engine.deleteProfileById(p.id);
                confirmDeleteId = null;
                if (lastHud) renderUI(lastHud, true);
              };
              const no = el('button', 'is-btn', 'No');
              no.onclick = () => {
                confirmDeleteId = null;
                renderUI(hud, true);
              };
              btns.append(yes, no);
            } else {
              const play = el('button', 'is-btn is-teal', 'Play');
              play.onclick = () => {
                engine.switchToProfile(p.id, true);
                setModal('none');
              };
              const del = el('button', 'is-btn is-danger-soft', 'Delete');
              del.onclick = () => {
                confirmDeleteId = p.id;
                renderUI(hud, true);
              };
              btns.append(play, del);
            }
            row.appendChild(btns);
            listWrap.appendChild(row);
          });
          box.appendChild(listWrap);
        }
      } else if (modal === 'settings') {
        const tabs = el('div', 'is-tabs');
        const tabDefs: Array<[SettingsTab, string]> = [
          ['controls', 'Controls & Audio'],
          ['profiles', `Profiles (${hud.profiles.length})`],
          ['credits', 'Credits & App'],
        ];
        tabDefs.forEach(([id, label]) => {
          const tb = el('button', `is-btn ${settingsTab === id ? 'is-dark' : ''}`, label);
          tb.onclick = () => {
            settingsTab = id;
            renderUI(hud, true);
          };
          tabs.appendChild(tb);
        });
        box.appendChild(tabs);

        const body = el('div', 'is-stack');
        if (settingsTab === 'controls') {
          const audioCard = el('div', 'is-card');
          audioCard.appendChild(el('h3', '', 'Audio Mixer'));
          const toggleRow = el('div', 'is-row');
          const mSound = el('button', `is-btn ${hud.muted ? 'is-danger-soft' : 'is-blue'}`, hud.muted ? 'Master Sound: Off' : 'Master Sound: On');
          mSound.onclick = () => engine.toggleMute();
          const mMusic = el('button', `is-btn ${hud.musicMuted ? '' : 'is-teal'}`, hud.musicMuted ? 'Music: Off' : 'Music: On');
          mMusic.onclick = () => engine.toggleMusic();
          toggleRow.append(mSound, mMusic);
          audioCard.appendChild(toggleRow);

          const sfxLbl = el('label', 'is-slider-lbl', `SFX & Voice Volume: ${Math.round(hud.settings.sfxVolume * 100)}%`);
          const sfxInput = el('input', 'is-range');
          sfxInput.type = 'range';
          sfxInput.min = '0';
          sfxInput.max = '100';
          sfxInput.value = String(Math.round(hud.settings.sfxVolume * 100));
          sfxInput.oninput = () => engine.updateSettings({ sfxVolume: Number(sfxInput.value) / 100 });
          audioCard.append(sfxLbl, sfxInput);

          const musLbl = el('label', 'is-slider-lbl', `Music Volume: ${Math.round(hud.settings.musicVolume * 100)}%`);
          const musInput = el('input', 'is-range');
          musInput.type = 'range';
          musInput.min = '0';
          musInput.max = '100';
          musInput.value = String(Math.round(hud.settings.musicVolume * 100));
          musInput.oninput = () => engine.updateSettings({ musicVolume: Number(musInput.value) / 100 });
          audioCard.append(musLbl, musInput);
          body.appendChild(audioCard);

          const diffCard = el('div', 'is-card');
          diffCard.appendChild(el('h3', '', 'Workout Difficulty'));
          const dRow = el('div', 'is-row');
          const modes: Array<[DifficultyMode, string]> = [
            ['easy', 'Easy (0.9x gain)'],
            ['normal', 'Normal (1.0x)'],
            ['hard', 'Hard (+20% gain / +35% $)'],
          ];
          modes.forEach(([mode, label]) => {
            const b = el('button', `is-btn ${hud.settings.difficulty === mode ? 'is-gold' : ''}`, label);
            b.onclick = () => engine.updateSettings({ difficulty: mode });
            dRow.appendChild(b);
          });
          diffCard.appendChild(dRow);
          body.appendChild(diffCard);

          const visRow = el('div', 'is-row');
          const sh = el('button', `is-btn ${hud.settings.screenShake ? 'is-gold' : ''}`, `Screen Shake: ${hud.settings.screenShake ? 'On' : 'Off'}`);
          sh.onclick = () => engine.updateSettings({ screenShake: !hud.settings.screenShake });
          const pop = el('button', `is-btn ${hud.settings.showPopups ? 'is-gold' : ''}`, `Hit Popups: ${hud.settings.showPopups ? 'On' : 'Off'}`);
          pop.onclick = () => engine.updateSettings({ showPopups: !hud.settings.showPopups });
          const fs = el('button', 'is-btn', document.fullscreenElement ? 'Exit Fullscreen' : 'Fullscreen');
          fs.onclick = () => {
            try {
              if (!document.fullscreenElement) void document.documentElement.requestFullscreen();
              else void document.exitFullscreen();
            } catch {
              // Ignore
            }
          };
          visRow.append(sh, pop, fs);
          body.appendChild(visRow);

          body.appendChild(
            el(
              'p',
              'is-summary',
              'Controls: Space / Click Lift · 1–9, E, C, Q, H, 0 Station · A / D Sprint · F Flex · T Shirt · W Water · R Rest · B Music · M Mute'
            )
          );
        } else if (settingsTab === 'profiles') {
          const renameCard = el('div', 'is-card');
          renameCard.appendChild(el('h3', '', `Active Athlete: ${hud.profileName}`));
          const rnRow = el('div', 'is-row');
          const rnInput = el('input', 'is-input');
          rnInput.type = 'text';
          rnInput.maxLength = 16;
          rnInput.value = hud.profileName;
          rnInput.style.flex = '1';
          const saveRn = el('button', 'is-btn is-gold', 'Save Name');
          saveRn.onclick = () => engine.renameActiveProfile(rnInput.value);
          rnRow.append(rnInput, saveRn);
          renameCard.appendChild(rnRow);

          const swRow = el('div', 'is-row');
          PROFILE_ACCENTS.forEach((a) => {
            const sb = el('button', `is-swatch ${hud.avatarAccent === a.color ? 'is-selected' : ''}`);
            sb.style.background = a.color;
            sb.onclick = () => engine.renameActiveProfile(hud.profileName, a.color);
            swRow.appendChild(sb);
          });
          renameCard.appendChild(swRow);
          body.appendChild(renameCard);

          const actionsRow = el('div', 'is-row');
          const newP = el('button', 'is-btn is-teal', '+ New Athlete');
          newP.disabled = hud.profiles.length >= MAX_PROFILES;
          newP.onclick = () => openProfiles('create');
          const switchP = el('button', 'is-btn', 'Switch Athlete');
          switchP.onclick = () => openProfiles('list');
          actionsRow.append(newP, switchP);
          body.appendChild(actionsRow);

          if (!confirmReset) {
            const rst = el('button', 'is-btn is-danger-soft', `Reset ${hud.profileName} to Day 1`);
            rst.onclick = () => {
              confirmReset = true;
              renderUI(hud, true);
            };
            body.appendChild(rst);
          } else {
            const cRow = el('div', 'is-qrow is-danger-soft');
            cRow.appendChild(el('span', '', `Start over from Day 1 for ${hud.profileName}?`));
            const yes = el('button', 'is-btn is-red', 'Confirm');
            yes.onclick = () => {
              engine.resetCurrentProfile();
              setModal('none');
            };
            const no = el('button', 'is-btn', 'Cancel');
            no.onclick = () => {
              confirmReset = false;
              renderUI(hud, true);
            };
            cRow.append(yes, no);
            body.appendChild(cRow);
          }
        } else {
          const credCard = el('div', 'is-credits-card');
          credCard.appendChild(el('div', 'is-credits-badge', 'AA'));
          credCard.appendChild(el('div', 'is-kicker', 'CREATOR & LEAD DEVELOPER'));
          credCard.appendChild(el('h3', 'is-credits-name', 'Amir Almasi'));
          credCard.appendChild(
            el('p', '', 'Game Design, 10-Station Gym Systems, Audio & Windows EXE Edition')
          );

          const links = el('div', 'is-row');
          links.style.justifyContent = 'center';
          const mail = el('a', 'is-btn', 'realamiralmasi@gmail.com');
          mail.href = 'mailto:realamiralmasi@gmail.com';
          mail.style.textDecoration = 'none';
          const gh = el('a', 'is-btn is-dark', 'github.com/amirfayas/Iron-spark-game');
          gh.href = GITHUB_REPO_URL;
          gh.target = '_blank';
          gh.rel = 'noopener noreferrer';
          gh.style.textDecoration = 'none';
          gh.onclick = (e) => openExternalSafe(GITHUB_REPO_URL, e);
          links.append(mail, gh);
          credCard.appendChild(links);
          body.appendChild(credCard);

          const quickRow = el('div', 'is-row');
          const upd = el('button', 'is-btn is-gold', checkingUpdate ? 'Checking...' : 'Check for Updates');
          upd.disabled = checkingUpdate;
          upd.onclick = () => runUpdateCheck();
          const titleBtn = el('button', 'is-btn', 'Title Screen');
          titleBtn.onclick = () => {
            engine.returnToTitle();
            setModal('none');
          };
          quickRow.append(upd, titleBtn);
          body.appendChild(quickRow);
        }
        box.appendChild(body);

        // Always-Visible Check for Updates Bar inside Settings
        const updStateCls =
          updateResult?.status === 'update-available'
            ? 'is-update-warn'
            : updateResult?.status === 'up-to-date'
            ? 'is-update-ok'
            : updateResult?.status === 'offline'
            ? 'is-update-err'
            : '';
        const updBar = el('div', `is-update-bar ${updStateCls}`);
        const updTop = el('div', 'is-update-top');
        const updMsgWrap = el('div', 'is-update-msg');
        const statusText = checkingUpdate
          ? 'Checking GitHub for updates...'
          : updateResult?.status === 'update-available'
          ? `Update available: v${updateResult.latestVersion} (installed v${updateResult.currentVersion})`
          : updateResult?.status === 'up-to-date'
          ? `Your game is up to date! (v${updateResult.currentVersion})`
          : updateResult?.status === 'offline'
          ? updateResult.message
          : `Updates · Installed version v${APP_VERSION}`;
        updMsgWrap.appendChild(el('strong', '', statusText));
        if (downloadNote) {
          updMsgWrap.appendChild(el('small', 'is-update-note', downloadNote));
        }
        updTop.appendChild(updMsgWrap);

        const updBtns = el('div', 'is-row');
        if (updateResult?.status === 'update-available') {
          const isExe = isRunningInDesktopExe();
          const dlLabel = installingExe
            ? isExe
              ? `Updating ${updateProgress}%`
              : 'Downloading...'
            : isExe
            ? `Update v${updateResult.latestVersion}`
            : `Download v${updateResult.latestVersion}`;
          const dlBtn = el('button', 'is-btn is-teal', dlLabel);
          dlBtn.disabled = installingExe;
          dlBtn.onclick = () => {
            if (updateResult?.status !== 'update-available') return;
            installingExe = true;
            updateProgress = 0;
            downloadNote = '';
            renderUI(hud, true);
            void triggerUpdateDownload(updateResult).then((res) => {
              downloadNote = res.message;
              if (res.mode !== 'restarting') {
                installingExe = false;
              }
              if (lastHud) renderUI(lastHud, true);
            });
          };
          updBtns.appendChild(dlBtn);
        }

        const chkBtn = el(
          'button',
          'is-btn',
          checkingUpdate ? 'Checking...' : updateResult ? 'Check Again' : 'Check for Updates'
        );
        chkBtn.disabled = checkingUpdate || installingExe;
        chkBtn.onclick = () => runUpdateCheck();
        updBtns.appendChild(chkBtn);

        if (updateResult?.status === 'update-available' || updateResult?.status === 'offline') {
          const relHref =
            updateResult.status === 'update-available'
              ? updateResult.releasesPage
              : GITHUB_RELEASES_URL;
          const relA = el('a', 'is-btn', 'Releases');
          relA.href = relHref;
          relA.target = '_blank';
          relA.rel = 'noopener noreferrer';
          relA.style.textDecoration = 'none';
          relA.onclick = (e) => openExternalSafe(relHref, e);
          updBtns.appendChild(relA);
        }

        updTop.appendChild(updBtns);
        updBar.appendChild(updTop);

        if (updateResult?.status === 'update-available' && updateResult.notes) {
          updBar.appendChild(el('p', 'is-update-notes', updateResult.notes));
        }

        if (installingExe && isRunningInDesktopExe()) {
          const prog = el('div', 'is-prog');
          const fill = el('div', 'is-prog-fill');
          fill.style.width = `${updateProgress}%`;
          prog.appendChild(fill);
          updBar.appendChild(prog);
        }

        box.appendChild(updBar);
      }

      backdrop.appendChild(box);
      overlayHost.appendChild(backdrop);
    }

    // FLOATING DEDICATED EXERCISE ROOM HUD (100% fullscreen canvas!)
    if (isStationRoom && modal === 'none') {
      const curEx = EXERCISES[hud.exercise];
      const tl = el('div', 'is-st-tl');
      const backBtn = el('button', 'is-btn', '← Gym');
      backBtn.title = 'Back to Gym Hub (Esc)';
      backBtn.onclick = () => engine.exitToGym();
      const tag = el('div', 'is-st-tag');
      const dot = el('span', 'is-st-dot');
      dot.style.background = curEx.accentColor;
      tag.append(dot, el('span', '', `${curEx.name.toUpperCase()} · ${curEx.targetLabel}`));
      tl.append(backBtn, tag);

      const tr = el('div', 'is-st-tr');
      const st = el('div', 'is-st-stats');
      st.append(
        el('span', 'is-cash', `$${hud.cash}`),
        el('span', '', `EN ${hud.energy}/${hud.maxEnergy}`),
        el('span', 'is-pump', hud.megaPump ? 'MAX PUMP!' : `PUMP ${hud.pump}%`)
      );
      const mBtn = el('button', 'is-btn', hud.muted ? '🔇' : '🔊');
      mBtn.onclick = () => engine.toggleMute();
      const sBtn = el('button', 'is-btn', '⚙');
      sBtn.onclick = () => {
        settingsTab = 'controls';
        setModal('settings');
      };
      tr.append(st, mBtn, sBtn);

      const barWrap = el('div', 'is-st-bar-wrap');
      const bar = el('div', 'is-st-bar');
      const prev = el('button', 'is-btn', '◀');
      prev.onclick = () => engine.cycleExercise(-1);
      const minus = el('button', 'is-btn', '-');
      minus.disabled = hud.weightLevel <= 1;
      minus.onclick = () => engine.adjustWeight(-1);
      const wLabel = el('span', 'is-weight', `${curEx.weights[hud.weightLevel - 1]} ${curEx.weightUnits}`);
      const plus = el('button', 'is-btn', '+');
      plus.disabled = hud.weightLevel >= 6;
      plus.onclick = () => engine.adjustWeight(1);
      const next = el('button', 'is-btn', '▶');
      next.onclick = () => engine.cycleExercise(1);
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
      bar.append(prev, minus, wLabel, plus, next, shirtBtn, flex, water, rest);
      barWrap.appendChild(bar);

      overlayHost.append(tl, tr, barWrap);
    }

    // BOTTOM DOCK (Muscle Group Filters + 14 Equipment Stations — Hub mode only!)
    dock.innerHTML = '';
    if (hud.screen === 'PLAYING' && !isStationRoom) {
      dock.style.display = 'flex';
      const filterRow = el('div', 'is-filter-row');
      MUSCLE_EXERCISE_GROUPS.forEach((grp) => {
        const fb = el('button', `is-filter-btn ${muscleFilter === grp.id ? 'is-filter-active' : ''}`, grp.label);
        if (muscleFilter === grp.id) fb.style.background = grp.color;
        fb.onclick = () => {
          muscleFilter = grp.id;
          renderUI(hud, true);
        };
        filterRow.appendChild(fb);
      });

      const bottomRow = el('div', 'is-dock-main');
      const exRow = el('div', 'is-station-scroll');
      const visible =
        MUSCLE_EXERCISE_GROUPS.find((g) => g.id === muscleFilter)?.exercises ??
        MUSCLE_EXERCISE_GROUPS[0].exercises;
      visible.forEach((id) => {
        const ex = EXERCISES[id];
        const b = el('button', `is-btn ${hud.exercise === id ? 'is-dark' : ''}`, `${ex.keyHint} ${ex.shortName}`);
        b.title = `${ex.name} (${ex.targetLabel})`;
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

      bottomRow.append(exRow, wRow, qRow);
      dock.append(filterRow, bottomRow);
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
