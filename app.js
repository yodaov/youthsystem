(() => {
  'use strict';

  const APP_SCHEMA = 'academy-league-simulator-save';
  const APP_VERSION = '1.1.0';
  const STORAGE_DB = 'academy-league-simulator-db';
  const STORAGE_STORE = 'saves';
  const STORAGE_KEY = 'main';

  const POSITION_SCHEMA = ['GK', 'RB', 'RCB', 'LCB', 'LB', 'DM', 'CM', 'AM', 'RW', 'LW', 'ST'];
  const POSITION_LABELS = {
    GK: 'Goalkeeper', RB: 'Right Back', RCB: 'Right Centre-Back', LCB: 'Left Centre-Back',
    LB: 'Left Back', DM: 'Defensive Midfielder', CM: 'Central Midfielder', AM: 'Attacking Midfielder',
    RW: 'Right Winger', LW: 'Left Winger', ST: 'Striker'
  };

  const DEVELOPMENT_CURVE = {
    12: 0.45, 13: 0.51, 14: 0.58, 15: 0.65, 16: 0.72,
    17: 0.79, 18: 0.86, 19: 0.92, 20: 0.97, 21: 1.00
  };

  const SIMULATION_MODEL = {
    abilityReference: 63,
    regularFormDeviation: 5.8,
    exceptionalFormChance: 0.10,
    exceptionalFormDeviation: 7.2,
    seasonFormDeviation: 4.8,
    exceptionalSeasonFormChance: 0.09,
    exceptionalSeasonFormDeviation: 6.0,
    ratingAbilityImpact: 0.013
  };

  const ROLE_PASS_WEIGHTS = { GK: 0.75, RB: 1.08, RCB: 1.22, LCB: 1.22, LB: 1.08, DM: 1.42, CM: 1.55, AM: 1.24, RW: 0.92, LW: 0.92, ST: 0.62 };
  const ROLE_SHOT_WEIGHTS = { GK: 0.02, RB: 0.34, RCB: 0.20, LCB: 0.20, LB: 0.34, DM: 0.55, CM: 0.90, AM: 1.65, RW: 2.35, LW: 2.35, ST: 3.40 };
  const ROLE_GOAL_WEIGHTS = { GK: 0.01, RB: 0.30, RCB: 0.22, LCB: 0.22, LB: 0.30, DM: 0.65, CM: 1.25, AM: 2.65, RW: 4.40, LW: 4.40, ST: 6.60 };
  const ROLE_ASSIST_WEIGHTS = { GK: 0.12, RB: 2.40, RCB: 0.65, LCB: 0.65, LB: 2.40, DM: 2.10, CM: 3.80, AM: 5.80, RW: 5.10, LW: 5.10, ST: 2.25 };
  const ROLE_TACKLE_WEIGHTS = { GK: 0.05, RB: 2.30, RCB: 2.25, LCB: 2.25, LB: 2.30, DM: 2.70, CM: 1.55, AM: 0.85, RW: 0.65, LW: 0.65, ST: 0.45 };
  const ROLE_INTERCEPTION_WEIGHTS = { GK: 0.04, RB: 1.65, RCB: 2.65, LCB: 2.65, LB: 1.65, DM: 2.80, CM: 1.45, AM: 0.70, RW: 0.48, LW: 0.48, ST: 0.32 };
  const ROLE_CLEARANCE_WEIGHTS = { GK: 0.20, RB: 1.10, RCB: 3.60, LCB: 3.60, LB: 1.10, DM: 1.15, CM: 0.35, AM: 0.12, RW: 0.08, LW: 0.08, ST: 0.18 };

  const POSITION_COMPATIBILITY = {
    GK: { GK: 0 },
    RB: { RB: 0, LB: 5, RCB: 7, RW: 8, DM: 9 },
    RCB: { RCB: 0, LCB: 1, RB: 6, DM: 6, LB: 8 },
    LCB: { LCB: 0, RCB: 1, LB: 6, DM: 6, RB: 8 },
    LB: { LB: 0, RB: 5, LCB: 7, LW: 8, DM: 9 },
    DM: { DM: 0, CM: 3, RCB: 5, LCB: 5, AM: 7 },
    CM: { CM: 0, DM: 3, AM: 3, RB: 8, LB: 8 },
    AM: { AM: 0, CM: 3, RW: 5, LW: 5, ST: 6 },
    RW: { RW: 0, LW: 3, AM: 4, ST: 5, RB: 7 },
    LW: { LW: 0, RW: 3, AM: 4, ST: 5, LB: 7 },
    ST: { ST: 0, RW: 4, LW: 4, AM: 5 }
  };

  const LEADER_STATS = [
    { key: 'goals', label: 'Goals', type: 'sum' },
    { key: 'assists', label: 'Assists', type: 'sum' },
    { key: 'averageRating', label: 'Average rating', type: 'decimal' },
    { key: 'correctPasses', label: 'Accurate passes', type: 'sum' },
    { key: 'passAccuracy', label: 'Pass accuracy', type: 'percent' },
    { key: 'shots', label: 'Shots', type: 'sum' },
    { key: 'shotsOnTarget', label: 'Shots on target', type: 'sum' },
    { key: 'keyPasses', label: 'Key passes', type: 'sum' },
    { key: 'dribblesCompleted', label: 'Successful dribbles', type: 'sum' },
    { key: 'tackles', label: 'Tackles', type: 'sum' },
    { key: 'interceptions', label: 'Interceptions', type: 'sum' },
    { key: 'clearances', label: 'Clearances', type: 'sum' },
    { key: 'blocks', label: 'Blocks', type: 'sum' },
    { key: 'duelsWon', label: 'Duels won', type: 'sum' },
    { key: 'saves', label: 'Goalkeeper saves', type: 'sum' },
    { key: 'cleanSheets', label: 'Clean sheets', type: 'sum' }
  ];

  let state = null;
  let dbPromise = null;
  let persistTimer = null;
  let storageWarningShown = false;
  const ui = {
    page: 'squads',
    selectedClubId: null,
    selectedSquad: 'U20',
    playerSort: 'overall-desc',
    selectedTournamentId: null,
    selectedRound: 1,
    tournamentView: 'competition',
    leaderStat: 'goals'
  };

  const dom = {};

  document.addEventListener('DOMContentLoaded', init);

  async function init() {
    cacheDom();
    bindEvents();
    populateLeaderStatOptions();
    renderDevelopmentCurve();

    const saved = await loadPersistedState();
    if (saved) {
      try {
        state = normalizeImportedData(saved, true);
      } catch (error) {
        console.error('Could not load saved state:', error);
        state = createFreshState(window.YOUTH_DB_SEED);
        showToast('The local save was invalid. The bundled database was restored.', 'error');
      }
    } else {
      state = createFreshState(window.YOUTH_DB_SEED);
    }

    ui.selectedClubId = state.clubs[0]?.id || null;
    ui.selectedTournamentId = state.activeTournamentId || state.tournaments[0]?.id || null;
    renderAll();
    persistState();
  }

  function cacheDom() {
    const ids = [
      'json-import-input', 'import-button', 'export-button', 'age-up-button', 'add-player-button',
      'club-search', 'club-list', 'team-summary', 'best-lineup', 'squad-list-title', 'player-sort',
      'player-table-body', 'tournament-selector', 'new-tournament-button', 'empty-create-tournament',
      'tournament-empty', 'tournament-workspace', 'tournament-status', 'tournament-name', 'tournament-meta',
      'simulate-round-button', 'delete-tournament-button', 'standings-body', 'round-selector', 'round-progress',
      'match-list', 'leader-stat-selector', 'leader-summary', 'leaders-head', 'leaders-body',
      'data-dashboard', 'data-import-button', 'data-export-button', 'reset-data-button', 'development-curve',
      'modal-backdrop', 'modal', 'modal-close', 'modal-content', 'toast-region'
    ];
    ids.forEach(id => { dom[id] = document.getElementById(id); });
    dom.pages = [...document.querySelectorAll('.page')];
    dom.navButtons = [...document.querySelectorAll('.nav-button')];
    dom.squadTabs = [...document.querySelectorAll('.squad-tab')];
    dom.tournamentTabs = [...document.querySelectorAll('.tournament-tab')];
    dom.tournamentViews = [...document.querySelectorAll('.tournament-view')];
  }

  function bindEvents() {
    dom.navButtons.forEach(button => button.addEventListener('click', () => navigate(button.dataset.page)));
    dom.squadTabs.forEach(button => button.addEventListener('click', () => {
      ui.selectedSquad = button.dataset.squad;
      dom.squadTabs.forEach(item => item.classList.toggle('active', item === button));
      renderSquadsPage();
    }));
    dom.tournamentTabs.forEach(button => button.addEventListener('click', () => {
      ui.tournamentView = button.dataset.tournamentView;
      dom.tournamentTabs.forEach(item => item.classList.toggle('active', item === button));
      dom.tournamentViews.forEach(view => view.classList.toggle('active', view.id === `tournament-view-${ui.tournamentView}`));
      if (ui.tournamentView === 'leaders') renderTournamentLeaders();
    }));

    dom['club-search'].addEventListener('input', renderClubList);
    dom['player-sort'].addEventListener('change', event => {
      ui.playerSort = event.target.value;
      renderPlayerTable();
    });
    dom['player-table-body'].addEventListener('click', event => {
      const trigger = event.target.closest('[data-player-id]');
      if (trigger) openPlayerDetail(trigger.dataset.playerId);
    });
    dom['club-list'].addEventListener('click', event => {
      const button = event.target.closest('[data-club-id]');
      if (!button) return;
      ui.selectedClubId = button.dataset.clubId;
      renderSquadsPage();
    });

    dom['import-button'].addEventListener('click', () => dom['json-import-input'].click());
    dom['data-import-button'].addEventListener('click', () => dom['json-import-input'].click());
    dom['json-import-input'].addEventListener('change', handleImportFile);
    dom['export-button'].addEventListener('click', exportState);
    dom['data-export-button'].addEventListener('click', exportState);
    dom['age-up-button'].addEventListener('click', ageUpAllPlayers);
    dom['add-player-button'].addEventListener('click', openAddPlayerModal);
    dom['reset-data-button'].addEventListener('click', resetBundledData);

    dom['new-tournament-button'].addEventListener('click', openTournamentCreationModal);
    dom['empty-create-tournament'].addEventListener('click', openTournamentCreationModal);
    dom['tournament-selector'].addEventListener('change', event => {
      ui.selectedTournamentId = event.target.value || null;
      state.activeTournamentId = ui.selectedTournamentId;
      const tournament = getActiveTournament();
      ui.selectedRound = tournament?.currentRound || 1;
      persistState();
      renderTournamentPage();
    });
    dom['round-selector'].addEventListener('change', event => {
      ui.selectedRound = Number(event.target.value) || 1;
      renderTournamentMatches();
    });
    dom['simulate-round-button'].addEventListener('click', simulateNextRound);
    dom['delete-tournament-button'].addEventListener('click', deleteActiveTournament);
    dom['match-list'].addEventListener('click', event => {
      const matchButton = event.target.closest('[data-match-id]');
      if (matchButton) openMatchDetail(matchButton.dataset.matchId);
    });
    dom['standings-body'].addEventListener('click', event => {
      const teamButton = event.target.closest('[data-standing-team-id]');
      if (teamButton) openTournamentTeamHighlights(teamButton.dataset.standingTeamId);
    });
    dom['leader-stat-selector'].addEventListener('change', event => {
      ui.leaderStat = event.target.value;
      renderTournamentLeaders();
    });

    dom['modal-close'].addEventListener('click', closeModal);
    dom['modal-backdrop'].addEventListener('click', event => {
      if (event.target === dom['modal-backdrop']) closeModal();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !dom['modal-backdrop'].classList.contains('hidden')) closeModal();
    });
  }

  function navigate(page) {
    ui.page = page;
    dom.navButtons.forEach(button => button.classList.toggle('active', button.dataset.page === page));
    dom.pages.forEach(section => section.classList.toggle('active', section.id === `page-${page}`));
    if (page === 'squads') renderSquadsPage();
    if (page === 'tournaments') renderTournamentPage();
    if (page === 'data') renderDataPage();
  }

  function renderAll() {
    renderSquadsPage();
    renderTournamentSelector();
    renderTournamentPage();
    renderDataPage();
  }

  function createFreshState(rawDatabase) {
    const clubs = normalizeClubs(rawDatabase?.clubs || []);
    return {
      appSchema: APP_SCHEMA,
      appVersion: APP_VERSION,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      seasonNumber: 1,
      sourceMetadata: clone(rawDatabase?.metadata || {}),
      clubs,
      tournaments: [],
      activeTournamentId: null,
      transferHistory: [],
      settings: {
        formation: '4-3-3',
        positionSchema: [...POSITION_SCHEMA],
        developmentCurve: clone(DEVELOPMENT_CURVE),
        tournamentsUseLiveU20Squads: true
      }
    };
  }

  function normalizeImportedData(raw, preserveTournaments = false) {
    if (!raw || typeof raw !== 'object') throw new Error('The JSON root must be an object.');

    if (raw.appSchema === APP_SCHEMA || (Array.isArray(raw.clubs) && Array.isArray(raw.tournaments))) {
      const normalized = {
        appSchema: APP_SCHEMA,
        appVersion: APP_VERSION,
        createdAt: raw.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        seasonNumber: Number(raw.seasonNumber) || 1,
        sourceMetadata: clone(raw.sourceMetadata || raw.metadata || {}),
        clubs: normalizeClubs(raw.clubs || []),
        tournaments: preserveTournaments ? normalizeTournaments(raw.tournaments || []) : normalizeTournaments(raw.tournaments || []),
        activeTournamentId: raw.activeTournamentId || null,
        transferHistory: Array.isArray(raw.transferHistory) ? raw.transferHistory : [],
        settings: { formation: '4-3-3', positionSchema: [...POSITION_SCHEMA], developmentCurve: clone(DEVELOPMENT_CURVE), tournamentsUseLiveU20Squads: true, ...(raw.settings || {}) }
      };
      if (!normalized.tournaments.some(t => t.id === normalized.activeTournamentId)) normalized.activeTournamentId = normalized.tournaments[0]?.id || null;
      return normalized;
    }

    if (Array.isArray(raw.clubs)) return createFreshState(raw);
    throw new Error('This file is neither a supported academy database nor a complete app save.');
  }

  function normalizeClubs(rawClubs) {
    const usedClubIds = new Set();
    const usedPlayerIds = new Set();
    return rawClubs.map((rawClub, clubIndex) => {
      const name = rawClub.name || rawClub.club || `Club ${clubIndex + 1}`;
      let id = rawClub.id || `club_${slugify(name)}`;
      while (usedClubIds.has(id)) id = `${id}_${clubIndex + 1}`;
      usedClubIds.add(id);

      const rawSquads = rawClub.squads || {};
      const u20Raw = Array.isArray(rawSquads.U20) ? rawSquads.U20 : rawSquads.U20?.players || [];
      const u15Raw = Array.isArray(rawSquads.U15) ? rawSquads.U15 : rawSquads.U15?.players || [];
      const nonYouthRaw = rawClub.nonYouthPlayers || rawClub.non_youth_players || rawClub.unassigned_existing_players || [];

      const normalizeList = (list, squadKey) => list.map((player, index) => normalizePlayer(player, id, squadKey, index, usedPlayerIds));

      return {
        ...clone(rawClub),
        id,
        name,
        club: name,
        squads: {
          U20: { ...(rawSquads.U20 && !Array.isArray(rawSquads.U20) ? clone(rawSquads.U20) : {}), players: normalizeList(u20Raw, 'U20') },
          U15: { ...(rawSquads.U15 && !Array.isArray(rawSquads.U15) ? clone(rawSquads.U15) : {}), players: normalizeList(u15Raw, 'U15') }
        },
        nonYouthPlayers: normalizeList(nonYouthRaw, 'NON_YOUTH')
      };
    });
  }

  function normalizePlayer(rawPlayer, clubId, squadKey, index, usedIds) {
    const player = clone(rawPlayer || {});
    const name = player.name || `Unnamed Player ${index + 1}`;
    let id = player.id || `player_${hashString(`${clubId}|${squadKey}|${name}|${player.date_of_birth || ''}|${index}`)}`;
    while (usedIds.has(id)) id = `${id}_${index + 1}`;
    usedIds.add(id);

    const age = Number.isFinite(Number(player.age)) ? Math.max(1, Math.round(Number(player.age))) : estimateAgeFromSquad(squadKey);
    const potential = normalizePotential(player.potential);
    const primaryPosition = normalizePosition(player.primary_position || player.primaryPosition || player.positions?.[0]);
    const positions = normalizePositions(player.positions, primaryPosition);

    return {
      ...player,
      id,
      name,
      age,
      potential,
      potential_tier: potentialTier(potential),
      primary_position: primaryPosition,
      primary_position_label: POSITION_LABELS[primaryPosition],
      positions,
      strong_foot: normalizeFoot(player.strong_foot || player.strongFoot),
      playstyles: uniqueStrings(player.playstyles),
      qualities: uniqueStrings(player.qualities),
      squad_assignment: squadKey,
      invented_player: Boolean(player.invented_player),
      default_legend_regen: Boolean(player.default_legend_regen),
      excluded_from_normal_potential_distribution: Boolean(player.excluded_from_normal_potential_distribution)
    };
  }

  function normalizeTournaments(tournaments) {
    return tournaments.map((tournament, index) => ({
      id: tournament.id || `tournament_${Date.now()}_${index}`,
      name: tournament.name || `Tournament ${index + 1}`,
      createdAt: tournament.createdAt || new Date().toISOString(),
      status: tournament.status || 'not_started',
      teamIds: Array.isArray(tournament.teamIds) ? tournament.teamIds : [],
      currentRound: Number(tournament.currentRound) || 1,
      rounds: Array.isArray(tournament.rounds) ? tournament.rounds : [],
      playerFormProfiles: { ...(tournament.playerFormProfiles || {}) },
      settings: { format: 'double_round_robin', squad: 'U20', ...(tournament.settings || {}) }
    }));
  }

  function estimateAgeFromSquad(squadKey) {
    if (squadKey === 'U15') return 14;
    if (squadKey === 'U20') return 18;
    return 21;
  }

  function normalizePotential(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return 55;
    return clamp(Math.round(numeric), 1, 99);
  }

  function normalizeFoot(value) {
    const normalized = String(value || 'unknown').toLowerCase().trim();
    if (['right', 'left', 'both', 'unknown'].includes(normalized)) return normalized;
    if (normalized.includes('both')) return 'both';
    if (normalized.includes('left')) return 'left';
    if (normalized.includes('right')) return 'right';
    return 'unknown';
  }

  function normalizePositions(value, fallback) {
    const source = Array.isArray(value) ? value : value ? [value] : [];
    const positions = source.map(normalizePosition).filter(Boolean);
    if (!positions.includes(fallback)) positions.unshift(fallback);
    return [...new Set(positions)];
  }

  function normalizePosition(value) {
    if (!value) return 'CM';
    const raw = String(value).trim().toUpperCase().replace(/[_-]/g, ' ');
    if (POSITION_SCHEMA.includes(raw)) return raw;
    const compact = raw.replace(/\s+/g, '');
    const map = {
      GOALKEEPER: 'GK', KEEPER: 'GK', GK: 'GK',
      RIGHTBACK: 'RB', RIGHTFULLBACK: 'RB', RB: 'RB',
      LEFTBACK: 'LB', LEFTFULLBACK: 'LB', LB: 'LB',
      RIGHTCENTREBACK: 'RCB', RIGHTCENTERBACK: 'RCB', RCB: 'RCB',
      LEFTCENTREBACK: 'LCB', LEFTCENTERBACK: 'LCB', LCB: 'LCB',
      CENTREBACK: 'RCB', CENTERBACK: 'RCB', CB: 'RCB', DEFENDER: 'RCB',
      DEFENSIVEMIDFIELDER: 'DM', DM: 'DM', CDM: 'DM',
      CENTRALMIDFIELDER: 'CM', MIDFIELDER: 'CM', CM: 'CM',
      ATTACKINGMIDFIELDER: 'AM', AM: 'AM', CAM: 'AM',
      RIGHTWINGER: 'RW', RIGHTWING: 'RW', RW: 'RW',
      LEFTWINGER: 'LW', LEFTWING: 'LW', LW: 'LW',
      STRIKER: 'ST', CENTREFORWARD: 'ST', CENTERFORWARD: 'ST', FORWARD: 'ST', ST: 'ST', CF: 'ST'
    };
    return map[compact] || 'CM';
  }

  function renderSquadsPage() {
    if (!state?.clubs.length) return;
    if (!state.clubs.some(club => club.id === ui.selectedClubId)) ui.selectedClubId = state.clubs[0].id;
    renderClubList();
    renderTeamSummary();
    renderBestLineup();
    renderPlayerTable();
  }

  function renderClubList() {
    const query = dom['club-search'].value.trim().toLowerCase();
    const clubs = state.clubs.filter(club => club.name.toLowerCase().includes(query));
    dom['club-list'].innerHTML = clubs.map(club => `
      <button class="club-item ${club.id === ui.selectedClubId ? 'active' : ''}" data-club-id="${escapeHtml(club.id)}">
        ${clubBadge(club, 'tiny')}
        <span>${escapeHtml(club.name)}</span>
      </button>
    `).join('') || '<p class="muted-note">No clubs found.</p>';
  }

  function getSelectedClub() {
    return state.clubs.find(club => club.id === ui.selectedClubId) || state.clubs[0] || null;
  }

  function getSquadPlayers(club, squadKey = ui.selectedSquad) {
    if (!club) return [];
    if (squadKey === 'NON_YOUTH') return club.nonYouthPlayers || [];
    return club.squads?.[squadKey]?.players || [];
  }

  function renderTeamSummary() {
    const club = getSelectedClub();
    const players = getSquadPlayers(club);
    const averageOverall = players.length ? average(players.map(calculateCurrentOverall)) : 0;
    const averagePotential = players.length ? average(players.map(player => player.potential)) : 0;
    const eliteCount = players.filter(player => player.potential >= 85).length;
    const regenCount = players.filter(player => player.default_legend_regen).length;
    const label = ui.selectedSquad === 'NON_YOUTH' ? 'Reserved non-youth players' : `${ui.selectedSquad} squad`;

    dom['team-summary'].innerHTML = `
      <div class="team-summary-inner">
        <div class="team-identity">
          ${clubBadge(club, 'large')}
          <div>
            <span class="eyebrow">${escapeHtml(label)}</span>
            <h3>${escapeHtml(club.name)}</h3>
            <p>${players.length} registered players · live selection database</p>
          </div>
        </div>
        <div class="summary-stats">
          ${miniStat('Players', players.length)}
          ${miniStat('Average current', averageOverall.toFixed(1))}
          ${miniStat('Average potential', averagePotential.toFixed(1))}
          ${miniStat('Elite / regens', `${eliteCount} / ${regenCount}`)}
        </div>
      </div>
    `;
  }

  function miniStat(label, value) {
    return `<div class="mini-stat"><span>${escapeHtml(label)}</span><strong>${escapeHtml(String(value))}</strong></div>`;
  }

  function renderBestLineup() {
    const club = getSelectedClub();
    const players = getSquadPlayers(club);
    if (ui.selectedSquad === 'NON_YOUTH' || !players.length) {
      dom['best-lineup'].innerHTML = '<p class="muted-note">No youth lineup is generated for this group.</p>';
      return;
    }
    const lineup = buildBestLineupForPlayers(players, club);
    dom['best-lineup'].innerHTML = lineup.starters.map(slot => `
      <div class="lineup-slot" title="Position fit penalty: ${slot.fitPenalty}">
        <span class="role">${slot.role}</span>
        <strong>${escapeHtml(slot.player.name)}</strong>
        <small>OVR ${slot.currentOverall} · POT ${slot.player.potential}</small>
      </div>
    `).join('');
  }

  function renderPlayerTable() {
    const club = getSelectedClub();
    const players = [...getSquadPlayers(club)];
    sortPlayers(players, ui.playerSort);
    const squadLabel = ui.selectedSquad === 'NON_YOUTH' ? 'Non-youth reserved players' : `${ui.selectedSquad} players`;
    dom['squad-list-title'].textContent = `${squadLabel} · ${players.length}`;

    if (!players.length) {
      dom['player-table-body'].innerHTML = '<tr><td colspan="8" class="empty-row">No players in this group.</td></tr>';
      return;
    }

    dom['player-table-body'].innerHTML = players.map(player => {
      const overall = calculateCurrentOverall(player);
      const typeLabel = player.default_legend_regen ? `Regen of ${player.regen_of || 'club legend'}` : player.invented_player ? 'Fictional database player' : 'Registered academy player';
      return `
        <tr>
          <td>
            <div class="player-name-cell">
              <span class="player-avatar">${initials(player.name)}</span>
              <div><strong>${escapeHtml(player.name)}</strong><small>${escapeHtml(typeLabel)}</small></div>
            </div>
          </td>
          <td>${player.age}</td>
          <td><span class="position-chip">${escapeHtml(player.primary_position)}</span></td>
          <td><span class="rating-chip" style="--rating-color:${ratingColor(overall)}">${overall}</span></td>
          <td><span class="potential-chip">${player.potential}</span> <small>${escapeHtml(player.potential_tier)}</small></td>
          <td>${escapeHtml(capitalize(player.strong_foot))}</td>
          <td class="tags-cell">${renderTags(player.playstyles, 3)}</td>
          <td><button class="icon-button" data-player-id="${escapeHtml(player.id)}">View</button></td>
        </tr>
      `;
    }).join('');
  }

  function sortPlayers(players, mode) {
    const positionOrder = Object.fromEntries(POSITION_SCHEMA.map((position, index) => [position, index]));
    const sorters = {
      'overall-desc': (a, b) => calculateCurrentOverall(b) - calculateCurrentOverall(a) || b.potential - a.potential,
      'potential-desc': (a, b) => b.potential - a.potential || calculateCurrentOverall(b) - calculateCurrentOverall(a),
      'age-asc': (a, b) => a.age - b.age || b.potential - a.potential,
      position: (a, b) => positionOrder[a.primary_position] - positionOrder[b.primary_position] || calculateCurrentOverall(b) - calculateCurrentOverall(a),
      name: (a, b) => a.name.localeCompare(b.name)
    };
    players.sort(sorters[mode] || sorters['overall-desc']);
  }

  function calculateCurrentOverall(player) {
    const age = Number(player.age) || 12;
    const potential = normalizePotential(player.potential);
    let factor;
    if (age <= 12) factor = DEVELOPMENT_CURVE[12];
    else if (age >= 21) factor = 1;
    else factor = DEVELOPMENT_CURVE[Math.round(age)] || 1;
    return clamp(Math.round(35 + (potential - 35) * factor), 1, potential);
  }

  function developmentFactor(age) {
    if (age <= 12) return DEVELOPMENT_CURVE[12];
    if (age >= 21) return 1;
    return DEVELOPMENT_CURVE[Math.round(age)] || 1;
  }

  function potentialTier(potential) {
    if (potential >= 85) return 'Elite/Special';
    if (potential >= 75) return 'Gold';
    if (potential >= 65) return 'Silver';
    return 'Bronze';
  }

  function buildBestLineupForPlayers(players, club = null) {
    const remaining = [...players];
    const starters = [];
    const roleOrder = [...POSITION_SCHEMA].sort((a, b) => {
      const naturalA = players.filter(player => positionPenalty(a, player) === 0).length;
      const naturalB = players.filter(player => positionPenalty(b, player) === 0).length;
      return naturalA - naturalB || POSITION_SCHEMA.indexOf(a) - POSITION_SCHEMA.indexOf(b);
    });

    roleOrder.forEach(role => {
      let bestIndex = -1;
      let bestScore = -Infinity;
      let bestPenalty = 99;
      const naturalCandidates = remaining
        .map((player, index) => ({ player, index, penalty: positionPenalty(role, player) }))
        .filter(item => item.penalty === 0);
      const candidates = naturalCandidates.length
        ? naturalCandidates
        : remaining.map((player, index) => ({ player, index, penalty: positionPenalty(role, player) }));

      candidates.forEach(({ player, index, penalty }) => {
        const score = calculateCurrentOverall(player) - penalty * 1.65;
        if (score > bestScore) {
          bestScore = score;
          bestIndex = index;
          bestPenalty = penalty;
        }
      });
      let player;
      if (bestIndex >= 0) player = remaining.splice(bestIndex, 1)[0];
      else player = createEmergencyPlayer(role, club);
      starters.push({ role, player, currentOverall: calculateCurrentOverall(player), fitPenalty: bestPenalty === 99 ? 0 : bestPenalty });
    });
    starters.sort((a, b) => POSITION_SCHEMA.indexOf(a.role) - POSITION_SCHEMA.indexOf(b.role));
    const bench = remaining.sort((a, b) => calculateCurrentOverall(b) - calculateCurrentOverall(a));
    return { starters, bench };
  }

  function positionPenalty(role, player) {
    const positions = [...new Set([player.primary_position, ...(player.positions || [])].map(normalizePosition))];
    let best = 12;
    positions.forEach(position => {
      const penalty = POSITION_COMPATIBILITY[role]?.[position];
      if (Number.isFinite(penalty)) best = Math.min(best, penalty);
    });
    return best;
  }

  function createEmergencyPlayer(role, club) {
    return {
      id: `emergency_${club?.id || 'club'}_${role}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: `Emergency ${POSITION_LABELS[role]}`,
      age: 20,
      potential: 45,
      potential_tier: 'Bronze',
      primary_position: role,
      positions: [role],
      strong_foot: 'unknown',
      playstyles: [],
      qualities: [],
      emergency_player: true,
      invented_player: true
    };
  }

  function openPlayerDetail(playerId) {
    const location = findPlayer(playerId);
    if (!location) return;
    const { player, club, squadKey } = location;
    const overall = calculateCurrentOverall(player);
    const tournamentStats = getPlayerTournamentSummaries(playerId);

    const tournamentRows = tournamentStats.length ? tournamentStats.map(item => `
      <tr>
        <td>${escapeHtml(item.tournamentName)}</td><td>${item.appearances}</td><td>${item.goals}</td><td>${item.assists}</td>
        <td>${item.averageRating.toFixed(2)}</td><td>${item.correctPasses}</td><td>${item.tackles}</td><td>${item.saves}</td>
      </tr>
    `).join('') : '<tr><td colspan="8" class="empty-row">No tournament appearances yet.</td></tr>';
    const tournamentDetailControl = tournamentStats.length ? `
      <div class="field-group" style="max-width:360px;margin-bottom:12px">
        <label>Detailed statistics for tournament</label>
        <select id="player-stat-tournament">${tournamentStats.map((item, index) => `<option value="${escapeHtml(item.tournamentId)}" ${index === 0 ? 'selected' : ''}>${escapeHtml(item.tournamentName)}</option>`).join('')}</select>
      </div>
      <div id="player-detailed-stats"></div>
    ` : '';

    openModal(`
      <div class="modal-body">
        <div class="player-profile-head">
          <span class="player-avatar">${initials(player.name)}</span>
          <div>
            <span class="eyebrow">${escapeHtml(club.name)} · ${escapeHtml(squadKey)}</span>
            <h2 id="modal-title">${escapeHtml(player.name)}</h2>
            <p class="modal-intro">${escapeHtml(POSITION_LABELS[player.primary_position])}${player.default_legend_regen ? ` · Default regen of ${escapeHtml(player.regen_of || 'club legend')}` : ''}</p>
          </div>
        </div>

        <div class="profile-grid">
          ${profileStat('Current overall', overall)}
          ${profileStat('Maximum potential', player.potential)}
          ${profileStat('Age', player.age)}
          ${profileStat('Strong foot', capitalize(player.strong_foot))}
          ${profileStat('Potential tier', player.potential_tier)}
          ${profileStat('Primary position', player.primary_position)}
          ${profileStat('Playstyles', player.playstyles.length)}
          ${profileStat('Qualities', player.qualities.length)}
        </div>

        <div class="profile-section"><h3>Playstyles</h3>${renderTags(player.playstyles, 99) || '<span class="muted-note">None assigned.</span>'}</div>
        <div class="profile-section"><h3>Qualities</h3>${renderTags(player.qualities, 99) || '<span class="muted-note">None assigned.</span>'}</div>

        <div class="profile-section">
          <h3>Tournament career</h3>
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Tournament</th><th>Apps</th><th>Goals</th><th>Assists</th><th>Rating</th><th>Acc. passes</th><th>Tackles</th><th>Saves</th></tr></thead>
              <tbody>${tournamentRows}</tbody>
            </table>
          </div>
        </div>
        ${tournamentDetailControl ? `<div class="profile-section"><h3>Detailed tournament totals</h3>${tournamentDetailControl}</div>` : ''}

        <div class="modal-actions">
          <button class="button danger-ghost" id="delete-player-action">Remove Player</button>
          <button class="button primary" id="edit-player-action">Edit / Transfer</button>
        </div>
      </div>
    `);

    document.getElementById('edit-player-action').addEventListener('click', () => openPlayerEditModal(playerId));
    document.getElementById('delete-player-action').addEventListener('click', () => removePlayer(playerId));
    const detailSelector = document.getElementById('player-stat-tournament');
    if (detailSelector) {
      const renderSelected = () => renderPlayerDetailedTournamentStats(tournamentStats.find(item => item.tournamentId === detailSelector.value));
      detailSelector.addEventListener('change', renderSelected);
      renderSelected();
    }
  }

  function renderPlayerDetailedTournamentStats(item) {
    const target = document.getElementById('player-detailed-stats');
    if (!target || !item) return;
    const values = [
      ['Appearances', item.appearances], ['Starts', item.starts], ['Minutes', item.minutes], ['Average rating', item.averageRating.toFixed(2)],
      ['Goals', item.goals], ['Assists', item.assists], ['Shots', item.shots], ['Shots on target', item.shotsOnTarget],
      ['Accurate passes', item.correctPasses], ['Pass accuracy', `${item.passAccuracy.toFixed(1)}%`], ['Key passes', item.keyPasses], ['Big chances created', item.bigChancesCreated],
      ['Successful dribbles', item.dribblesCompleted], ['Tackles', item.tackles], ['Interceptions', item.interceptions], ['Clearances', item.clearances],
      ['Blocks', item.blocks], ['Duels won', item.duelsWon], ['Saves', item.saves], ['Clean sheets', item.cleanSheets],
      ['Yellow cards', item.yellowCards], ['Red cards', item.redCards]
    ];
    target.innerHTML = `<div class="profile-grid">${values.map(([label, value]) => profileStat(label, value)).join('')}</div>`;
  }

  function profileStat(label, value) {
    return `<div class="profile-stat"><span>${escapeHtml(label)}</span><strong>${escapeHtml(String(value))}</strong></div>`;
  }

  function openPlayerEditModal(playerId) {
    const location = findPlayer(playerId);
    if (!location) return;
    renderPlayerForm({ mode: 'edit', player: location.player, location });
  }

  function openAddPlayerModal() {
    const club = getSelectedClub() || state.clubs[0];
    const newPlayer = {
      id: '', name: '', age: ui.selectedSquad === 'U15' ? 14 : 18, potential: 65,
      primary_position: 'CM', positions: ['CM'], strong_foot: 'right', playstyles: [], qualities: [],
      invented_player: true, default_legend_regen: false
    };
    renderPlayerForm({ mode: 'add', player: newPlayer, location: { club, squadKey: ui.selectedSquad === 'NON_YOUTH' ? 'NON_YOUTH' : ui.selectedSquad } });
  }

  function renderPlayerForm({ mode, player, location }) {
    const playstyleOptions = getPlaystyleTaxonomy();
    const qualityOptions = getQualityTaxonomy();
    const clubOptions = state.clubs.map(club => `<option value="${escapeHtml(club.id)}" ${club.id === location.club.id ? 'selected' : ''}>${escapeHtml(club.name)}</option>`).join('');
    const positionOptions = POSITION_SCHEMA.map(position => `<option value="${position}" ${position === player.primary_position ? 'selected' : ''}>${position} · ${POSITION_LABELS[position]}</option>`).join('');

    openModal(`
      <form id="player-edit-form" class="modal-body">
        <span class="eyebrow">${mode === 'add' ? 'Create player' : 'Edit and transfer'}</span>
        <h2 id="modal-title">${mode === 'add' ? 'Add academy player' : escapeHtml(player.name)}</h2>
        <p class="modal-intro">The age automatically determines whether the player belongs to U15, U20 or the non-youth reserve.</p>

        <div class="form-grid">
          <div class="field-group"><label>Name</label><input name="name" required value="${escapeHtml(player.name)}" /></div>
          <div class="field-group"><label>Club</label><select name="clubId">${clubOptions}</select></div>
          <div class="field-group"><label>Age</label><input name="age" type="number" min="1" max="60" required value="${player.age}" /></div>
          <div class="field-group"><label>Maximum potential</label><input name="potential" type="number" min="1" max="99" required value="${player.potential}" /></div>
          <div class="field-group"><label>Primary position</label><select name="primaryPosition">${positionOptions}</select></div>
          <div class="field-group"><label>Strong foot</label><select name="strongFoot">
            ${['right','left','both','unknown'].map(foot => `<option value="${foot}" ${foot === player.strong_foot ? 'selected' : ''}>${capitalize(foot)}</option>`).join('')}
          </select></div>
          <div class="field-group full"><label>Additional positions (comma separated)</label><input name="positions" value="${escapeHtml((player.positions || []).join(', '))}" /></div>
          <div class="field-group full"><label>Playstyles</label><select class="multi-select" name="playstyles" multiple>${playstyleOptions.map(value => `<option value="${value}" ${player.playstyles.includes(value) ? 'selected' : ''}>${value}</option>`).join('')}</select></div>
          <div class="field-group full"><label>Qualities</label><select class="multi-select" name="qualities" multiple>${qualityOptions.map(value => `<option value="${value}" ${player.qualities.includes(value) ? 'selected' : ''}>${value}</option>`).join('')}</select></div>
        </div>

        <div class="modal-actions">
          <button type="button" class="button secondary" id="cancel-player-edit">Cancel</button>
          <button type="submit" class="button primary">${mode === 'add' ? 'Add Player' : 'Save Changes'}</button>
        </div>
      </form>
    `);

    document.getElementById('cancel-player-edit').addEventListener('click', closeModal);
    document.getElementById('player-edit-form').addEventListener('submit', event => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const selectedPlaystyles = [...event.currentTarget.elements.playstyles.selectedOptions].map(option => option.value);
      const selectedQualities = [...event.currentTarget.elements.qualities.selectedOptions].map(option => option.value);
      const age = clamp(Math.round(Number(formData.get('age'))), 1, 60);
      const potential = clamp(Math.round(Number(formData.get('potential'))), 1, 99);
      const primary = normalizePosition(formData.get('primaryPosition'));
      const positions = String(formData.get('positions') || '').split(',').map(item => item.trim()).filter(Boolean).map(normalizePosition);
      if (!positions.includes(primary)) positions.unshift(primary);

      const updated = {
        ...player,
        id: mode === 'add' ? generatePlayerId(formData.get('name')) : player.id,
        name: String(formData.get('name')).trim(),
        age,
        potential,
        potential_tier: potentialTier(potential),
        primary_position: primary,
        primary_position_label: POSITION_LABELS[primary],
        positions: [...new Set(positions)],
        strong_foot: normalizeFoot(formData.get('strongFoot')),
        playstyles: selectedPlaystyles,
        qualities: selectedQualities,
        squad_assignment: squadForAge(age),
        invented_player: mode === 'add' ? true : player.invented_player
      };

      if (!updated.name) return showToast('Player name is required.', 'error');
      const targetClubId = String(formData.get('clubId'));
      savePlayerChanges(mode, updated, location, targetClubId);
    });
  }

  function savePlayerChanges(mode, player, oldLocation, targetClubId) {
    const targetClub = state.clubs.find(club => club.id === targetClubId);
    if (!targetClub) return showToast('Target club not found.', 'error');
    if (mode === 'edit') removePlayerFromLocation(oldLocation);
    addPlayerToClub(targetClub, player);

    if (mode === 'edit' && oldLocation.club.id !== targetClubId) {
      state.transferHistory.push({
        id: `transfer_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        playerId: player.id,
        playerName: player.name,
        fromClubId: oldLocation.club.id,
        fromClubName: oldLocation.club.name,
        toClubId: targetClub.id,
        toClubName: targetClub.name,
        at: new Date().toISOString(),
        seasonNumber: state.seasonNumber
      });
    }

    touchState();
    closeModal();
    ui.selectedClubId = targetClub.id;
    ui.selectedSquad = squadForAge(player.age);
    dom.squadTabs.forEach(tab => tab.classList.toggle('active', tab.dataset.squad === ui.selectedSquad));
    renderAll();
    showToast(mode === 'add' ? 'Player added.' : 'Player updated. Future lineups will use the new data.', 'success');
  }

  function addPlayerToClub(club, player) {
    const squadKey = squadForAge(player.age);
    player.squad_assignment = squadKey;
    if (squadKey === 'NON_YOUTH') club.nonYouthPlayers.push(player);
    else club.squads[squadKey].players.push(player);
  }

  function removePlayerFromLocation(location) {
    const list = getSquadPlayers(location.club, location.squadKey);
    const index = list.findIndex(item => item.id === location.player.id);
    if (index >= 0) list.splice(index, 1);
  }

  function removePlayer(playerId) {
    const location = findPlayer(playerId);
    if (!location) return;
    if (!window.confirm(`Remove ${location.player.name} from the database? Historical match records will remain.`)) return;
    removePlayerFromLocation(location);
    touchState();
    closeModal();
    renderAll();
    showToast('Player removed from current squads.', 'success');
  }

  function findPlayer(playerId) {
    for (const club of state.clubs) {
      for (const squadKey of ['U20', 'U15', 'NON_YOUTH']) {
        const player = getSquadPlayers(club, squadKey).find(item => item.id === playerId);
        if (player) return { player, club, squadKey };
      }
    }
    return null;
  }

  function squadForAge(age) {
    if (age <= 15) return 'U15';
    if (age <= 20) return 'U20';
    return 'NON_YOUTH';
  }

  function ageUpAllPlayers() {
    if (!window.confirm('Age every player by one year? U15 players turning 16 will move to U20, and U20 players turning 21 will move to the non-youth reserve.')) return;
    let promoted = 0;
    let graduated = 0;

    state.clubs.forEach(club => {
      const u15 = club.squads.U15.players.splice(0);
      const u20 = club.squads.U20.players.splice(0);
      const nonYouth = club.nonYouthPlayers.splice(0);

      u15.forEach(player => {
        player.age += 1;
        player.age_basis = 'aged_in_simulation';
        if (player.age >= 16) { player.squad_assignment = 'U20'; club.squads.U20.players.push(player); promoted += 1; }
        else club.squads.U15.players.push(player);
      });
      u20.forEach(player => {
        player.age += 1;
        player.age_basis = 'aged_in_simulation';
        if (player.age >= 21) { player.squad_assignment = 'NON_YOUTH'; club.nonYouthPlayers.push(player); graduated += 1; }
        else club.squads.U20.players.push(player);
      });
      nonYouth.forEach(player => {
        player.age += 1;
        player.age_basis = 'aged_in_simulation';
        player.squad_assignment = 'NON_YOUTH';
        club.nonYouthPlayers.push(player);
      });
    });

    state.seasonNumber += 1;
    touchState();
    renderAll();
    showToast(`Season advanced. ${promoted} players promoted to U20; ${graduated} graduated to non-youth.`, 'success');
  }

  function renderTournamentSelector() {
    const selectedId = ui.selectedTournamentId || state.activeTournamentId || '';
    dom['tournament-selector'].innerHTML = `<option value="">Select tournament…</option>${state.tournaments.map(tournament => `<option value="${escapeHtml(tournament.id)}" ${tournament.id === selectedId ? 'selected' : ''}>${escapeHtml(tournament.name)}</option>`).join('')}`;
  }

  function renderTournamentPage() {
    renderTournamentSelector();
    const tournament = getActiveTournament();
    dom['tournament-empty'].classList.toggle('hidden', Boolean(tournament));
    dom['tournament-workspace'].classList.toggle('hidden', !tournament);
    if (!tournament) return;

    updateTournamentStatus(tournament);
    dom['tournament-name'].textContent = tournament.name;
    dom['tournament-status'].textContent = tournament.status === 'completed' ? 'Completed' : tournament.status === 'in_progress' ? 'In progress' : 'Not started';
    dom['tournament-status'].className = `status-pill ${tournament.status === 'completed' ? 'completed' : tournament.status === 'not_started' ? 'not-started' : ''}`;
    const simulatedRounds = tournament.rounds.filter(round => round.simulated).length;
    dom['tournament-meta'].textContent = `${tournament.teamIds.length} teams · ${tournament.rounds.length} rounds · ${simulatedRounds} completed · U20 live squads`;

    const nextRound = tournament.rounds.find(round => !round.simulated);
    dom['simulate-round-button'].disabled = !nextRound;
    dom['simulate-round-button'].textContent = nextRound ? `Simulate Manually · Round ${nextRound.number}` : 'Tournament Completed';

    dom['round-selector'].innerHTML = tournament.rounds.map(round => `<option value="${round.number}" ${round.number === ui.selectedRound ? 'selected' : ''}>${round.number}${round.simulated ? ' · played' : ''}</option>`).join('');
    if (!tournament.rounds.some(round => round.number === ui.selectedRound)) ui.selectedRound = tournament.currentRound || 1;

    renderStandings();
    renderTournamentMatches();
    if (ui.tournamentView === 'leaders') renderTournamentLeaders();
  }

  function getActiveTournament() {
    const id = ui.selectedTournamentId || state.activeTournamentId;
    return state.tournaments.find(tournament => tournament.id === id) || null;
  }

  function openTournamentCreationModal() {
    const allChecked = state.clubs.map(club => `
      <label class="tournament-team-option">
        <input type="checkbox" name="teamIds" value="${escapeHtml(club.id)}" checked />
        ${clubBadge(club, 'tiny')}<span>${escapeHtml(club.name)}</span>
      </label>
    `).join('');

    openModal(`
      <form id="tournament-create-form" class="modal-body">
        <span class="eyebrow">New U20 league</span>
        <h2 id="modal-title">Create tournament</h2>
        <p class="modal-intro">The selected clubs play a randomized double round-robin: one home and one away match against every opponent.</p>
        <div class="field-group"><label>Tournament name</label><input name="name" required placeholder="European Academy League" /></div>
        <div class="section-title-row" style="margin-top:18px"><div><h3>Participating teams</h3><span class="muted-note">All teams are selected by default.</span></div><button type="button" class="button small secondary" id="toggle-teams">Clear all</button></div>
        <div class="tournament-team-grid">${allChecked}</div>
        <div class="modal-actions"><button type="button" class="button secondary" id="cancel-tournament-create">Cancel</button><button type="submit" class="button primary">Generate Fixtures</button></div>
      </form>
    `);

    document.getElementById('cancel-tournament-create').addEventListener('click', closeModal);
    document.getElementById('toggle-teams').addEventListener('click', event => {
      const checks = [...document.querySelectorAll('input[name="teamIds"]')];
      const shouldCheck = checks.some(check => !check.checked);
      checks.forEach(check => { check.checked = shouldCheck; });
      event.currentTarget.textContent = shouldCheck ? 'Clear all' : 'Select all';
    });
    document.getElementById('tournament-create-form').addEventListener('submit', event => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const teamIds = formData.getAll('teamIds').map(String);
      const name = String(formData.get('name')).trim();
      if (teamIds.length < 2) return showToast('Select at least two teams.', 'error');
      createTournament(name, teamIds);
    });
  }

  function createTournament(name, teamIds) {
    const rounds = generateDoubleRoundRobin(teamIds);
    const tournament = {
      id: `tournament_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name,
      createdAt: new Date().toISOString(),
      status: 'not_started',
      teamIds: [...teamIds],
      currentRound: 1,
      rounds,
      playerFormProfiles: {},
      settings: { format: 'double_round_robin', squad: 'U20', liveSquads: true, homeAdvantage: true }
    };
    state.tournaments.push(tournament);
    state.activeTournamentId = tournament.id;
    ui.selectedTournamentId = tournament.id;
    ui.selectedRound = 1;
    ui.tournamentView = 'competition';
    touchState();
    closeModal();
    navigate('tournaments');
    showToast(`${name} created with ${rounds.length} rounds.`, 'success');
  }

  function generateDoubleRoundRobin(teamIds) {
    const shuffled = shuffle([...teamIds]);
    if (shuffled.length % 2 === 1) shuffled.push(null);
    const count = shuffled.length;
    let rotation = [...shuffled];
    const firstLeg = [];

    for (let roundIndex = 0; roundIndex < count - 1; roundIndex += 1) {
      const matches = [];
      for (let i = 0; i < count / 2; i += 1) {
        let home = rotation[i];
        let away = rotation[count - 1 - i];
        if (!home || !away) continue;
        if ((roundIndex + i) % 2 === 1) [home, away] = [away, home];
        matches.push(createScheduledMatch(home, away, roundIndex + 1, i));
      }
      firstLeg.push({ number: roundIndex + 1, simulated: false, matches });
      rotation = [rotation[0], rotation[count - 1], ...rotation.slice(1, count - 1)];
    }

    const secondLeg = firstLeg.map((round, index) => ({
      number: firstLeg.length + index + 1,
      simulated: false,
      matches: round.matches.map((match, matchIndex) => createScheduledMatch(match.awayTeamId, match.homeTeamId, firstLeg.length + index + 1, matchIndex))
    }));
    return [...firstLeg, ...secondLeg];
  }

  function createScheduledMatch(homeTeamId, awayTeamId, roundNumber, index) {
    return {
      id: `match_${Date.now()}_${roundNumber}_${index}_${Math.random().toString(36).slice(2, 8)}`,
      roundNumber,
      homeTeamId,
      awayTeamId,
      status: 'scheduled',
      simulatedAt: null,
      homeGoals: null,
      awayGoals: null,
      teamStats: null,
      playerStats: [],
      lineups: null,
      goalEvents: []
    };
  }

  function renderStandings() {
    const tournament = getActiveTournament();
    if (!tournament) return;
    const standings = calculateStandings(tournament);
    dom['standings-body'].innerHTML = standings.map((row, index) => {
      const club = getClub(row.teamId);
      return `
        <tr>
          <td><span class="position-number">${index + 1}</span></td>
          <td><button type="button" class="standing-team standing-team-button" data-standing-team-id="${escapeHtml(row.teamId)}" aria-label="View ${escapeHtml(club?.name || 'team')} tournament highlights">${clubBadge(club, 'tiny')}<strong>${escapeHtml(club?.name || 'Unknown')}</strong><span aria-hidden="true">›</span></button></td>
          <td><strong>${row.points}</strong></td><td>${row.played}</td><td>${row.wins}</td><td>${row.draws}</td><td>${row.losses}</td>
          <td>${row.goalsFor}</td><td>${row.goalsAgainst}</td><td>${signed(row.goalDifference)}</td><td>${row.percentage}</td>
        </tr>
      `;
    }).join('');
  }

  function calculateStandings(tournament) {
    const table = Object.fromEntries(tournament.teamIds.map(teamId => [teamId, {
      teamId, points: 0, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, goalDifference: 0, percentage: 0
    }]));

    tournament.rounds.forEach(round => round.matches.forEach(match => {
      if (match.status !== 'completed') return;
      const home = table[match.homeTeamId];
      const away = table[match.awayTeamId];
      if (!home || !away) return;
      home.played += 1; away.played += 1;
      home.goalsFor += match.homeGoals; home.goalsAgainst += match.awayGoals;
      away.goalsFor += match.awayGoals; away.goalsAgainst += match.homeGoals;
      if (match.homeGoals > match.awayGoals) { home.wins += 1; home.points += 3; away.losses += 1; }
      else if (match.homeGoals < match.awayGoals) { away.wins += 1; away.points += 3; home.losses += 1; }
      else { home.draws += 1; away.draws += 1; home.points += 1; away.points += 1; }
    }));

    return Object.values(table).map(row => ({
      ...row,
      goalDifference: row.goalsFor - row.goalsAgainst,
      percentage: row.played ? Math.round(row.points / (row.played * 3) * 100) : 0
    })).sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference || b.goalsFor - a.goalsFor || getClub(a.teamId)?.name.localeCompare(getClub(b.teamId)?.name || '') || 0);
  }

  function renderTournamentMatches() {
    const tournament = getActiveTournament();
    if (!tournament) return;
    const round = tournament.rounds.find(item => item.number === ui.selectedRound) || tournament.rounds[0];
    if (!round) return;
    dom['round-selector'].value = String(round.number);
    dom['round-progress'].textContent = round.simulated ? `Round ${round.number} completed · click a match to inspect player and team statistics.` : `Round ${round.number} is waiting to be simulated.`;

    dom['match-list'].innerHTML = round.matches.map(match => {
      const home = getClub(match.homeTeamId);
      const away = getClub(match.awayTeamId);
      const completed = match.status === 'completed';
      return `
        <button class="match-card" data-match-id="${escapeHtml(match.id)}" ${completed ? '' : 'title="This fixture has not been played yet."'}>
          <div class="match-team">${clubBadge(home, 'tiny')}<span>${escapeHtml(home?.name || 'Unknown')}</span></div>
          <div class="match-score">${completed ? `<span class="score-box">${match.homeGoals} : ${match.awayGoals}<small>Finished</small></span>` : '<span class="fixture-vs">VS</span>'}</div>
          <div class="match-team away">${clubBadge(away, 'tiny')}<span>${escapeHtml(away?.name || 'Unknown')}</span></div>
        </button>
      `;
    }).join('');
  }

  function simulateNextRound() {
    const tournament = getActiveTournament();
    if (!tournament) return;
    const round = tournament.rounds.find(item => !item.simulated);
    if (!round) return showToast('This tournament is already complete.', 'error');

    dom['simulate-round-button'].disabled = true;
    dom['simulate-round-button'].textContent = `Simulating Round ${round.number}…`;

    setTimeout(() => {
      round.matches.forEach(match => simulateMatch(tournament, match));
      round.simulated = true;
      round.simulatedAt = new Date().toISOString();
      tournament.currentRound = tournament.rounds.find(item => !item.simulated)?.number || round.number;
      updateTournamentStatus(tournament);
      ui.selectedRound = round.number;
      touchState();
      renderTournamentPage();
      showToast(`Round ${round.number} simulated. All lineups were selected from the current U20 squads.`, 'success');
    }, 30);
  }

  function updateTournamentStatus(tournament) {
    const completed = tournament.rounds.filter(round => round.simulated).length;
    tournament.status = completed === 0 ? 'not_started' : completed === tournament.rounds.length ? 'completed' : 'in_progress';
  }

  function simulateMatch(tournament, match) {
    const homeClub = getClub(match.homeTeamId);
    const awayClub = getClub(match.awayTeamId);
    if (!homeClub || !awayClub) return;

    const homeSetup = prepareTeamForMatch(homeClub, tournament);
    const awaySetup = prepareTeamForMatch(awayClub, tournament);
    const overallGap = homeSetup.strength.overall - awaySetup.strength.overall;
    const homeAdvantage = tournament.settings?.homeAdvantage === false ? 0 : 0.22;

    let homeXg = 1.15 + homeAdvantage
      + (homeSetup.strength.attack - awaySetup.strength.defense) / 25
      + (homeSetup.strength.midfield - awaySetup.strength.midfield) / 54
      + (homeSetup.strength.attack - awaySetup.strength.goalkeeper) / 64
      + Math.max(0, overallGap) / 70
      + randomNormal(0, 0.25);
    let awayXg = 1.08
      + (awaySetup.strength.attack - homeSetup.strength.defense) / 25
      + (awaySetup.strength.midfield - homeSetup.strength.midfield) / 54
      + (awaySetup.strength.attack - homeSetup.strength.goalkeeper) / 64
      + Math.max(0, -overallGap) / 70
      + randomNormal(0, 0.25);
    homeXg = clamp(homeXg, 0.20, 6.20);
    awayXg = clamp(awayXg, 0.15, 5.80);

    const homeGoals = poisson(homeXg);
    const awayGoals = poisson(awayXg);
    const possessionHome = clamp(Math.round(50 + (homeSetup.strength.midfield - awaySetup.strength.midfield) * 0.55 + randomNormal(0, 3.2)), 28, 72);
    const possessionAway = 100 - possessionHome;

    const homeTeamBase = createTeamMatchTotals(homeSetup, awaySetup, homeXg, homeGoals, awayGoals, possessionHome);
    const awayTeamBase = createTeamMatchTotals(awaySetup, homeSetup, awayXg, awayGoals, homeGoals, possessionAway);

    const homePlayerStats = generateBasePlayerStats(homeSetup, homeTeamBase, homeGoals, awayGoals, homeClub);
    const awayPlayerStats = generateBasePlayerStats(awaySetup, awayTeamBase, awayGoals, homeGoals, awayClub);
    const homeEvents = assignGoalEvents(homeGoals, homePlayerStats, 'home');
    const awayEvents = assignGoalEvents(awayGoals, awayPlayerStats, 'away');

    applyGoalkeeperStats(homePlayerStats, awayTeamBase.shotsOnTarget, awayGoals);
    applyGoalkeeperStats(awayPlayerStats, homeTeamBase.shotsOnTarget, homeGoals);
    finalizePlayerRatings(homePlayerStats, homeGoals, awayGoals, awayTeamBase);
    finalizePlayerRatings(awayPlayerStats, awayGoals, homeGoals, homeTeamBase);

    const homeTeamStats = syncTeamTotals(homeTeamBase, homePlayerStats);
    const awayTeamStats = syncTeamTotals(awayTeamBase, awayPlayerStats);

    match.status = 'completed';
    match.simulatedAt = new Date().toISOString();
    match.homeGoals = homeGoals;
    match.awayGoals = awayGoals;
    match.teamStats = { home: homeTeamStats, away: awayTeamStats };
    match.playerStats = [...homePlayerStats, ...awayPlayerStats];
    match.goalEvents = [...homeEvents, ...awayEvents].sort((a, b) => a.minute - b.minute);
    match.lineups = {
      home: serializeLineup(homeSetup),
      away: serializeLineup(awaySetup)
    };
  }

  function prepareTeamForMatch(club, tournament) {
    const players = club.squads.U20.players;
    const selection = buildBestLineupForPlayers(players, club);
    const starters = selection.starters.map(slot => ({
      player: slot.player,
      role: slot.role,
      currentOverall: slot.currentOverall,
      effectiveOverall: clamp(slot.currentOverall - slot.fitPenalty, 1, slot.currentOverall),
      fitPenalty: slot.fitPenalty,
      starter: true,
      minutes: 90
    }));
    const benchPlayers = selectMatchBench(selection.bench);
    const availableBench = [...benchPlayers];
    const participants = [...starters];
    const substitutions = [];
    const subCandidates = shuffle(starters.filter(item => item.role !== 'GK')).slice(0, Math.min(3, benchPlayers.length));
    subCandidates.forEach(outgoing => {
      const eligibleBench = availableBench
        .map((player, index) => ({ player, index, penalty: positionPenalty(outgoing.role, player) }))
        .filter(item => normalizePosition(item.player.primary_position) !== 'GK');
      if (!eligibleBench.length) return;
      eligibleBench.sort((a, b) => (calculateCurrentOverall(b.player) - b.penalty * 1.65) - (calculateCurrentOverall(a.player) - a.penalty * 1.65));
      const selected = eligibleBench[0];
      const incomingPlayer = availableBench.splice(selected.index, 1)[0];
      const minute = randomInt(58, 77);
      outgoing.minutes = minute;
      const incomingOverall = calculateCurrentOverall(incomingPlayer);
      const incoming = {
        player: incomingPlayer,
        role: outgoing.role,
        currentOverall: incomingOverall,
        effectiveOverall: clamp(incomingOverall - selected.penalty, 1, incomingOverall),
        fitPenalty: selected.penalty,
        starter: false,
        minutes: 90 - minute
      };
      participants.push(incoming);
      substitutions.push({ outPlayerId: outgoing.player.id, outPlayerName: outgoing.player.name, inPlayerId: incoming.player.id, inPlayerName: incoming.player.name, minute });
    });

    participants.forEach(participant => assignMatchPerformance(participant, tournament));
    const roleAverage = roles => average(starters.filter(item => roles.includes(item.role)).map(item => item.matchStrength));
    const qualityBonus = tag => participants.reduce((sum, item) => sum + (item.player.qualities?.includes(tag) ? item.minutes / 90 : 0), 0);
    const strength = {
      goalkeeper: roleAverage(['GK']),
      defense: roleAverage(['RB', 'RCB', 'LCB', 'LB']) + qualityBonus('DEFENSIVE_AWARENESS') * 0.12,
      midfield: roleAverage(['DM', 'CM', 'AM']) + qualityBonus('VISION') * 0.10 + qualityBonus('SHORT_PASSING') * 0.08,
      attack: roleAverage(['RW', 'LW', 'ST']) + qualityBonus('FINISHING') * 0.13 + qualityBonus('OFF_BALL_MOVEMENT') * 0.08,
      overall: average(starters.map(item => item.matchStrength))
    };

    return { club, starters, bench: benchPlayers, participants, substitutions, strength };
  }

  function selectMatchBench(players) {
    const remaining = [...players];
    const selected = [];
    const coverageRoles = ['GK', 'RCB', 'RB', 'CM', 'AM', 'RW', 'ST'];
    coverageRoles.forEach(role => {
      if (!remaining.length) return;
      const ranked = remaining.map((player, index) => {
        const penalty = positionPenalty(role, player);
        return { index, score: calculateCurrentOverall(player) - penalty * 1.65 };
      }).sort((a, b) => b.score - a.score);
      selected.push(remaining.splice(ranked[0].index, 1)[0]);
    });
    while (selected.length < 7 && remaining.length) selected.push(remaining.shift());
    return selected;
  }

  function assignMatchPerformance(participant, tournament) {
    const effectiveOverall = participant.effectiveOverall ?? participant.currentOverall;
    const abilityConsistency = clamp((effectiveOverall - 50) / 35, 0, 1);
    const regularDeviation = SIMULATION_MODEL.regularFormDeviation - abilityConsistency * 0.35;
    const exceptionalSwing = Math.random() < SIMULATION_MODEL.exceptionalFormChance
      ? randomNormal(0, SIMULATION_MODEL.exceptionalFormDeviation)
      : 0;
    const qualityBonus = Math.min(participant.player.qualities?.length || 0, 8) * 0.06;
    const seasonForm = getTournamentPlayerForm(tournament, participant.player.id);
    participant.performanceScore = roundTo(clamp(effectiveOverall + seasonForm + qualityBonus + randomNormal(0, regularDeviation) + exceptionalSwing, 35, 99), 1);
    participant.matchStrength = effectiveOverall * 0.72 + participant.performanceScore * 0.28;
  }

  function getTournamentPlayerForm(tournament, playerId) {
    if (!tournament) return 0;
    if (!tournament.playerFormProfiles || typeof tournament.playerFormProfiles !== 'object') tournament.playerFormProfiles = {};
    const stored = Number(tournament.playerFormProfiles[playerId]);
    if (Number.isFinite(stored)) return stored;
    const exceptionalSwing = Math.random() < SIMULATION_MODEL.exceptionalSeasonFormChance
      ? randomNormal(0, SIMULATION_MODEL.exceptionalSeasonFormDeviation)
      : 0;
    const modifier = roundTo(clamp(randomNormal(0, SIMULATION_MODEL.seasonFormDeviation) + exceptionalSwing, -11, 11), 1);
    tournament.playerFormProfiles[playerId] = modifier;
    return modifier;
  }

  function serializeLineup(setup) {
    return {
      starters: setup.starters.map(item => ({ playerId: item.player.id, playerName: item.player.name, role: item.role, currentOverall: item.currentOverall, fitPenalty: item.fitPenalty })),
      bench: setup.bench.map(player => ({ playerId: player.id, playerName: player.name, position: player.primary_position, currentOverall: calculateCurrentOverall(player) })),
      substitutions: setup.substitutions
    };
  }

  function createTeamMatchTotals(team, opponent, xg, goals, opponentGoals, possession) {
    const attack = team.strength.attack;
    const midfield = team.strength.midfield;
    const defense = team.strength.defense;
    const shots = Math.max(goals, Math.round(xg * 3.25 + randomNormal(2.2, 1.7)));
    const shotsOnTarget = clamp(Math.max(goals, Math.round(shots * clamp(0.30 + attack / 420 + randomNormal(0, 0.035), 0.28, 0.62))), goals, shots);
    const passesAttempted = clamp(Math.round(250 + possession * 3.55 + midfield * 1.25 + randomNormal(0, 24)), 220, 720);
    const passAccuracy = clamp(0.66 + midfield / 430 + randomNormal(0, 0.018), 0.68, 0.94);
    return {
      xg: roundTo(xg, 2), possession, shots, shotsOnTarget,
      passesAttempted, correctPasses: Math.round(passesAttempted * passAccuracy), passAccuracy: Math.round(passAccuracy * 100),
      corners: clamp(Math.round(shots * 0.30 + randomNormal(0.5, 1.1)), 0, 14),
      offsides: clamp(Math.round(randomNormal(1.6, 1.1)), 0, 6),
      fouls: clamp(Math.round(8 + randomNormal(2.5, 2.7)), 3, 20),
      yellowCards: 0, redCards: 0,
      tackles: clamp(Math.round(11 + (100 - possession) * 0.10 + defense / 18 + randomNormal(0, 2.2)), 7, 28),
      interceptions: clamp(Math.round(6 + defense / 17 + randomNormal(0, 1.8)), 4, 20),
      clearances: clamp(Math.round(5 + opponent.strength.attack / 18 + opponentGoals * 1.2 + randomNormal(0, 2)), 2, 24),
      blocks: clamp(Math.round(1.4 + opponent.strength.attack / 42 + randomNormal(0, 1)), 0, 8),
      saves: Math.max(0, opponentGoals),
      goals, goalsConceded: opponentGoals
    };
  }

  function generateBasePlayerStats(setup, teamTotals, teamGoals, opponentGoals, club) {
    const entries = setup.participants.map(item => ({
      matchParticipant: item,
      playerId: item.player.id,
      playerName: item.player.name,
      teamId: club.id,
      teamName: club.name,
      position: item.role,
      primaryPosition: item.player.primary_position,
      starter: item.starter,
      minutes: item.minutes,
      currentOverallAtMatch: item.currentOverall,
      effectiveOverallAtMatch: item.effectiveOverall,
      performanceScoreAtMatch: item.performanceScore,
      fitPenaltyAtMatch: item.fitPenalty,
      potentialAtMatch: item.player.potential,
      ageAtMatch: item.player.age,
      goals: 0, assists: 0, shots: 0, shotsOnTarget: 0,
      passesAttempted: 0, correctPasses: 0, passAccuracy: 0, keyPasses: 0, bigChancesCreated: 0,
      dribblesAttempted: 0, dribblesCompleted: 0,
      tackles: 0, interceptions: 0, clearances: 0, blocks: 0,
      duels: 0, duelsWon: 0, fouls: 0, fouled: 0,
      yellowCards: 0, redCards: 0, offsides: 0,
      saves: 0, goalsConceded: 0, cleanSheets: 0,
      rating: 6.0
    }));

    const minuteShare = entry => entry.minutes / 90;
    const qualityMultiplier = (entry, tags, amount = 0.08) => 1 + tags.reduce((sum, tag) => sum + (hasQuality(entry, tag) ? amount : 0), 0);

    assignAllocated(entries, teamTotals.passesAttempted, entry => ROLE_PASS_WEIGHTS[entry.position] * minuteShare(entry) * performanceWeight(entry, 0.8), 'passesAttempted');
    entries.forEach(entry => {
      const individualAccuracy = clamp(teamTotals.passAccuracy / 100 + (entry.performanceScoreAtMatch - setup.strength.overall) * 0.0027 + (hasQuality(entry, 'SHORT_PASSING') ? 0.018 : 0) + (hasQuality(entry, 'COMPOSURE') ? 0.008 : 0) + randomNormal(0, 0.014), 0.55, 0.97);
      entry.correctPasses = Math.min(entry.passesAttempted, Math.round(entry.passesAttempted * individualAccuracy));
      entry.passAccuracy = entry.passesAttempted ? Math.round(entry.correctPasses / entry.passesAttempted * 100) : 0;
    });

    assignAllocated(entries, teamTotals.shots, entry => ROLE_SHOT_WEIGHTS[entry.position] * minuteShare(entry) * performanceWeight(entry, 1.25) * qualityMultiplier(entry, ['FINISHING', 'OFF_BALL_MOVEMENT'], 0.09), 'shots');
    allocateWithCapacity(entries, teamTotals.shotsOnTarget, entry => Math.max(0.2, entry.shots) * performanceWeight(entry, 1.10) * qualityMultiplier(entry, ['FINISHING', 'BALL_STRIKING'], 0.08), entry => entry.shots, 'shotsOnTarget');

    const keyPassTotal = clamp(Math.round(teamTotals.xg * 2.6 + teamTotals.shots * 0.17 + randomNormal(0, 1.2)), 1, 18);
    assignAllocated(entries, keyPassTotal, entry => ROLE_ASSIST_WEIGHTS[entry.position] * minuteShare(entry) * performanceWeight(entry, 1.35) * qualityMultiplier(entry, ['VISION', 'CREATIVITY', 'PROGRESSIVE_PASSING'], 0.10), 'keyPasses');
    entries.forEach(entry => { entry.bigChancesCreated = Math.min(entry.keyPasses, Math.max(0, Math.round(entry.keyPasses * 0.24 + randomNormal(0, 0.35)))); });

    const dribbleAttempts = clamp(Math.round(teamTotals.shots * 0.65 + setup.strength.attack / 5 + randomNormal(0, 2)), 4, 30);
    assignAllocated(entries, dribbleAttempts, entry => ({ RW: 3.2, LW: 3.2, AM: 2.4, ST: 1.7, CM: 1.25, RB: 1.0, LB: 1.0 }[entry.position] || 0.35) * minuteShare(entry) * performanceWeight(entry, 1.30) * qualityMultiplier(entry, ['DRIBBLING', 'ONE_ON_ONE_ATTACKING', 'BALL_CARRYING'], 0.11), 'dribblesAttempted');
    entries.forEach(entry => {
      const success = clamp(0.34 + entry.performanceScoreAtMatch / 210 + (hasQuality(entry, 'DRIBBLING') ? 0.08 : 0) + randomNormal(0, 0.04), 0.24, 0.82);
      entry.dribblesCompleted = Math.min(entry.dribblesAttempted, Math.round(entry.dribblesAttempted * success));
    });

    assignAllocated(entries, teamTotals.tackles, entry => ROLE_TACKLE_WEIGHTS[entry.position] * minuteShare(entry) * performanceWeight(entry, 1.35) * qualityMultiplier(entry, ['TACKLING', 'WORK_RATE', 'ONE_ON_ONE_DEFENDING'], 0.08), 'tackles');
    assignAllocated(entries, teamTotals.interceptions, entry => ROLE_INTERCEPTION_WEIGHTS[entry.position] * minuteShare(entry) * performanceWeight(entry, 1.45) * qualityMultiplier(entry, ['INTERCEPTIONS', 'ANTICIPATION', 'DEFENSIVE_AWARENESS'], 0.08), 'interceptions');
    assignAllocated(entries, teamTotals.clearances, entry => ROLE_CLEARANCE_WEIGHTS[entry.position] * minuteShare(entry) * performanceWeight(entry, 1.30) * qualityMultiplier(entry, ['AERIAL_ABILITY', 'POSITIONING'], 0.07), 'clearances');
    assignAllocated(entries, teamTotals.blocks, entry => ROLE_CLEARANCE_WEIGHTS[entry.position] * minuteShare(entry) * performanceWeight(entry, 1.40) * qualityMultiplier(entry, ['BLOCKING'], 0.12), 'blocks');

    const duelTotal = clamp(Math.round(30 + randomNormal(0, 6)), 18, 52);
    assignAllocated(entries, duelTotal, entry => minuteShare(entry) * performanceWeight(entry, 1.10) * (0.8 + ROLE_TACKLE_WEIGHTS[entry.position] * 0.45 + ROLE_SHOT_WEIGHTS[entry.position] * 0.22), 'duels');
    entries.forEach(entry => {
      const winRate = clamp(0.34 + entry.performanceScoreAtMatch / 260 + (hasQuality(entry, 'DUEL_ABILITY') ? 0.08 : 0) + (hasQuality(entry, 'STRENGTH') ? 0.035 : 0) + randomNormal(0, 0.035), 0.28, 0.76);
      entry.duelsWon = Math.min(entry.duels, Math.round(entry.duels * winRate));
    });

    assignAllocated(entries, teamTotals.fouls, entry => minuteShare(entry) * (0.6 + ROLE_TACKLE_WEIGHTS[entry.position] * 0.35) * (hasQuality(entry, 'AGGRESSION') ? 1.18 : 1), 'fouls');
    entries.forEach(entry => {
      entry.fouled = clamp(Math.round(entry.dribblesAttempted * 0.25 + randomNormal(0.4, 0.6)), 0, 5);
      entry.offsides = ['ST', 'RW', 'LW'].includes(entry.position) ? clamp(Math.round(randomNormal(0.45, 0.65)), 0, 3) : 0;
      const cardChance = entry.fouls * 0.075 + (hasQuality(entry, 'AGGRESSION') ? 0.07 : 0);
      entry.yellowCards = Math.random() < cardChance ? 1 : 0;
      entry.redCards = Math.random() < Math.max(0.002, entry.fouls * 0.0025) ? 1 : 0;
      if (entry.redCards) entry.yellowCards = 0;
    });

    return entries;
  }

  function performanceWeight(entry, exponent = 1) {
    const performance = Number(entry.performanceScoreAtMatch) || Number(entry.effectiveOverallAtMatch) || SIMULATION_MODEL.abilityReference;
    const ratio = clamp(performance / SIMULATION_MODEL.abilityReference, 0.62, 1.48);
    return ratio ** exponent;
  }

  function hasQuality(entry, tag) {
    return Boolean(entry.matchParticipant?.player?.qualities?.includes(tag));
  }

  function assignAllocated(entries, total, weightFn, field) {
    const allocation = allocateUnits(total, entries, weightFn);
    entries.forEach((entry, index) => { entry[field] = allocation[index]; });
  }

  function allocateWithCapacity(entries, total, weightFn, capacityFn, field) {
    const allocation = Array(entries.length).fill(0);
    for (let unit = 0; unit < total; unit += 1) {
      const candidates = entries.map((entry, index) => ({ entry, index })).filter(item => allocation[item.index] < capacityFn(item.entry));
      if (!candidates.length) break;
      const chosen = weightedChoice(candidates, item => Math.max(0.001, weightFn(item.entry)));
      allocation[chosen.index] += 1;
    }
    entries.forEach((entry, index) => { entry[field] = allocation[index]; });
  }

  function allocateUnits(total, entries, weightFn) {
    const result = Array(entries.length).fill(0);
    for (let unit = 0; unit < total; unit += 1) {
      const candidates = entries.map((entry, index) => ({ entry, index }));
      const chosen = weightedChoice(candidates, item => Math.max(0.001, weightFn(item.entry)));
      result[chosen.index] += 1;
    }
    return result;
  }

  function assignGoalEvents(goalCount, playerStats, side) {
    const events = [];
    for (let i = 0; i < goalCount; i += 1) {
      const scoringCandidates = playerStats.filter(stat => stat.shotsOnTarget > stat.goals);
      if (!scoringCandidates.length) break;
      const scorer = weightedChoice(scoringCandidates, stat => (stat.shotsOnTarget - stat.goals) * scoringWeight(stat));
      scorer.goals += 1;
      let assist = null;
      if (Math.random() < 0.78) {
        const assistCandidates = playerStats.filter(stat => stat.playerId !== scorer.playerId && stat.keyPasses > stat.assists);
        if (assistCandidates.length) {
          assist = weightedChoice(assistCandidates, stat => (stat.keyPasses - stat.assists) * assistWeight(stat));
          assist.assists += 1;
        }
      }
      events.push({
        side,
        minute: randomInt(1, 90),
        scorerId: scorer.playerId,
        scorerName: scorer.playerName,
        assistId: assist?.playerId || null,
        assistName: assist?.playerName || null
      });
    }
    return events;
  }

  function scoringWeight(stat) {
    let weight = ROLE_GOAL_WEIGHTS[stat.position] * (stat.minutes / 90) * performanceWeight(stat, 1.50);
    if (hasQuality(stat, 'FINISHING')) weight *= 1.18;
    if (hasQuality(stat, 'OFF_BALL_MOVEMENT')) weight *= 1.10;
    if (hasQuality(stat, 'HEADING')) weight *= 1.04;
    return Math.max(0.01, weight);
  }

  function assistWeight(stat) {
    let weight = ROLE_ASSIST_WEIGHTS[stat.position] * (stat.minutes / 90) * performanceWeight(stat, 1.45);
    if (hasQuality(stat, 'VISION')) weight *= 1.16;
    if (hasQuality(stat, 'CREATIVITY')) weight *= 1.12;
    if (hasQuality(stat, 'CROSSING')) weight *= 1.08;
    return Math.max(0.01, weight);
  }

  function applyGoalkeeperStats(playerStats, opponentShotsOnTarget, goalsConceded) {
    const keepers = playerStats.filter(stat => stat.position === 'GK' || stat.primaryPosition === 'GK');
    if (!keepers.length) return;
    const saves = Math.max(0, opponentShotsOnTarget - goalsConceded);
    assignAllocated(keepers, saves, stat => stat.minutes, 'saves');
    assignAllocated(keepers, goalsConceded, stat => stat.minutes, 'goalsConceded');
    keepers.forEach(stat => { stat.cleanSheets = goalsConceded === 0 && stat.minutes >= 60 ? 1 : 0; });
  }

  function finalizePlayerRatings(playerStats, teamGoals, opponentGoals, opponentTeamTotals) {
    const resultBonus = teamGoals > opponentGoals ? 0.16 : teamGoals < opponentGoals ? -0.12 : 0.01;
    playerStats.forEach(stat => {
      const exposure = clamp(stat.minutes / 60, 0.35, 1);
      const abilityContribution = (stat.performanceScoreAtMatch - SIMULATION_MODEL.abilityReference) * SIMULATION_MODEL.ratingAbilityImpact * exposure;
      const passContribution = stat.passesAttempted >= 10 ? (stat.passAccuracy - 76) * 0.012 : 0;
      const defensiveContribution = stat.tackles * 0.030 + stat.interceptions * 0.042 + stat.clearances * 0.012 + stat.blocks * 0.040 + stat.duelsWon * 0.008;
      const attackingContribution = stat.goals * 0.88 + stat.assists * 0.56 + stat.shotsOnTarget * 0.040 + stat.keyPasses * 0.055 + stat.dribblesCompleted * 0.026;
      const isGoalkeeper = stat.position === 'GK';
      const goalkeeperContribution = isGoalkeeper
        ? stat.saves * 0.075 + stat.cleanSheets * 0.20 + (Number(opponentTeamTotals?.xg) - opponentGoals) * 0.24 - stat.goalsConceded * 0.035
        : 0;
      const defensiveCleanSheet = !isGoalkeeper && ['RB', 'RCB', 'LCB', 'LB', 'DM'].includes(stat.position) && opponentGoals === 0 && stat.minutes >= 60 ? 0.12 : 0;
      const failedActions = Math.max(0, stat.shots - stat.shotsOnTarget) * 0.022 + Math.max(0, stat.duels - stat.duelsWon) * 0.006;
      const discipline = stat.yellowCards * 0.20 + stat.redCards * 1.10 + stat.fouls * 0.010;
      const minutesAdjustment = stat.minutes < 30 ? -0.08 : 0;
      stat.rating = roundTo(clamp(6.00 + abilityContribution + resultBonus + passContribution + defensiveContribution + attackingContribution + goalkeeperContribution + defensiveCleanSheet - failedActions - discipline + minutesAdjustment + randomNormal(0, 0.09), 3.5, 10), 1);
      delete stat.matchParticipant;
    });
  }

  function syncTeamTotals(base, playerStats) {
    const sum = key => playerStats.reduce((total, stat) => total + (Number(stat[key]) || 0), 0);
    const passesAttempted = sum('passesAttempted');
    const correctPasses = sum('correctPasses');
    return {
      ...base,
      shots: sum('shots'),
      shotsOnTarget: sum('shotsOnTarget'),
      passesAttempted,
      correctPasses,
      passAccuracy: passesAttempted ? Math.round(correctPasses / passesAttempted * 100) : 0,
      fouls: sum('fouls'),
      yellowCards: sum('yellowCards'),
      redCards: sum('redCards'),
      tackles: sum('tackles'),
      interceptions: sum('interceptions'),
      clearances: sum('clearances'),
      blocks: sum('blocks'),
      saves: sum('saves')
    };
  }

  function openMatchDetail(matchId) {
    const tournament = getActiveTournament();
    if (!tournament) return;
    const match = tournament.rounds.flatMap(round => round.matches).find(item => item.id === matchId);
    if (!match) return;
    if (match.status !== 'completed') return showToast('Simulate this round before opening match statistics.', 'error');

    const home = getClub(match.homeTeamId);
    const away = getClub(match.awayTeamId);
    const homeStats = match.playerStats.filter(stat => stat.teamId === match.homeTeamId).sort((a, b) => Number(b.starter) - Number(a.starter) || b.minutes - a.minutes);
    const awayStats = match.playerStats.filter(stat => stat.teamId === match.awayTeamId).sort((a, b) => Number(b.starter) - Number(a.starter) || b.minutes - a.minutes);
    const teamStatRows = [
      ['xg', 'Expected goals'], ['possession', 'Possession'], ['shots', 'Shots'], ['shotsOnTarget', 'Shots on target'],
      ['correctPasses', 'Accurate passes'], ['passAccuracy', 'Pass accuracy'], ['corners', 'Corners'], ['offsides', 'Offsides'],
      ['fouls', 'Fouls'], ['yellowCards', 'Yellow cards'], ['redCards', 'Red cards'], ['tackles', 'Tackles'],
      ['interceptions', 'Interceptions'], ['clearances', 'Clearances'], ['saves', 'Saves']
    ].map(([key, label]) => {
      const suffix = ['possession', 'passAccuracy'].includes(key) ? '%' : '';
      return `<div class="match-stat-row"><span>${match.teamStats.home[key]}${suffix}</span><span>${label}</span><span>${match.teamStats.away[key]}${suffix}</span></div>`;
    }).join('');

    const eventRows = match.goalEvents.length ? match.goalEvents.map(event => `
      <div class="goal-event">
        <span class="home-event">${event.side === 'home' ? `⚽ ${escapeHtml(event.scorerName)}${event.assistName ? ` <small>(${escapeHtml(event.assistName)})</small>` : ''}` : ''}</span>
        <strong>${event.minute}'</strong>
        <span>${event.side === 'away' ? `⚽ ${escapeHtml(event.scorerName)}${event.assistName ? ` <small>(${escapeHtml(event.assistName)})</small>` : ''}` : ''}</span>
      </div>
    `).join('') : '<p class="muted-note">No goals.</p>';

    openModal(`
      <div class="modal-body">
        <span class="eyebrow">${escapeHtml(tournament.name)} · Round ${match.roundNumber}</span>
        <h2 id="modal-title">Match report</h2>
        <div class="match-detail-score">
          <div class="match-detail-team">${clubBadge(home, 'large')}<strong>${escapeHtml(home.name)}</strong></div>
          <strong class="score">${match.homeGoals} – ${match.awayGoals}</strong>
          <div class="match-detail-team away">${clubBadge(away, 'large')}<strong>${escapeHtml(away.name)}</strong></div>
        </div>
        <div class="goal-events">${eventRows}</div>
        <div class="profile-section"><h3>Team statistics</h3>${teamStatRows}</div>
        <div class="profile-section">
          <h3>Player statistics</h3>
          <div class="match-lineups-grid">
            ${playerMatchTable(home.name, homeStats)}
            ${playerMatchTable(away.name, awayStats)}
          </div>
        </div>
      </div>
    `);
  }

  function playerMatchTable(teamName, stats) {
    return `
      <div>
        <h4>${escapeHtml(teamName)}</h4>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Player</th><th>Min</th><th>Rat</th><th>G</th><th>A</th><th>Sh</th><th>Pass</th><th>Tkl</th><th>Int</th><th>Sv</th></tr></thead>
            <tbody>${stats.map(stat => `<tr>
              <td><strong>${escapeHtml(stat.playerName)}</strong><br><small>${stat.position}${stat.starter ? '' : ' · sub'}</small></td>
              <td>${stat.minutes}</td><td>${stat.rating.toFixed(1)}</td><td>${stat.goals}</td><td>${stat.assists}</td><td>${stat.shotsOnTarget}/${stat.shots}</td>
              <td>${stat.correctPasses}/${stat.passesAttempted}</td><td>${stat.tackles}</td><td>${stat.interceptions}</td><td>${stat.saves}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openTournamentTeamHighlights(teamId) {
    const tournament = getActiveTournament();
    const club = getClub(teamId);
    if (!tournament || !club || !tournament.teamIds.includes(teamId)) return;

    const standing = calculateStandings(tournament).find(row => row.teamId === teamId);
    const records = getTournamentTeamMatchRecords(tournament, teamId);
    const playerAggregates = aggregateTournamentPlayers(tournament, teamId);
    const played = standing?.played || 0;
    const ratingMinimum = minimumRatingAppearances(tournament, teamId);
    const passMinimum = minimumPassAttempts(played);
    const recordStats = [
      ['Position', standing ? calculateStandings(tournament).findIndex(row => row.teamId === teamId) + 1 : '—'],
      ['Points', standing?.points ?? 0], ['Played', played], ['Record', `${standing?.wins || 0}-${standing?.draws || 0}-${standing?.losses || 0}`],
      ['Goals for', standing?.goalsFor ?? 0], ['Goals against', standing?.goalsAgainst ?? 0], ['Goal difference', signed(standing?.goalDifference || 0)], ['Points rate', `${standing?.percentage || 0}%`]
    ];

    const teamStatCards = played ? [
      ['Goals / match', roundTo((standing?.goalsFor || 0) / played, 2)],
      ['Conceded / match', roundTo((standing?.goalsAgainst || 0) / played, 2)],
      ['xG / match', average(records.map(record => Number(record.stats.xg))).toFixed(2)],
      ['Possession', `${average(records.map(record => Number(record.stats.possession))).toFixed(1)}%`],
      ['Shots / match', average(records.map(record => Number(record.stats.shots))).toFixed(1)],
      ['On target / match', average(records.map(record => Number(record.stats.shotsOnTarget))).toFixed(1)],
      ['Pass accuracy', `${teamTournamentPassAccuracy(records).toFixed(1)}%`],
      ['Tackles / match', average(records.map(record => Number(record.stats.tackles))).toFixed(1)]
    ] : [];

    const highlightCards = LEADER_STATS.map(definition => {
      const leader = findTeamStatLeader(playerAggregates, definition, played);
      const value = leader ? formatLeaderValue(leaderValue(leader, definition.key), definition.type) : '—';
      const eligibility = definition.key === 'averageRating'
        ? `Min. ${ratingMinimum} appearance${ratingMinimum === 1 ? '' : 's'}`
        : definition.key === 'passAccuracy'
          ? `Min. ${passMinimum} attempts`
          : '';
      return `
        <article class="team-highlight-card">
          <span>${escapeHtml(definition.label)}</span>
          <strong>${escapeHtml(value)}</strong>
          <div>${leader ? `${escapeHtml(leader.playerName)} <small>${escapeHtml(leader.position)} · ${leader.appearances} app${leader.appearances === 1 ? '' : 's'}</small>` : '<small>No recorded leader</small>'}</div>
          ${eligibility ? `<em>${escapeHtml(eligibility)}</em>` : ''}
        </article>
      `;
    }).join('');

    openModal(`
      <div class="modal-body" data-testid="team-highlights-modal">
        <div class="team-highlight-head">
          ${clubBadge(club, 'large')}
          <div><span class="eyebrow">${escapeHtml(tournament.name)} · Team highlights</span><h2 id="modal-title">${escapeHtml(club.name)}</h2><p class="modal-intro">Tournament record, team averages and the club's leading player in every tracked statistic.</p></div>
        </div>
        <div class="profile-grid">${recordStats.map(([label, value]) => `<div class="profile-stat"><span>${escapeHtml(label)}</span><strong>${escapeHtml(String(value))}</strong></div>`).join('')}</div>
        ${played ? `
          <section class="profile-section"><h3>Team performance</h3><div class="team-performance-grid">${teamStatCards.map(([label, value]) => `<div class="profile-stat"><span>${escapeHtml(label)}</span><strong>${escapeHtml(String(value))}</strong></div>`).join('')}</div></section>
          <section class="profile-section"><h3>Player stat leaders</h3><p class="team-highlight-note">Ratings and passing percentages use minimum samples so a short cameo cannot take over the list.</p><div class="team-highlights-grid">${highlightCards}</div></section>
        ` : '<div class="team-highlights-empty"><strong>No matches played yet</strong><p>Simulate a round to populate team averages and player stat leaders.</p></div>'}
      </div>
    `);
  }

  function getTournamentTeamMatchRecords(tournament, teamId) {
    const records = [];
    tournament.rounds.forEach(round => round.matches.forEach(match => {
      if (match.status !== 'completed' || !match.teamStats) return;
      if (match.homeTeamId === teamId) records.push({ match, stats: match.teamStats.home, opponentTeamId: match.awayTeamId });
      else if (match.awayTeamId === teamId) records.push({ match, stats: match.teamStats.away, opponentTeamId: match.homeTeamId });
    }));
    return records;
  }

  function teamTournamentPassAccuracy(records) {
    const attempted = records.reduce((sum, record) => sum + (Number(record.stats.passesAttempted) || 0), 0);
    const completed = records.reduce((sum, record) => sum + (Number(record.stats.correctPasses) || 0), 0);
    return attempted ? completed / attempted * 100 : 0;
  }

  function minimumRatingAppearances(tournament, teamId = null) {
    const standings = calculateStandings(tournament);
    const played = teamId
      ? standings.find(row => row.teamId === teamId)?.played || 0
      : Math.max(0, ...standings.map(row => row.played));
    return Math.max(1, Math.ceil(played * 0.25));
  }

  function minimumPassAttempts(played) {
    return Math.max(10, played * 5);
  }

  function findTeamStatLeader(aggregates, definition, played) {
    let candidates = aggregates.filter(item => item.appearances > 0);
    if (definition.key === 'averageRating') candidates = candidates.filter(item => item.appearances >= Math.max(1, Math.ceil(played * 0.25)));
    if (definition.key === 'passAccuracy') candidates = candidates.filter(item => item.passesAttempted >= minimumPassAttempts(played));
    if (['saves', 'cleanSheets'].includes(definition.key)) candidates = candidates.filter(item => item.position === 'GK');
    candidates.sort((a, b) => leaderValue(b, definition.key) - leaderValue(a, definition.key) || b.appearances - a.appearances || b.minutes - a.minutes);
    const leader = candidates[0] || null;
    if (leader && definition.type === 'sum' && leaderValue(leader, definition.key) <= 0) return null;
    return leader;
  }

  function renderTournamentLeaders() {
    const tournament = getActiveTournament();
    if (!tournament) return;
    const aggregates = aggregateTournamentPlayers(tournament);
    const definition = LEADER_STATS.find(item => item.key === ui.leaderStat) || LEADER_STATS[0];
    const maximumPlayed = Math.max(0, ...calculateStandings(tournament).map(row => row.played));
    const ratingMinimum = minimumRatingAppearances(tournament);
    const passMinimum = minimumPassAttempts(maximumPlayed);
    const eligible = aggregates.filter(item => {
      if (definition.key === 'averageRating' && item.appearances < ratingMinimum) return false;
      if (definition.key === 'passAccuracy' && item.passesAttempted < passMinimum) return false;
      if (['saves', 'cleanSheets'].includes(definition.key) && item.position !== 'GK') return false;
      return true;
    });
    eligible.sort((a, b) => leaderValue(b, definition.key) - leaderValue(a, definition.key) || b.appearances - a.appearances);
    const top = eligible.slice(0, 50);

    const leader = top[0];
    const totalAppearances = aggregates.reduce((sum, item) => sum + item.appearances, 0);
    dom['leader-summary'].innerHTML = `
      <div class="leader-hero"><span>Leader</span><strong>${leader ? escapeHtml(leader.playerName) : '—'}</strong></div>
      <div class="leader-hero"><span>Best value</span><strong>${leader ? formatLeaderValue(leaderValue(leader, definition.key), definition.type) : '—'}</strong></div>
      <div class="leader-hero"><span>${definition.key === 'averageRating' ? 'Minimum appearances' : definition.key === 'passAccuracy' ? 'Minimum attempts' : 'Players used'}</span><strong>${definition.key === 'averageRating' ? ratingMinimum : definition.key === 'passAccuracy' ? passMinimum : aggregates.length}</strong></div>
      <div class="leader-hero"><span>Total appearances</span><strong>${totalAppearances}</strong></div>
    `;
    dom['leaders-head'].innerHTML = `<tr><th>#</th><th>Player</th><th>Team</th><th>Pos</th><th>Apps</th><th>${escapeHtml(definition.label)}</th><th>Minutes</th></tr>`;
    dom['leaders-body'].innerHTML = top.length ? top.map((item, index) => `
      <tr>
        <td><span class="position-number">${index + 1}</span></td>
        <td><strong>${escapeHtml(item.playerName)}</strong></td>
        <td>${escapeHtml([...item.teamNames].join(' / '))}</td>
        <td><span class="position-chip">${item.position}</span></td>
        <td>${item.appearances}</td>
        <td><strong>${formatLeaderValue(leaderValue(item, definition.key), definition.type)}</strong></td>
        <td>${item.minutes}</td>
      </tr>
    `).join('') : '<tr><td colspan="7" class="empty-row">No matches have been simulated.</td></tr>';
  }

  function populateLeaderStatOptions() {
    dom['leader-stat-selector'].innerHTML = LEADER_STATS.map(stat => `<option value="${stat.key}">${stat.label}</option>`).join('');
    dom['leader-stat-selector'].value = ui.leaderStat;
  }

  function aggregateTournamentPlayers(tournament, teamId = null) {
    const map = new Map();
    tournament.rounds.forEach(round => round.matches.forEach(match => {
      if (match.status !== 'completed') return;
      match.playerStats.forEach(stat => {
        if (teamId && stat.teamId !== teamId) return;
        if (!map.has(stat.playerId)) {
          map.set(stat.playerId, {
            playerId: stat.playerId, playerName: stat.playerName, position: stat.primaryPosition || stat.position,
            teamNames: new Set(), appearances: 0, starts: 0, minutes: 0, ratingTotal: 0, ratingMinutesTotal: 0,
            currentOverallMinutesTotal: 0,
            passesAttempted: 0, correctPasses: 0, goals: 0, assists: 0, shots: 0, shotsOnTarget: 0,
            keyPasses: 0, bigChancesCreated: 0, dribblesCompleted: 0, tackles: 0, interceptions: 0,
            clearances: 0, blocks: 0, duelsWon: 0, saves: 0, cleanSheets: 0, yellowCards: 0, redCards: 0
          });
        }
        const item = map.get(stat.playerId);
        item.playerName = stat.playerName;
        item.position = stat.primaryPosition || stat.position;
        item.teamNames.add(stat.teamName);
        item.appearances += stat.minutes > 0 ? 1 : 0;
        item.starts += stat.starter ? 1 : 0;
        item.minutes += stat.minutes;
        item.ratingTotal += stat.rating;
        item.ratingMinutesTotal += stat.rating * stat.minutes;
        item.currentOverallMinutesTotal += (Number(stat.currentOverallAtMatch) || 0) * stat.minutes;
        ['passesAttempted','correctPasses','goals','assists','shots','shotsOnTarget','keyPasses','bigChancesCreated','dribblesCompleted','tackles','interceptions','clearances','blocks','duelsWon','saves','cleanSheets','yellowCards','redCards'].forEach(key => { item[key] += Number(stat[key]) || 0; });
      });
    }));
    return [...map.values()].map(item => ({
      ...item,
      averageRating: item.minutes ? item.ratingMinutesTotal / item.minutes : 0,
      averageCurrentOverall: item.minutes ? item.currentOverallMinutesTotal / item.minutes : 0,
      passAccuracy: item.passesAttempted ? item.correctPasses / item.passesAttempted * 100 : 0
    }));
  }

  function getPlayerTournamentSummaries(playerId) {
    return state.tournaments.map(tournament => {
      const aggregate = aggregateTournamentPlayers(tournament).find(item => item.playerId === playerId);
      return aggregate ? { ...aggregate, tournamentId: tournament.id, tournamentName: tournament.name } : null;
    }).filter(Boolean);
  }

  function leaderValue(item, key) {
    return Number(item[key]) || 0;
  }

  function formatLeaderValue(value, type) {
    if (type === 'decimal') return Number(value).toFixed(2);
    if (type === 'percent') return `${Number(value).toFixed(1)}%`;
    return Math.round(Number(value)).toLocaleString();
  }

  function deleteActiveTournament() {
    const tournament = getActiveTournament();
    if (!tournament) return;
    if (!window.confirm(`Delete ${tournament.name} and all of its match statistics?`)) return;
    state.tournaments = state.tournaments.filter(item => item.id !== tournament.id);
    ui.selectedTournamentId = state.tournaments[0]?.id || null;
    state.activeTournamentId = ui.selectedTournamentId;
    touchState();
    renderAll();
    showToast('Tournament deleted.', 'success');
  }

  function renderDataPage() {
    if (!state) return;
    const players = allCurrentPlayers();
    const completedMatches = state.tournaments.flatMap(t => t.rounds).flatMap(r => r.matches).filter(m => m.status === 'completed').length;
    const statRecords = state.tournaments.flatMap(t => t.rounds).flatMap(r => r.matches).reduce((sum, match) => sum + (match.playerStats?.length || 0), 0);
    dom['data-dashboard'].innerHTML = [
      ['Clubs', state.clubs.length],
      ['Current players', players.length],
      ['Tournaments', state.tournaments.length],
      ['Matches played', completedMatches],
      ['Player match records', statRecords.toLocaleString()]
    ].map(([label, value]) => `<div class="data-metric card"><span>${label}</span><strong>${value}</strong></div>`).join('');
  }

  function renderDevelopmentCurve() {
    dom['development-curve'].innerHTML = Object.entries(DEVELOPMENT_CURVE).filter(([age]) => Number(age) <= 20).map(([age, factor]) => `<div class="curve-bar" style="height:${Math.round(factor * 100)}%" title="Age ${age}: ${Math.round(factor * 100)}% of the distance from 35 overall to potential"><span>${age}</span></div>`).join('');
  }

  async function handleImportFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const imported = normalizeImportedData(parsed, true);
      if (!window.confirm(`Replace the current app data with ${file.name}? Export the current save first if you need a backup.`)) return;
      state = imported;
      ui.selectedClubId = state.clubs[0]?.id || null;
      ui.selectedTournamentId = state.activeTournamentId || state.tournaments[0]?.id || null;
      ui.selectedSquad = 'U20';
      ui.selectedRound = getActiveTournament()?.currentRound || 1;
      touchState();
      renderAll();
      showToast('JSON imported successfully.', 'success');
    } catch (error) {
      console.error(error);
      showToast(`Import failed: ${error.message}`, 'error');
    }
  }

  function exportState() {
    state.updatedAt = new Date().toISOString();
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `academy-simulator-complete-save-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast('Complete save exported.', 'success');
  }

  function resetBundledData() {
    if (!window.confirm('Erase every edit, transfer and tournament, then restore the bundled database?')) return;
    state = createFreshState(window.YOUTH_DB_SEED);
    ui.selectedClubId = state.clubs[0]?.id || null;
    ui.selectedTournamentId = null;
    ui.selectedRound = 1;
    ui.selectedSquad = 'U20';
    touchState();
    renderAll();
    showToast('Bundled database restored.', 'success');
  }

  function touchState() {
    state.updatedAt = new Date().toISOString();
    persistState();
  }

  function persistState() {
    clearTimeout(persistTimer);
    persistTimer = setTimeout(async () => {
      try {
        const db = await openDatabase();
        if (db) {
          await new Promise((resolve, reject) => {
            const tx = db.transaction(STORAGE_STORE, 'readwrite');
            tx.objectStore(STORAGE_STORE).put(clone(state), STORAGE_KEY);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          });
        } else {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        }
      } catch (error) {
        console.warn('IndexedDB autosave failed:', error);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (fallbackError) {
          console.warn('LocalStorage autosave also failed:', fallbackError);
          if (!storageWarningShown) {
            storageWarningShown = true;
            showToast('Autosave could not write to browser storage. Export a save to preserve changes.', 'error');
          }
        }
      }
    }, 120);
  }

  async function loadPersistedState() {
    try {
      const db = await openDatabase();
      if (db) {
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(STORAGE_STORE, 'readonly');
          const request = tx.objectStore(STORAGE_STORE).get(STORAGE_KEY);
          request.onsuccess = () => resolve(request.result || null);
          request.onerror = () => reject(request.error);
        });
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      console.warn('Could not read IndexedDB state:', error);
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (fallbackError) {
        console.warn('Could not read localStorage state:', fallbackError);
        return null;
      }
    }
  }

  function openDatabase() {
    if (!('indexedDB' in window)) return Promise.resolve(null);
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(STORAGE_DB, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORAGE_STORE)) db.createObjectStore(STORAGE_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return dbPromise;
  }

  function openModal(html) {
    dom['modal-content'].innerHTML = html;
    dom['modal-backdrop'].classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    dom['modal-backdrop'].classList.add('hidden');
    dom['modal-content'].innerHTML = '';
    document.body.style.overflow = '';
  }

  function showToast(message, type = '') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    dom['toast-region'].appendChild(toast);
    setTimeout(() => toast.remove(), 4200);
  }

  function getClub(id) {
    return state.clubs.find(club => club.id === id) || null;
  }

  function allCurrentPlayers() {
    return state.clubs.flatMap(club => [...club.squads.U20.players, ...club.squads.U15.players, ...club.nonYouthPlayers]);
  }

  function getPlaystyleTaxonomy() {
    const fromMetadata = state.sourceMetadata?.playstyle_taxonomy;
    if (Array.isArray(fromMetadata) && fromMetadata.length) return fromMetadata;
    return [...new Set(allCurrentPlayers().flatMap(player => player.playstyles || []))].sort();
  }

  function getQualityTaxonomy() {
    const fromMetadata = state.sourceMetadata?.quality_taxonomy;
    if (Array.isArray(fromMetadata) && fromMetadata.length) return fromMetadata;
    return [...new Set(allCurrentPlayers().flatMap(player => player.qualities || []))].sort();
  }

  function generatePlayerId(name) {
    let id = `player_${hashString(`${name}|${Date.now()}|${Math.random()}`)}`;
    const existing = new Set(allCurrentPlayers().map(player => player.id));
    while (existing.has(id)) id = `${id}_${Math.random().toString(36).slice(2, 6)}`;
    return id;
  }

  function clubBadge(club, size = '') {
    if (!club) return '<span class="club-badge tiny">?</span>';
    return `<span class="club-badge ${size}" style="--badge:${clubColor(club.name)}">${initials(club.name)}</span>`;
  }

  function clubColor(name) {
    const hue = Math.abs(hashNumber(name)) % 360;
    return `hsl(${hue} 66% 39%)`;
  }

  function ratingColor(overall) {
    if (overall >= 85) return '#7b3fbd';
    if (overall >= 75) return '#c39314';
    if (overall >= 65) return '#6f7b8f';
    return '#9a633b';
  }

  function renderTags(tags, limit = 3) {
    if (!Array.isArray(tags) || !tags.length) return '';
    const visible = tags.slice(0, limit);
    const extra = tags.length - visible.length;
    return `${visible.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}${extra > 0 ? `<span class="tag">+${extra}</span>` : ''}`;
  }

  function average(numbers) {
    const valid = numbers.filter(number => Number.isFinite(number));
    return valid.length ? valid.reduce((sum, number) => sum + number, 0) / valid.length : 0;
  }

  function weightedChoice(items, weightFn) {
    if (!items.length) return null;
    const weights = items.map(item => Math.max(0, Number(weightFn(item)) || 0));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    if (total <= 0) return items[randomInt(0, items.length - 1)];
    let roll = Math.random() * total;
    for (let i = 0; i < items.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function poisson(lambda) {
    const limit = Math.exp(-lambda);
    let product = 1;
    let count = 0;
    do { count += 1; product *= Math.random(); } while (product > limit && count < 20);
    return count - 1;
  }

  function randomNormal(mean = 0, standardDeviation = 1) {
    let u = 0;
    let v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return mean + Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * standardDeviation;
  }

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(array) {
    for (let i = array.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function roundTo(value, decimals) {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
  }

  function signed(value) {
    return value > 0 ? `+${value}` : String(value);
  }

  function capitalize(value) {
    const text = String(value || '');
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function initials(name) {
    const words = String(name || '?').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '?';
    return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[words.length - 1][0]).toUpperCase();
  }

  function slugify(value) {
    return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  }

  function hashString(value) {
    return Math.abs(hashNumber(value)).toString(36);
  }

  function hashNumber(value) {
    let hash = 0;
    const text = String(value);
    for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
    return hash;
  }

  function uniqueStrings(value) {
    return Array.isArray(value) ? [...new Set(value.map(String).filter(Boolean))] : [];
  }

  function clone(value) {
    return typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value));
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]));
  }
})();
