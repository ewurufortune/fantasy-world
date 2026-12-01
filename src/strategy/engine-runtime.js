// @ts-nocheck
// Generated simulation only. No Civic UI, DOM, WebView or runtime eval.
const structuredClone=value=>JSON.parse(JSON.stringify(value));
const modules={"engine.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
Object.defineProperty(exports, "ARTIST_BOOSTS", {
  enumerable: true,
  get: function () {
    return _artistChart.ARTIST_BOOSTS;
  }
});
Object.defineProperty(exports, "BRAND_BATCHES", {
  enumerable: true,
  get: function () {
    return _brands.BRAND_BATCHES;
  }
});
Object.defineProperty(exports, "BRAND_TYPES", {
  enumerable: true,
  get: function () {
    return _brands.BRAND_TYPES;
  }
});
Object.defineProperty(exports, "MAX_ACTIVE_COLLECTIONS", {
  enumerable: true,
  get: function () {
    return _brands.MAX_ACTIVE_COLLECTIONS;
  }
});
Object.defineProperty(exports, "MUSIC_RULES", {
  enumerable: true,
  get: function () {
    return _music.MUSIC_RULES;
  }
});
Object.defineProperty(exports, "PLAYER_BACKGROUNDS", {
  enumerable: true,
  get: function () {
    return _backgrounds.PLAYER_BACKGROUNDS;
  }
});
Object.defineProperty(exports, "PRODUCTION_BUDGETS", {
  enumerable: true,
  get: function () {
    return _production.PRODUCTION_BUDGETS;
  }
});
Object.defineProperty(exports, "PROMOTION_RESOURCES", {
  enumerable: true,
  get: function () {
    return _music.PROMOTION_RESOURCES;
  }
});
exports.SAVE_HISTORY = exports.RUNNING_COSTS = void 0;
Object.defineProperty(exports, "STRATEGY_BOOSTS", {
  enumerable: true,
  get: function () {
    return _premium.STRATEGY_BOOSTS;
  }
});
Object.defineProperty(exports, "TOUR_MERCH", {
  enumerable: true,
  get: function () {
    return _performances.TOUR_MERCH;
  }
});
Object.defineProperty(exports, "TOUR_PRICES", {
  enumerable: true,
  get: function () {
    return _performances.TOUR_PRICES;
  }
});
Object.defineProperty(exports, "TOUR_PRODUCTION", {
  enumerable: true,
  get: function () {
    return _performances.TOUR_PRODUCTION;
  }
});
Object.defineProperty(exports, "TOUR_VENUES", {
  enumerable: true,
  get: function () {
    return _performances.TOUR_VENUES;
  }
});
Object.defineProperty(exports, "activeCollectionCount", {
  enumerable: true,
  get: function () {
    return _brands.activeCollectionCount;
  }
});
Object.defineProperty(exports, "activeCollectionTotal", {
  enumerable: true,
  get: function () {
    return _brands.activeCollectionTotal;
  }
});
Object.defineProperty(exports, "activeTours", {
  enumerable: true,
  get: function () {
    return _performances.activeTours;
  }
});
exports.advance = advance;
Object.defineProperty(exports, "artistMomentum", {
  enumerable: true,
  get: function () {
    return _artistChart.artistMomentum;
  }
});
Object.defineProperty(exports, "audienceGroups", {
  enumerable: true,
  get: function () {
    return _audience.audienceGroups;
  }
});
Object.defineProperty(exports, "audienceSupport", {
  enumerable: true,
  get: function () {
    return _audience.audienceSupport;
  }
});
exports.availableTactics = void 0;
Object.defineProperty(exports, "backingBenefit", {
  enumerable: true,
  get: function () {
    return _projectBacking.backingBenefit;
  }
});
Object.defineProperty(exports, "backingForecast", {
  enumerable: true,
  get: function () {
    return _projectBacking.backingForecast;
  }
});
Object.defineProperty(exports, "backingOptions", {
  enumerable: true,
  get: function () {
    return _projectBacking.backingOptions;
  }
});
Object.defineProperty(exports, "bookTour", {
  enumerable: true,
  get: function () {
    return _performances.bookTour;
  }
});
Object.defineProperty(exports, "brandDesignPricing", {
  enumerable: true,
  get: function () {
    return _brands.brandDesignPricing;
  }
});
exports.campaignSummary = campaignSummary;
exports.cancelAction = cancelAction;
Object.defineProperty(exports, "cancelCollection", {
  enumerable: true,
  get: function () {
    return _brands.cancelCollection;
  }
});
Object.defineProperty(exports, "cancelProduction", {
  enumerable: true,
  get: function () {
    return _production.cancelProduction;
  }
});
Object.defineProperty(exports, "cancelPromotion", {
  enumerable: true,
  get: function () {
    return _music.cancelPromotion;
  }
});
Object.defineProperty(exports, "cancelTour", {
  enumerable: true,
  get: function () {
    return _performances.cancelTour;
  }
});
exports.clamp = exports.character = void 0;
Object.defineProperty(exports, "collectionForecast", {
  enumerable: true,
  get: function () {
    return _brands.collectionForecast;
  }
});
exports.compactSave = compactSave;
Object.defineProperty(exports, "createBrand", {
  enumerable: true,
  get: function () {
    return _brands.createBrand;
  }
});
exports.createGame = createGame;
exports.exportReport = exportReport;
Object.defineProperty(exports, "featuredArtistOptions", {
  enumerable: true,
  get: function () {
    return _featuredArtists.featuredArtistOptions;
  }
});
exports.finishActionNow = finishActionNow;
exports.forecast = forecast;
exports.group = void 0;
exports.importGame = importGame;
Object.defineProperty(exports, "isAudience", {
  enumerable: true,
  get: function () {
    return _audience.isAudience;
  }
});
Object.defineProperty(exports, "launchCollection", {
  enumerable: true,
  get: function () {
    return _brands.launchCollection;
  }
});
exports.leadershipPressure = leadershipPressure;
Object.defineProperty(exports, "memberOf", {
  enumerable: true,
  get: function () {
    return _membership.memberOf;
  }
});
exports.metrics = metrics;
exports.objectiveRequirements = objectiveRequirements;
Object.defineProperty(exports, "performanceDate", {
  enumerable: true,
  get: function () {
    return _performances.performanceDate;
  }
});
Object.defineProperty(exports, "preparationRules", {
  enumerable: true,
  get: function () {
    return _preparation.preparationRules;
  }
});
Object.defineProperty(exports, "productionForecast", {
  enumerable: true,
  get: function () {
    return _production.productionForecast;
  }
});
Object.defineProperty(exports, "projectRequirements", {
  enumerable: true,
  get: function () {
    return _projectRequirements.projectRequirements;
  }
});
Object.defineProperty(exports, "promoteMusic", {
  enumerable: true,
  get: function () {
    return _music.promoteMusic;
  }
});
Object.defineProperty(exports, "promotionBoost", {
  enumerable: true,
  get: function () {
    return _music.promotionBoost;
  }
});
Object.defineProperty(exports, "promotionForecast", {
  enumerable: true,
  get: function () {
    return _music.promotionForecast;
  }
});
Object.defineProperty(exports, "promotionOptions", {
  enumerable: true,
  get: function () {
    return _music.promotionOptions;
  }
});
exports.queueAction = queueAction;
Object.defineProperty(exports, "recordReview", {
  enumerable: true,
  get: function () {
    return _projectRequirements.recordReview;
  }
});
Object.defineProperty(exports, "recruitmentRepeatPenalty", {
  enumerable: true,
  get: function () {
    return _preparation.recruitmentRepeatPenalty;
  }
});
exports.runningCosts = runningCosts;
Object.defineProperty(exports, "setPlayMode", {
  enumerable: true,
  get: function () {
    return _playMode.setPlayMode;
  }
});
Object.defineProperty(exports, "setPlayerIdentity", {
  enumerable: true,
  get: function () {
    return _backgrounds.setPlayerIdentity;
  }
});
Object.defineProperty(exports, "showReview", {
  enumerable: true,
  get: function () {
    return _projectRequirements.showReview;
  }
});
Object.defineProperty(exports, "stageProduction", {
  enumerable: true,
  get: function () {
    return _performances.stageProduction;
  }
});
Object.defineProperty(exports, "startProduction", {
  enumerable: true,
  get: function () {
    return _production.startProduction;
  }
});
Object.defineProperty(exports, "support", {
  enumerable: true,
  get: function () {
    return _rules.overallSupport;
  }
});
exports.tactic = void 0;
exports.targets = targets;
Object.defineProperty(exports, "tourBookingBlocker", {
  enumerable: true,
  get: function () {
    return _performances.tourBookingBlocker;
  }
});
Object.defineProperty(exports, "tourForecast", {
  enumerable: true,
  get: function () {
    return _performances.tourForecast;
  }
});
Object.defineProperty(exports, "trackCredit", {
  enumerable: true,
  get: function () {
    return _featuredArtists.trackCredit;
  }
});
exports.validateAction = validateAction;
var _playMode = require("./play-mode.js");
var _luxuryBonuses = require("./luxury-bonuses.js");
var _premium = require("./premium.js");
var _resourceBalance = require("./resource-balance.js");
var _connectionIncome = require("./connection-income.js");
var _artistChart = require("./artist-chart.js");
var _publicProfile = require("./public-profile.js");
var _atmosphere = require("./atmosphere.js");
var _projectBacking = require("./project-backing.js");
var _brands = require("./brands.js");
var _membership = require("./membership.js");
var _preparation = require("./preparation.js");
var _projectRequirements = require("./project-requirements.js");
var _backgrounds = require("./backgrounds.js");
var _featuredArtists = require("./featured-artists.js");
var _performances = require("./performances.js");
var _production = require("./production.js");
var _music = require("./music.js");
var _audience = require("./audience.js");
var _industryRoster = require("./industry-roster.js");
var _balance = require("./balance.js");
var _simulation = require("./simulation.js");
var _recognition = require("./recognition.js");
var _annual = require("./annual.js");
var _tacticsExtra = require("./tactics-extra.js");
var _rules = require("./rules.js");
var _data = require("./data.js");
const availableTactics = s => (0, _playMode.tacticsForMode)(s, _data.TACTICS);
exports.availableTactics = availableTactics;
const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, n));
exports.clamp = clamp;
const group = (s, id) => s.groups.find(g => g.id === id);
exports.group = group;
const character = (s, id) => s.characters.find(c => c.id === id);
exports.character = character;
const tactic = id => _data.TACTICS.find(t => t.id === id) || _tacticsExtra.EXTRA_TACTICS.find(t => t.id === id);
exports.tactic = tactic;
function metrics(s) {
  const allies = s.groups.filter(g => g.side === 'movement');
  return {
    funds: s.funds,
    people: (0, _premium.crewPeople)(s),
    committed: (0, _projectBacking.brandPeople)(s) + (0, _performances.tourPeople)(s) + s.actions.reduce((a, t) => a + t.people, 0) + (s.music?.pending || []).reduce((n, p) => n + p.people, 0) + (s.music?.productions || []).reduce((n, p) => n + p.people, 0),
    income: allies.reduce((a, g) => a + g.income * (g.disruption ? 0.5 : 1), 0),
    base: s.groups.filter(g => g.side === 'regime').reduce((a, g) => a + g.base, 0),
    public: (0, _audience.audienceSupport)(s),
    ...(!s.annual ? {
      unemployment: s.districts.reduce((a, d) => a + d.unemployment * d.population, 0) / s.districts.reduce((a, d) => a + d.population, 0)
    } : {}),
    ...(!s.annual ? {
      inflation: s.inflation,
      security: s.security
    } : {})
  };
}
function createGame(seed = 418, options = {}) {
  const s = {
    rosterVersion: _data.SCENARIO.annual && _data.INDUSTRY ? _industryRoster.INDUSTRY_ROSTER_VERSION : 0,
    annual: !!_data.SCENARIO.annual,
    annualResults: [],
    milestoneYear: 1,
    version: 1,
    rulesRevision: 1,
    revision: _data.INDUSTRY ? 2 : 1,
    scenario: _data.SCENARIO.id,
    seed,
    rng: seed || 1,
    day: 0,
    status: 'active',
    funds: 130,
    security: 30,
    message: 0,
    inflation: 4,
    groups: structuredClone(_data.GROUPS),
    characters: structuredClone(_data.CHARACTERS),
    districts: structuredClone(_data.DISTRICTS),
    actions: [],
    log: [],
    history: [],
    objectives: {},
    repeats: {},
    nextId: 1,
    boosts: (0, _premium.chosenBoosts)(options.boosts)
  };
  (0, _simulation.initializeSystems)(s);
  (0, _balance.applyAnnualBalance)(s, _data.GROUPS, _data.CHARACTERS);
  if (options.background) (0, _backgrounds.applyPlayerBackground)(s, options.background, options.name, options);
  (0, _resourceBalance.applyResourceBalance)(s);
  s.weekStartFunds = s.funds;
  (0, _music.initializeMusic)(s);
  (0, _publicProfile.syncPublicProfile)(s, _data.OBJECTIVES);
  log(s, 'briefing', 'Your campaign begins', _data.SCENARIO.briefing);
  (0, _playMode.setPlayMode)(s, options.playMode || 'complex');
  record(s);
  return s;
}
function random(s) {
  s.rng = Math.imul(1664525, s.rng) + 1013904223 >>> 0;
  return s.rng / 4294967296;
}
function log(s, type, title, detail, extra = {}) {
  s.log.push({
    id: s.nextId++,
    day: s.day,
    type,
    title: (0, _data.wording)(title),
    detail: (0, _data.wording)(detail),
    ...extra
  });
}
function record(s) {
  s.history.push({
    day: s.day,
    ...metrics(s),
    objectives: Object.keys(s.objectives).length
  });
}
function targets(s, id) {
  const t = tactic(id);
  if (t?.targets === 'people') return s.characters.filter(c => !['removed', 'dead'].includes(c.status) && (id !== 'recruit' || c.side !== 'movement') && (id !== 'recruit' || c.id !== 'mayor'));
  return s.groups.filter(g => t?.targets === 'allies' ? g.side === 'movement' : t?.targets === 'opposition' ? g.side === 'regime' : t?.targets === 'facilities' ? (s.facilities || []).some(f => f.group === g.id) : t?.targets === 'economic' ? s.annual ? !(0, _audience.isAudience)(g) && g.income > 0 : ['factory', 'retail'].includes(g.id) : true);
}
function forecast(s, request) {
  request = (0, _simulation.preparePolicyRequest)(s, request);
  const t = tactic(request.tactic),
    c = character(s, request.coordinator),
    person = t?.targets === 'people' ? character(s, request.target) : null,
    g = person ? group(s, person.group) : group(s, request.target);
  if (!t || !c || !g) return {
    chance: 0,
    days: 0,
    factors: [],
    error: 'Choose an action, coordinator and target.'
  };
  const prepRules = (0, _preparation.preparationRules)(t),
    extraPrep = Math.max(0, Math.min(prepRules.maxExtra, Number(request.extraPreparation) || 0));
  const factors = [['Base chance', s.annual ? _balance.ANNUAL_BALANCE.baseChance : 62], ['Relevant competencies', (t.competencies || _rules.tacticCompetencies[t.id] || []).filter(x => [...c.skills, ...c.qualities].includes(x)).length * (s.annual ? _balance.ANNUAL_BALANCE.competencyBonus : 8)], ['Coordinator’s group training (leader only)', (0, _rules.trainingContribution)(s, c, t.id, t.training) * 4], ['Extra preparation', extraPrep * 2], ['Credibility', Math.round((c.influence - 50) / 5)], ['Local support', Math.round(((0, _rules.overallSupport)(g, 'movement') - 40) / 7)], ['Fear', -Math.round(g.fear / 12)], ['Communications efficiency', s.alliances.movement.efficiency - 3], ...(0, _simulation.extraForecast)(s, c, g, t, request)];
  if (['press', 'protest', 'petition'].includes(t.id)) factors.push(['Prepared message', s.message * 4]);
  if (['strike', 'noncooperation'].includes(t.id)) factors.push(['Weak local backing', (0, _rules.overallSupport)(g, 'movement') < 45 ? -22 : 0]);
  if (t.id === 'recruit') factors.push(['Existing allegiance', person.side === 'regime' ? -12 : 2]);
  if (!s.annual && t.id === 'strike') factors.push(['Unemployment and willingness to act', Math.round((s.districts.find(d => d.id === g.district).unemployment - 12) / 3)]);
  if (!s.annual && t.id === 'leave') factors.push(['Border restrictions', -(10 - s.statusQuo.borders) * 2]);
  const facility = (s.facilities || []).find(f => f.group === g.id);
  if (['occupy', 'overload', 'lockout'].includes(t.id) && facility?.protectedUntil > s.day) factors.push(['Facility protection', -18]);
  if ((0, _premium.boostOn)(s, 'odds') && !['rest', 'communications', 'message'].includes(t.id)) factors.push(['Boost', _premium.PREMIUM_BENEFITS.successBonus]);
  const luxury = (0, _luxuryBonuses.luxuryBonuses)(s, t.id);
  if (luxury.chance) factors.push(['Your collection', luxury.chance]);
  let chance = ['rest', 'communications', 'message'].includes(t.id) ? 100 : clamp(factors.reduce((a, f) => a + f[1], 0), 18, 96);
  const persuasion = (0, _simulation.persuasionDays)(s, c),
    scheduled = request.startAfter || 0,
    travel = c.location === g.id ? 0 : (c.location === 'abroad' ? 4 : 1) + (s.checkpointsUntil > s.day ? 2 : 0) + ((s.facilities || []).some(f => f.disruptedUntil > s.day) ? 1 : 0),
    prepare = t.id === 'recruit' ? (0, _premium.recruitmentWork)(s, prepRules.base + extraPrep) : prepRules.base + extraPrep,
    execute = t.id === 'recruit' ? Math.max(1, (0, _premium.recruitmentWork)(s, Math.max(1, t.days - Math.ceil(t.days * .25) - Math.floor(s.alliances.movement.efficiency / 4))) - (luxury.days || 0)) : Math.max(1, t.days - Math.ceil(t.days * .25) - Math.floor(s.alliances.movement.efficiency / 4)),
    days = Math.max(scheduled, persuasion) + prepare + travel + execute;
  const scale = request.scale === 'large' ? 1.5 : 1,
    cost = Math.ceil((t.cost * scale * (s.annual ? 1 : 1 + s.inflation / 100) + extraPrep * Math.max(1, t.cost * .02)) * (s.annual ? _balance.ANNUAL_BALANCE.costMultiplier : 1) * (1 - (luxury.discount || 0))),
    people = Math.max(t.people ? 1 : 0, Math.ceil(t.people * scale) - (luxury.people || 0));
  const unpenalizedChanceScore = factors.reduce((sum, f) => sum + f[1], 0),
    repeatPenalty = t.id === 'recruit' ? (0, _preparation.recruitmentRepeatPenalty)(s, request.target, s.day + days, true) : 0;
  if (t.id === 'recruit') {
    factors.push(['Recent recruitment attempt', -repeatPenalty]);
    chance = clamp(unpenalizedChanceScore - repeatPenalty, 18, 96);
  }
  return {
    luxury,
    luxuryBenefits: (0, _luxuryBonuses.luxuryBonusText)(t.id, luxury),
    chance,
    unpenalizedChanceScore,
    repeatPenalty,
    preparation: prepRules,
    days,
    persuasion,
    scheduled,
    prepare,
    travel,
    execute,
    cost,
    people,
    factors: s.annual ? factors.filter(([label]) => !['Coordinator’s group training (leader only)', 'Communications efficiency', 'Prepared message'].includes(label)) : factors,
    g,
    illegal: (0, _simulation.legalRisk)(s, t.id)
  };
}
function validateAction(s, r) {
  if (!availableTactics(s).some(t => t.id === r.tactic)) return 'This tactic is not available in this campaign.';
  r = (0, _simulation.preparePolicyRequest)(s, r);
  const t = tactic(r.tactic),
    c = character(s, r.coordinator);
  if (s.status !== 'active') return 'This campaign has ended. Start a new one to plan actions.';
  if (!t || !c) return 'Choose a tactic and a coordinator.';
  if (t.targets === 'people' && r.target === c.id) return 'Choose another person as the target.';
  if (c.side !== 'movement' || !(c.status === 'available' || c.status === 'exiled' && ['fundraise', 'website', 'letter', 'travel'].includes(t.id) || c.status === 'house_arrest' && ['website', 'letter'].includes(t.id) || ['imprisoned', 'detained'].includes(c.status) && t.id === 'hunger')) return 'That coordinator is not available.';
  if (!targets(s, t.id).some(g => g.id === r.target)) return 'Choose a valid target.';
  const f = forecast(s, r);
  if (r.startAfter !== undefined && (!Number.isInteger(r.startAfter) || r.startAfter < 0 || r.startAfter > 90)) return 'Schedule 0–90 whole days ahead.';
  if (r.scale !== undefined && !['normal', 'large'].includes(r.scale)) return 'Choose a valid resource commitment.';
  const extra = (0, _tacticsExtra.extraValidation)(s, r, t, c, f.g);
  if (extra) return extra;
  if (s.funds < f.cost) return `Need ${f.cost - s.funds} more funds.`;
  if (r.extraPreparation !== undefined && (!Number.isInteger(r.extraPreparation) || r.extraPreparation < 0 || r.extraPreparation > (0, _preparation.preparationRules)(t).maxExtra)) return (0, _preparation.preparationRules)(t).maxExtra === 0 ? 'This tactic does not allow preparation.' : `Extra preparation must be 0–${(0, _preparation.preparationRules)(t).maxExtra} whole days (${(0, _preparation.preparationRules)(t).maxTotal} total maximum).`;
  if (t.id === 'communications' && r.communication !== undefined && !['security', 'efficiency'].includes(r.communication)) return 'Choose security or efficiency.';
  if (t.id === 'train' && !_rules.TRAINING_TYPES.includes(r.trainingType)) return 'Choose a group training area.';
  const m = metrics(s);
  if (m.people - m.committed < f.people) return `Need ${f.people - (m.people - m.committed)} more available crew.`;
  if (!_data.OBJECTIVES.some(o => o.id === r.objective)) return 'Choose a demand.';
  return null;
}
function queueAction(s, r) {
  r = (0, _simulation.preparePolicyRequest)(s, r);
  const error = validateAction(s, r);
  if (error) return {
    error
  };
  const t = tactic(r.tactic),
    c = character(s, r.coordinator),
    f = forecast(s, r);
  const a = {
    ...r,
    id: s.nextId++,
    start: s.day,
    end: s.day + f.days,
    days: f.days,
    prepare: f.prepare,
    travel: f.travel,
    people: f.people,
    cost: f.cost,
    chance: f.chance,
    unpenalizedChanceScore: f.unpenalizedChanceScore,
    repeatPenalty: f.repeatPenalty,
    persuasion: f.persuasion,
    scheduled: f.scheduled,
    luxury: {
      ...f.luxury
    },
    priorStatus: c.status,
    priorUntil: c.until,
    illegal: f.illegal
  };
  s.funds -= f.cost;
  (0, _simulation.dispatchEffects)(s, c, t);
  c.status = 'busy';
  c.until = a.end;
  s.actions.push(a);
  log(s, 'planned', `${c.name}: ${t.name}`, `${f.g.name} • ${f.days} days • ${f.cost} funds • ${f.chance}% estimated chance.`, {
    action: {
      ...a
    }
  });
  return {
    action: a
  };
}
function cancelAction(s, id) {
  const a = s.actions.find(a => a.id === id);
  if (!a) return;
  const c = character(s, a.coordinator);
  if (c.status === 'busy') {
    c.status = a.priorStatus || 'available';
    c.until = a.priorUntil || 0;
  }
  ;
  s.actions = s.actions.filter(x => x.id !== id);
  log(s, 'movement', 'Action recalled', `${c.name} returns. Crew are available again; spent funds are not refunded.`);
}
// Rewarded ad: resolve a running tactic today instead of waiting out its remaining days.
function finishActionNow(s, id) {
  const a = s.actions.find(a => a.id === id);
  if (!a || a.end <= s.day) return false;
  s.actions = s.actions.filter(x => x.id !== id);
  a.end = s.day;
  complete(s, a);
  affiliations(s);
  objectives(s);
  return true;
}
function add(o, k, n) {
  o[k] = clamp(o[k] + n);
}
function complete(s, a) {
  const t = tactic(a.tactic),
    c = character(s, a.coordinator),
    target = t.targets === 'people' ? character(s, a.target) : null,
    g = group(s, target ? target.group : a.target),
    before = metrics(s),
    roll = Math.floor(random(s) * 100);
  if (c.side !== 'movement') {
    if (c.status === 'busy') c.status = 'available';
    log(s, 'movement', `Canceled: ${t.name}`, `${c.name} no longer supports the movement; the assignment cannot continue.`, {
      action: a,
      success: false
    });
    return;
  }
  c.status = ['exiled', 'house_arrest', 'imprisoned', 'detained'].includes(a.priorStatus) ? a.priorStatus : 'available';
  if (c.status !== 'exiled') c.location = g.id;
  c.until = a.priorUntil || 0;
  if (t.id === 'recruit' && a.unpenalizedChanceScore !== undefined) {
    a.repeatPenalty = (0, _preparation.recruitmentRepeatPenalty)(s, a.target);
    a.chance = clamp(a.unpenalizedChanceScore - a.repeatPenalty, 18, 96);
  }
  const success = roll < a.chance;
  let detail = '';
  if (success) {
    const extra = (0, _tacticsExtra.completeExtra)(s, a, c, g, target);
    if (extra !== null) detail = extra;else switch (t.id) {
      case 'meet':
        {
          const key = 'meet:' + g.id,
            n = s.repeats[key] || 0,
            gain = Math.max(6, 18 - n * 4);
          s.repeats[key] = n + 1;
          add(g.movement, 'legitimacy', gain);
          add(g.movement, 'ideology', 3);
          add(g.regime, 'legitimacy', -6);
          detail = `Movement legitimacy +${gain}. Repeated meetings have diminishing returns; economic ties remain.`;
          break;
        }
      case 'fundraise':
        {
          const k = 'fundraise:' + g.id,
            n = s.repeats[k] || 0,
            value = Math.round(Math.max(24, 66 - n * 8) * (1 + (a.luxury?.payout || 0)));
          s.funds += value;
          s.repeats[k] = n + 1;
          detail = `Supporters contribute ${value} funds.`;
          break;
        }
      case 'train':
        if (!s.annual) g.training[a.trainingType] = Math.min(3, g.training[a.trainingType] + 1);
        add(g, 'enthusiasm', 8);
        detail = s.annual ? `${g.name}: skill training completed.` : `${g.name}: ${a.trainingType} group readiness: ${(0, _rules.trainingLabel)(g.training[a.trainingType])}.`;
        break;
      case 'community':
        add(g.movement, 'legitimacy', 14);
        add(g, 'enthusiasm', 10);
        add(g, 'fear', -9);
        if (!s.annual) add(s.districts.find(d => d.id === g.district), 'wellbeing', 4);
        detail = 'Practical help reduces fear and builds trust.';
        break;
      case 'message':
        s.message = Math.min(3, s.message + 1);
        add(g.movement, 'ideology', 8);
        detail = `Message preparation is now ${s.message}/3.`;
        break;
      case 'petition':
        add(g.movement, 'legitimacy', 10);
        if (!s.annual && !s.policyRequests.some(p => p.policy === a.policy && !p.resolved)) s.policyRequests.push({
          policy: a.policy,
          value: s.alliances.movement.manifesto[a.policy],
          day: s.day,
          resolved: false
        });
        detail = s.annual ? 'The petition builds legitimacy for the movement.' : 'The petition makes a policy demand. The regime may plan a concession when its support is threatened.';
        break;
      case 'press':
        (0, _audience.shiftAudience)(s, 'movement', 7);
        add(g.movement, 'legitimacy', 10);
        if (!s.annual) c.profile = clamp(c.profile + 6);
        detail = 'A credible public appeal increases pressure.';
        break;
      case 'recruit':
        detail = (0, _simulation.recruitPerson)(s, target);
        break;
      case 'boycott':
      case 'strike':
      case 'noncooperation':
        {
          const loss = t.id === 'boycott' ? 20 : t.id === 'strike' ? 26 : 19;
          add(g.regime, 'financial', -loss);
          if (t.id === 'noncooperation') add(g.regime, 'ideology', -19);
          add(g.movement, 'legitimacy', -5);
          if (!s.annual) g.disruption = Math.max(g.disruption, t.id === 'strike' ? 16 : t.id === 'boycott' ? 12 : 8);
          if (!s.annual) {
            const d = s.districts.find(d => d.id === g.district);
            add(d, 'unemployment', t.id === 'strike' ? 5 : 3);
            add(d, 'wellbeing', -5);
            s.inflation = clamp(s.inflation + .4, 0, 30);
          }
          detail = 'Cooperation is withdrawn. The regime loses financial support.';
          break;
        }
      case 'protest':
        (0, _audience.shiftAudience)(s, 'movement', 8);
        add(g.regime, 'legitimacy', -12);
        if (!s.annual) c.profile = clamp(c.profile + 8);
        detail = 'A disciplined crowd shows the movement can mobilize.';
        break;
      case 'communications':
        {
          const key = a.communication || 'security';
          s.alliances.movement[key] = Math.min(10, s.alliances.movement[key] + 1);
          s.security = s.alliances.movement.security * 10;
          detail = `Communications ${key} reaches ${s.alliances.movement[key]}/10.`;
          break;
        }
        break;
      case 'rest':
        add(c, 'fear', -15 - (a.luxury?.fear || 0));
        add(c, 'enthusiasm', 18 + (a.luxury?.enthusiasm || 0));
        add(g, 'fear', -8);
        add(g, 'enthusiasm', 8);
        detail = 'Organizers return with renewed confidence.';
        break;
    }
    add(c, 'influence', 2);
    add(g, 'enthusiasm', 3);
  } else {
    add(g, 'enthusiasm', -5);
    add(c, 'fear', 4);
    detail = 'The action fails to win its target. Funds and time were spent; organizers need a better match of skills, support and preparation.';
  }
  if (t.id === 'train') {
    const gains = (0, _rules.awardTrainingCompetencies)(s, g.id, false, () => random(s), .10 + (a.luxury?.learning || 0));
    detail += ' ' + (gains.length ? gains.map(x => x.name + ' learned ' + x.competency).join('; ') + '.' : `No new competencies this session. Each group member had a ${Math.round((.10 + (a.luxury?.learning || 0)) * 100)}% chance.`);
  }
  detail += (0, _simulation.resolveViolence)(s, c, g, t, success, () => random(s));
  if (!success && t.id === 'changeLeader') add(c, 'enthusiasm', -10);
  log(s, 'movement', `${success ? 'Success' : 'Setback'}: ${t.name}`, `${c.name} → ${g.name}. ${detail}`, {
    success,
    roll,
    chance: a.chance,
    action: {
      ...a
    },
    before,
    after: metrics(s)
  });
}
function affiliations(s) {
  for (const g of s.groups) {
    if ((0, _audience.isAudience)(g)) continue;
    const ms = (0, _rules.overallSupport)(g, 'movement'),
      rs = (0, _rules.overallSupport)(g, 'regime'),
      old = g.side;
    const best = ms > rs ? 'movement' : 'regime',
      high = Math.max(ms, rs);
    if ((0, _playMode.simpleMode)(s)) g.side = (0, _playMode.simpleAllegiance)(g, ms);else if (high >= (best === 'regime' ? 50 : 60) && g.enthusiasm > g.fear) g.side = best;else if (high < 50) g.side = 'neutral';
    if (g.side !== old) log(s, 'alliance', `${g.name} changes sides`, `${old} → ${g.side}. Movement support ${ms}; regime support ${rs}; enthusiasm ${g.enthusiasm}, fear ${g.fear}.`);
  }
}
function leadershipPressure(s) {
  for (const g of s.groups) {
    const leader = character(s, g.leader);
    if (!leader || leader.status === 'removed' || leader.side === 'neutral' || leader.side === g.side || leader.influence < 60) continue;
    add(g[leader.side], 'legitimacy', 6);
    log(s, 'leadership', `${leader.name} speaks to their friends on ${leader.side === 'movement' ? 'your' : 'the establishment’s'} behalf`, `${leader.name} is encouraging friends and associates in ${g.name} to ${leader.side === 'movement' ? 'give you a chance and support your career' : 'trust Lucian Grange and work with the establishment'}. They are becoming more receptive, but the circle has not switched sides.`);
  }
}
function objectiveRequirements(s, o) {
  const m = metrics(s),
    recruits = s.characters.filter(c => c.side === 'movement' && _data.CHARACTERS.find(x => x.id === c.id)?.side !== 'movement').length;
  const checks = [...(0, _projectRequirements.projectRequirements)(s, o), ...(0, _recognition.careerRequirements)(s, o, _data.OBJECTIVES), ...o.requires.map(id => ({
    label: `Complete: ${_data.OBJECTIVES.find(x => x.id === id).title}`,
    met: !!s.objectives[id]
  })), ...o.groups.map(id => ({
    label: `${group(s, id).name} backs the movement`,
    met: group(s, id).side === 'movement'
  }))];
  if (o.audiences) for (const [id, required] of Object.entries(o.audiences)) {
    const g = group(s, id);
    checks.push({
      label: `${g.name} trust ${Math.round(g.movement.legitimacy)} / ${required}`,
      met: g.movement.legitimacy >= required
    });
  } else checks.push({
    label: `Public support ${Math.round(m.public)} / ${o.public}`,
    met: m.public >= o.public
  });
  if (o.recruits) checks.push({
    label: `Recruited insiders ${recruits} / ${o.recruits}`,
    met: recruits >= o.recruits
  });
  const limit = o.maxBase ?? (!_data.SCENARIO.annual && _data.INDUSTRY && ['resign', 'future'].includes(o.id) ? 30 : null);
  if (limit !== null) checks.push({
    label: `Regime base ${m.base}; must be below ${limit}`,
    met: m.base < limit
  });
  return checks;
}
function objectives(s) {
  if (_data.SCENARIO.annual) {
    (0, _annual.resolveAnnual)(s, _data.OBJECTIVES, objectiveRequirements, log);
    return;
  }
  s.holds ||= {};
  for (const o of _data.OBJECTIVES) {
    if (s.objectives[o.id]) continue;
    if (!objectiveRequirements(s, o).every(c => c.met)) {
      delete s.holds[o.id];
      continue;
    }
    if (o.hold) {
      s.holds[o.id] ??= s.day;
      if (s.day - s.holds[o.id] < o.hold) continue;
    }
    s.objectives[o.id] = s.day;
    log(s, 'objective', o.title, _data.INDUSTRY ? `${o.contact}: ${o.edge}` : 'The required institutions and public backing are secured.');
    if (o.id === 'release') {
      character(s, 'slobodan').status = 'available';
      log(s, 'movement', _data.INDUSTRY ? 'Billie Eyelash joins the campaign' : 'Slobodan is released', _data.INDUSTRY ? 'The crews provide a way to work outside the blacklist. Billie is available to coordinate.' : 'The court releases Slobodan. He is available to coordinate.');
    }
    if (o.id === 'resign') {
      character(s, 'mayor').status = 'removed';
      log(s, 'regime', _data.INDUSTRY ? 'The board removes Lovelace' : 'The mayor resigns', _data.INDUSTRY ? 'His allies want a replacement they can control. Keep the coalition together.' : 'The mayor has lost the institutional backing needed to remain in power.');
    }
    const next = _data.OBJECTIVES.find(x => !s.objectives[x.id]);
    if (next) log(s, 'briefing', next.title, next.description);
  }
  if (_data.OBJECTIVES.every(o => s.objectives[o.id])) {
    s.status = 'victory';
    log(s, 'ending', _data.SCENARIO.victory, 'All scenario conditions have been met.');
  }
}
// Keep long careers small: old routine log entries go, older events lose their stat snapshots, and past award checklists are dropped.
// Weekly running costs grow with the career, so income does not pile up unused: crew wages beyond the starting team and upkeep on owned luxury items. Premium's bonus crew is free.
const RUNNING_COSTS = exports.RUNNING_COSTS = {
  startingCrew: 24,
  crewPerK: 7,
  upkeepRate: .005
};
function runningCosts(s) {
  const crew = s.groups.filter(g => g.side === 'movement').reduce((n, g) => n + g.people, 0),
    payroll = Math.round(Math.max(0, crew - RUNNING_COSTS.startingCrew) / RUNNING_COSTS.crewPerK),
    upkeep = Math.round((s.luxuryAssets || []).reduce((n, a) => n + (a.price || 0), 0) * RUNNING_COSTS.upkeepRate);
  return {
    payroll,
    upkeep,
    total: payroll + upkeep
  };
}
function payRunningCosts(s) {
  const c = runningCosts(s);
  if (!c.total) return {
    ...c,
    paid: 0
  };
  const paid = Math.min(c.total, Math.max(0, s.funds));
  s.funds -= paid;
  log(s, 'economy', 'Weekly running costs', [c.payroll ? `Crew payroll −$${c.payroll}K` : '', c.upkeep ? `Luxury upkeep −$${c.upkeep}K` : '', paid < c.total ? `$${c.total - paid}K could not be paid this week` : ''].filter(Boolean).join(' · '), {
    costs: {
      ...c,
      paid
    }
  });
  return {
    ...c,
    paid
  };
}
const SAVE_HISTORY = exports.SAVE_HISTORY = {
  logDays: 400,
  detailDays: 30
};
const keepForever = e => e.type === 'alliance' || e.type === 'objective' && /^Awarded/.test(e.title);
function compactSave(s) {
  const year = Math.floor(Math.max(0, s.day - 1) / 365) + 1;
  s.log = s.log.filter(e => s.day - e.day < SAVE_HISTORY.logDays || keepForever(e));
  for (const e of s.log) if (s.day - e.day >= SAVE_HISTORY.detailDays) {
    delete e.before;
    delete e.after;
    delete e.incomeSources;
  }
  for (const w of s.weeklySummaries || []) if (s.day - w.day >= SAVE_HISTORY.detailDays) {
    delete w.incomeSources;
    delete w.events;
  }
  for (const r of s.annualResults || []) if (r.year < year) delete r.checks;
  return s;
}
function advance(s, days = 7) {
  (0, _music.initializeMusic)(s);
  s.weekStartFunds ??= s.funds;
  (0, _balance.applyAnnualBalance)(s, _data.GROUPS, _data.CHARACTERS);
  for (let i = 0; i < days && s.status === 'active'; i++) {
    s.day++;
    (0, _simulation.tickSystems)(s, () => random(s));
    for (const c of s.characters) if (c.status === 'detained' && c.until <= s.day) {
      c.status = 'available';
      log(s, 'movement', `${c.name} returns`, 'Released from temporary detention and available again.');
    }
    for (const g of s.groups) if (g.disruption > 0) g.disruption--;
    const due = s.actions.filter(a => a.end <= s.day);
    s.actions = s.actions.filter(a => a.end > s.day);
    for (const a of due) complete(s, a);
    affiliations(s);
    objectives(s);
    (0, _music.tickMusic)(s);
    (0, _performances.tickPerformances)(s);
    (0, _brands.tickBrands)(s);
    (0, _resourceBalance.applyResourceBalance)(s);
    if (s.day % 7 === 0 && s.status === 'active') {
      const premiumIncome = (0, _premium.boostOn)(s, 'income') ? _premium.PREMIUM_BENEFITS.weeklyConnectionIncome : 0,
        income = Math.round(metrics(s).income) + premiumIncome,
        incomeSources = s.annual && s.scenario === 'lovelace' ? (0, _connectionIncome.connectionIncome)(s, premiumIncome) : null;
      s.funds += income;
      log(s, 'economy', incomeSources ? 'Income from connections' : 'Weekly resources', incomeSources ? incomeSources.map(r => `${r.detail} +$${r.amount}K`).join('\n') : `Allied groups contribute ${income} funds.`, {
        income,
        ...(incomeSources ? {
          incomeSources
        } : {})
      });
      const costs = s.annual && s.scenario === 'lovelace' ? payRunningCosts(s) : null;
      if (!s.annual) for (const d of s.districts) {
        if (!s.groups.some(g => g.district === d.id && g.disruption)) {
          d.unemployment = Math.max(4, d.unemployment - .15);
          d.wellbeing = Math.min(85, d.wellbeing + .3);
        }
      }
      if (!s.annual) s.inflation = Math.max(2, s.inflation - .03);
      (0, _simulation.economicWeek)(s);
      (0, _simulation.planRegime)(s, () => random(s));
      if (s.day % 28 === 0) leadershipPressure(s);
      compactSave(s);
      affiliations(s);
      objectives(s);
      record(s);
      if (s.annual) {
        s.weeklySummaries ??= [];
        s.weeklySummaries.push({
          day: s.day,
          funds: s.funds,
          change: Math.round(s.funds - s.weekStartFunds),
          income,
          incomeSources,
          costs,
          performances: (s.performances || []).flatMap(t => t.results || []).filter(r => r.day > s.day - 7 && r.day <= s.day),
          music: s.music?.reports?.at(-1) || null,
          brands: (s.brands || []).flatMap(b => b.collections.map(c => ({
            brand: b.name,
            name: c.name,
            units: (c.sales || []).filter(r => r.day > s.day - 7 && r.day <= s.day).reduce((n, r) => n + r.units, 0),
            revenue: Math.round((c.sales || []).filter(r => r.day > s.day - 7 && r.day <= s.day).reduce((n, r) => n + r.revenue, 0) * 100) / 100
          }))).filter(r => r.units > 0),
          events: s.log.filter(e => e.day > s.day - 7 && !['economy', 'planned'].includes(e.type)).map(e => ({
            type: e.type,
            title: e.title,
            detail: e.detail
          })),
          releases: (s.musicCatalog || []).filter(r => r.releasedDay !== null && r.releasedDay >= s.day - 7 && r.releasedDay < s.day).map(r => r.name),
          pending: (s.brands || []).flatMap(b => b.collections).filter(c => c.status === 'preparing').length + (s.performances || []).filter(t => ['scheduled', 'active'].includes(t.status)).length + s.actions.length + (s.music?.pending?.length || 0) + (s.music?.productions?.length || 0)
        });
        s.weeklySummaries = s.weeklySummaries.slice(-52);
        s.weekStartFunds = s.funds;
      }
    }
    (0, _atmosphere.tickAtmosphere)(s);
    if (s.day >= _data.SCENARIO.days && s.status === 'active') {
      s.status = 'defeat';
      log(s, 'ending', 'The campaign deadline has arrived', `${Object.keys(s.objectives).length} of ${_data.OBJECTIVES.length} objectives achieved. Review the report and try a different coalition.`);
    }
  }
  return s;
}
function campaignSummary(s) {
  const resolved = s.log.filter(e => e.type === 'movement' && e.action),
    failed = resolved.filter(e => !e.success),
    government = s.log.filter(e => e.type === 'regime'),
    start = s.history[0],
    end = metrics(s);
  return {
    resolved: resolved.length,
    failed: failed.length,
    government: government.length,
    spent: s.log.filter(e => e.type === 'planned').reduce((n, e) => n + e.action.cost, 0),
    milestones: s.log.filter(e => e.type === 'objective' || e.type === 'alliance'),
    actors: s.characters.filter(c => c.side === 'movement').map(c => ({
      name: c.name,
      actions: resolved.filter(e => e.action.coordinator === c.id).length,
      successes: resolved.filter(e => e.action.coordinator === c.id && e.success).length,
      status: c.status
    })),
    start,
    end
  };
}
function exportReport(s) {
  if (s.annual) return `# Campaign report\n\nDay ${s.day} · Funds ${Math.round(s.funds)} · Audience ${metrics(s).public} · Regime base ${metrics(s).base}\n\n` + s.log.map(e => `- Day ${e.day}: ${e.title} — ${e.detail}`).join('\n');
  const r = campaignSummary(s),
    m = r.end;
  return `# ${_data.SCENARIO.title} — campaign report\n\nPlayed in Civic, a browser reconstruction of AFMP mechanics; not the original executable. Seed ${s.seed}.\n\n## Outcome\n\nDay ${s.day}${_data.SCENARIO.annual ? ' (annual campaign)' : ' / ' + _data.SCENARIO.days}. Outcome: ${s.status}. Objectives: ${Object.keys(s.objectives).length}/${_data.OBJECTIVES.length}. There were ${r.resolved} resolved movement actions, including ${r.failed} setbacks, and ${r.government} government events. The movement committed ${r.spent} funds to actions.\n\n## Balance of power\n\n| Measure | Starting | Final |\n|---|---:|---:|\n| Public movement support | ${r.start.public}% | ${m.public}% |\n| Regime political base | ${r.start.base} | ${m.base} |\n| People in movement groups | ${r.start.people} | ${m.people} |\n| Weekly movement income | ${r.start.income} | ${m.income} |\n| Weighted unemployment | ${r.start.unemployment.toFixed(1)}% | ${m.unemployment.toFixed(1)}% |\n| Inflation | ${r.start.inflation.toFixed(1)}% | ${m.inflation.toFixed(1)}% |\n| Communications | ${r.start.security} | ${m.security} |\n\n## Political turning points\n\n` + r.milestones.map(e => `- Day ${e.day}: **${e.title}** — ${e.detail}`).join('\n') + `\n\n## Movement coordinators\n\n| Coordinator | Resolved | Successful | Final status |\n|---|---:|---:|---|\n` + r.actors.map(c => `| ${c.name} | ${c.actions} | ${c.successes} | ${c.status} |`).join('\n') + `\n\n## What the run demonstrates\n\nPublic support and institutional control are distinct: at the endpoint public movement support is ${m.public}%, while the regime still holds ${m.base} base points. The campaign used actual action rolls, resource reservations and weekly opponent responses; no victory state was inserted. District unemployment averages can hide local hardship, so the event log records each disruptive action as well as the city total.\n\n## Source and method\n\nScenario: ${_data.SCENARIO.title}. ${_data.SCENARIO.source} Concepts: AFMP Players’ Guide (PDF pp. 12–18, 102–118) and Resistopedia (support p. 58; resources pp. 79–80; tactics pp. 122–176). All numeric values, supporting cast, success formulas and opponent logic are reconstructed. The reference playthrough uses the adaptive policy in play-scenario.mjs, calling only queueAction and advance; your exported reports reflect your own decisions.\n\n## Complete chronological log\n\n` + s.log.map(e => `- Day ${e.day} — **${e.title}**: ${e.detail}${e.roll !== undefined ? ` (Roll ${e.roll}; needed below ${e.chance}.)` : ''}`).join('\n');
}
function importGame(raw) {
  const s = typeof raw === 'string' ? JSON.parse(raw) : structuredClone(raw);
  if (s?.version !== 1 || !Number.isInteger(s.day) || s.day < 0 || s.day > _data.SCENARIO.days || !Array.isArray(s.groups) || !Array.isArray(s.characters) || !Array.isArray(s.log) || !Array.isArray(s.actions) || !Number.isFinite(s.funds) || !s.objectives || !s.history || !s.districts || !s.repeats) throw Error('Not a valid Civic campaign save.');
  if (!!s.annual !== !!_data.SCENARIO.annual) throw Error('This save belongs to a different campaign mode.');
  if ((s.scenario || 'grbac') !== _data.SCENARIO.id) throw Error('This save belongs to the other scenario. Switch scenarios before importing it.');
  if (_data.INDUSTRY && s.revision !== 2) throw Error('This is a save from the earlier Lovelace prototype. The House of Lovelace uses a separate campaign save.');
  if (_data.SCENARIO.annual && _data.INDUSTRY && s.rosterVersion !== _industryRoster.INDUSTRY_ROSTER_VERSION) throw Error('This save uses the previous group roster. Start a new industry campaign.');
  if (!_data.GROUPS.every(g => s.groups.some(x => x.id === g.id))) throw Error('Campaign groups are incomplete.');
  for (const c of _data.CHARACTERS) {
    const existing = s.characters.find(x => x.id === c.id);
    if (existing) {
      if (c.id !== 'ivan' || !s.background) existing.role = c.role;
      if (_data.INDUSTRY) {
        if (c.id !== 'ivan' || !s.background) {
          existing.name = c.name;
          existing.bio = c.bio;
        }
      }
      existing.portrait = c.portrait;
      if (c.portraitKey) existing.portraitKey = c.portraitKey;
    } else s.characters.push(structuredClone(c));
  }
  for (const g of s.groups) {
    const definition = _data.GROUPS.find(x => x.id === g.id);
    if (s.annual && definition && (0, _audience.isAudience)(definition)) for (const key of ['name', 'short', 'description']) g[key] = definition[key];
  }
  for (const g of s.groups) if (g.leader === undefined) g.leader = _data.GROUPS.find(x => x.id === g.id)?.leader || null;
  if (!s.rulesRevision) {
    for (const [id, skill] of [['nikoleta', 'Training'], ['aleks', 'Fundraising'], ['lara', 'Technology']]) {
      const c = character(s, id);
      if (c && !c.skills.includes(skill)) c.skills.push(skill);
    }
    log(s, 'briefing', 'Rules corrected to the guide', 'Objective pressure points are removed. Generic training is replaced by three group training areas starting at zero; old training did not identify a specialization. Existing milestones remain completed. Character skills and qualities are now separate. See Field manual → Fidelity audit.');
  }
  (0, _backgrounds.refreshPlayerCrew)(s);
  s.rulesRevision = 1;
  s.characters.forEach(_rules.normalizeCharacter);
  s.groups.forEach(_rules.normalizeGroup);
  delete s.pressure;
  s.scenario = _data.SCENARIO.id;
  (0, _simulation.initializeSystems)(s);
  (0, _balance.applyAnnualBalance)(s, _data.GROUPS, _data.CHARACTERS);
  (0, _resourceBalance.applyResourceBalance)(s);
  for (const a of s.actions) {
    if (a.tactic === 'train' && !a.trainingType) a.trainingType = 'Support & Logistics';
    if (!s.annual && !a.policy) a.policy = s.importantPolicies[0];
    if (a.tactic === 'meet' && group(s, a.target)) a.tactic = 'fraternize';
  }
  for (const e of s.log) {
    const t = e.action && tactic(e.action.tactic);
    if (!t) continue;
    if (e.type === 'planned') e.title = `${character(s, e.action.coordinator)?.name || 'Coordinator'}: ${t.name}`;else if (e.type === 'movement') e.title = `${e.success ? 'Success' : 'Setback'}: ${t.name}`;
  }
  for (const b of s.brands || []) if (b.type === 'Accessories') b.type = 'Clothing';
  (0, _music.initializeMusic)(s);
  (0, _publicProfile.syncPublicProfile)(s, _data.OBJECTIVES);
  (0, _playMode.setPlayMode)(s, s.playMode || 'complex');
  return s;
}
},"play-mode.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.SIMPLE_TACTICS = void 0;
exports.setPlayMode = setPlayMode;
exports.simpleAllegiance = simpleAllegiance;
exports.simpleMode = void 0;
exports.supportBalance = supportBalance;
exports.tacticsForMode = tacticsForMode;
// Keep the original values intact so switching play styles is lossless.
const SIMPLE_TACTICS = exports.SIMPLE_TACTICS = new Set(['meet', 'fraternize', 'recruit', 'community', 'fundraise', 'press', 'concert', 'boycott', 'noncooperation', 'protest', 'harass', 'train', 'rest', 'hide', 'leave', 'travel']);
const simpleMode = s => s?.playMode === 'simple';
exports.simpleMode = simpleMode;
function setPlayMode(s, mode) {
  s.playMode = mode === 'complex' ? 'complex' : 'simple';
  for (const e of [...s.groups, ...s.characters]) e.supportMode = s.playMode;
  return s;
}
function supportBalance(e) {
  const mean = side => ['legitimacy', 'ideology', 'financial'].reduce((n, k) => n + (Number(e[side]?.[k]) || 0), 0) / 3;
  return Math.max(0, Math.min(100, 50 + (mean('movement') - mean('regime')) / 2));
}
function simpleAllegiance(e, support) {
  if (e.enthusiasm <= e.fear) return e.side;
  if (support >= 60) return 'movement';
  if (support <= 40) return 'regime';
  return 'neutral';
}
const descriptions = {
  meet: 'Talk privately to bring someone closer to your side.',
  fraternize: 'Spend time with a group to win their support.',
  recruit: 'Ask someone to join your circle.',
  community: 'Do a favor to win support and help people feel more confident.',
  press: 'Speak up publicly to win support.',
  concert: 'Spread awareness and bring more people to your side.',
  boycott: 'Put pressure on a group to weaken the establishment’s hold.',
  noncooperation: 'Cut ties to weaken the establishment’s hold.',
  protest: 'Take a stand against the establishment.',
  harass: 'Confront a celebrity and challenge their influence.'
};
function tacticsForMode(s, tactics) {
  return simpleMode(s) ? tactics.filter(t => SIMPLE_TACTICS.has(t.id)).map(t => descriptions[t.id] ? {
    ...t,
    desc: descriptions[t.id],
    effect: descriptions[t.id]
  } : t) : tactics;
}
},"luxury-bonuses.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.LUXURY_BONUSES = void 0;
exports.luxuryBonusText = luxuryBonusText;
exports.luxuryBonuses = luxuryBonuses;
exports.luxuryItemBenefits = luxuryItemBenefits;
// Maximum per effect, never a sum of owned items. Different effects combine.
const LUXURY_BONUSES = exports.LUXURY_BONUSES = {
  'city-hatch': {
    community: {
      people: 1
    }
  },
  'executive-sedan': {
    meet: {
      chance: 5
    }
  },
  'roadster': {
    fraternize: {
      chance: 4
    }
  },
  'grand-tourer': {
    meet: {
      chance: 5
    }
  },
  'chauffeur-saloon': {
    meet: {
      chance: 5
    }
  },
  'sports-car': {
    fraternize: {
      chance: 8
    }
  },
  'hypercar': {
    fraternize: {
      chance: 8
    }
  },
  'luxury-suv': {
    community: {
      people: 2
    }
  },
  'coupe-suv': {
    community: {
      people: 2
    }
  },
  'three-row-suv': {
    community: {
      people: 2
    }
  },
  'speedboat': {
    fraternize: {
      discount: .15
    }
  },
  'cabin-cruiser': {
    fundraise: {
      chance: 5
    }
  },
  'superyacht': {
    fundraise: {
      payout: .2
    }
  },
  helicopter: {
    recruit: {
      days: 1
    }
  },
  'private-jet': {
    recruit: {
      days: 2
    }
  },
  'flagship-jet': {
    recruit: {
      days: 2
    }
  },
  'starter-home': {
    rest: {
      fear: 5,
      enthusiasm: 5
    }
  },
  townhouse: {
    train: {
      learning: .05
    }
  },
  'waterfront-villa': {
    train: {
      learning: .10
    }
  }
};
function luxuryBonuses(s, tactic) {
  const result = {};
  for (const asset of s.luxuryAssets || []) for (const [key, value] of Object.entries(LUXURY_BONUSES[asset.id]?.[tactic] || {})) result[key] = Math.max(result[key] || 0, value);
  return result;
}
function luxuryBonusText(tactic, b) {
  const name = {
    meet: 'Talk privately',
    fraternize: 'Hang out',
    community: 'Do a favor',
    fundraise: 'Raise money',
    recruit: 'Recruitment',
    rest: 'Rest',
    train: 'Practice'
  }[tactic] || tactic;
  const lines = [];
  if (b.chance) lines.push(`${name}: +${b.chance} percentage points to success (96% maximum).`);
  if (b.people) lines.push(`${name}: ${b.people} fewer people needed (minimum 1).`);
  if (b.discount) lines.push(`${name}: ${Math.round(b.discount * 100)}% lower cost.`);
  if (b.payout) lines.push(`${name}: ${Math.round(b.payout * 100)}% more cash on success.`);
  if (b.days) lines.push(`${name}: ${b.days} fewer work days (minimum 1 execution day).`);
  if (b.learning) lines.push(`${name}: ${Math.round((.1 + b.learning) * 100)}% chance per member to learn a new skill or quality.`);
  if (b.fear) lines.push(`Rest: removes ${15 + b.fear} fear and restores ${18 + (b.enthusiasm || 0)} enthusiasm for the coordinator, plus the usual completion bonus.`);
  return lines;
}
function luxuryItemBenefits(id) {
  return Object.entries(LUXURY_BONUSES[id] || {}).flatMap(([t, b]) => luxuryBonusText(t, b));
}
},"premium.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.STRATEGY_BOOSTS = exports.PREMIUM_BENEFITS = void 0;
exports.boostOn = boostOn;
exports.chosenBoosts = chosenBoosts;
exports.crewPeople = crewPeople;
exports.premiumActive = premiumActive;
exports.recruitmentWork = recruitmentWork;
// Strategy Mode is a Premium mode, so its old Premium perks are now optional boosts the player picks when starting a
// new game. They live in the save (s.boosts). Saves made before boosts existed keep the old rule: on while Premium is.
// Membership is hydrated from the device entitlement cache, never trusted from a career save.
const PREMIUM_BENEFITS = exports.PREMIUM_BENEFITS = {
  crewBonus: 25,
  successBonus: 10,
  recruitmentMultiplier: .75,
  weeklyConnectionIncome: 14
};
const STRATEGY_BOOSTS = exports.STRATEGY_BOOSTS = [{
  id: 'income',
  name: 'Connection income',
  description: '+$14K added to your weekly income from connections.'
}, {
  id: 'crew',
  name: 'Bigger crew',
  description: '+25 Crew.'
}, {
  id: 'odds',
  name: 'Better odds',
  description: '+10 percentage points to tactic success chance.'
}, {
  id: 'recruit',
  name: 'Faster recruitment',
  description: 'Recruitment prep and execution take 25% fewer days.'
}];
function premiumActive(s, now = Date.now()) {
  return Number.isFinite(s?.membership?.expiresAt) && s.membership.expiresAt > now;
}
function boostOn(s, id) {
  return Array.isArray(s?.boosts) ? s.boosts.includes(id) : premiumActive(s);
}
function chosenBoosts(list) {
  return STRATEGY_BOOSTS.filter(b => Array.isArray(list) && list.includes(b.id)).map(b => b.id);
}
function crewPeople(s) {
  const base = s.groups.filter(g => g.side === 'movement').reduce((n, g) => n + g.people, 0);
  return boostOn(s, 'crew') ? base + PREMIUM_BENEFITS.crewBonus : base;
}
function recruitmentWork(s, days) {
  return boostOn(s, 'recruit') ? Math.max(1, Math.ceil(days * PREMIUM_BENEFITS.recruitmentMultiplier)) : days;
}
},"resource-balance.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.applyResourceBalance = applyResourceBalance;
var _backgrounds = require("./backgrounds.js");
// Apply the October economy adjustment once. Banked cash and past receipts stay intact.
function applyResourceBalance(s) {
  if (!s.annual || s.scenario !== 'lovelace') return;
  const partners = (0, _backgrounds.backgroundGroups)(s);
  if (!s.resourceIncomeBalance) {
    for (const g of s.groups) {
      if (g.audience) continue;
      if (g.id === 'playerTeam' || partners.includes(g.id)) {
        if (g.income === 14) g.income = 6;
      } else if (g.id === 'web') {
        if (g.income === 18) g.income = 8;
      } else if (g.id !== 'students' && g.income === 8) g.income = 4;
    }
    s.resourceIncomeBalance = 1;
  }
  if (s.resourcePeopleBalance) return;
  const next = g => g.people === 36 ? g.id === 'playerTeam' ? 24 : partners.includes(g.id) ? 12 : g.people : g.people;
  const total = side => s.groups.filter(g => g.side === side).reduce((n, g) => n + next(g), 0);
  const sum = list => (list || []).reduce((n, a) => n + (a.people || 0), 0);
  const reserved = sum(s.actions) + sum(s.music?.pending) + sum(s.music?.productions) + sum((s.performances || []).filter(t => ['scheduled', 'active'].includes(t.status))) + sum((s.brands || []).flatMap(b => b.collections || []).filter(c => c.status === 'preparing'));
  // Retry as work finishes, instead of stranding booked projects with too few crew.
  if (reserved > total('movement') || sum(s.regimeActions) > total('regime')) return;
  for (const g of s.groups) g.people = next(g);
  s.resourcePeopleBalance = 1;
}
},"backgrounds.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.PLAYER_BACKGROUNDS = void 0;
exports.applyPlayerBackground = applyPlayerBackground;
exports.backgroundGroups = backgroundGroups;
exports.refreshPlayerCrew = refreshPlayerCrew;
exports.setPlayerIdentity = setPlayerIdentity;
var _membership = require("./membership.js");
// Strategy Mode itself is Premium, so every start is open to anyone who can play it.
const PLAYER_BACKGROUNDS = exports.PLAYER_BACKGROUNDS = [{
  id: 'scratch',
  name: 'Starting from scratch',
  group: null,
  description: 'Just you and your team. Build your connections from the ground up.'
}, {
  id: 'custom',
  name: 'Choose your own circles',
  group: null,
  custom: true,
  description: 'Start with as many circles on your side as you want.'
}, {
  id: 'influencer',
  name: 'Influencer turning musician',
  group: 'spotify',
  description: 'Turn your online following into a music career.'
}, {
  id: 'alumni',
  name: 'Former Disney / Nickelodeon star',
  group: 'alumni',
  description: 'Step out of television and find your own sound.'
}, {
  id: 'pop',
  name: 'Pop scene newcomer',
  group: 'students',
  description: 'Start with connections in the pop circle.'
}, {
  id: 'rap',
  name: 'Local rap breakthrough',
  group: 'regionalRap',
  description: 'Build on the artists who backed your early tracks.'
}, {
  id: 'indie',
  name: 'Indie scene regular',
  group: 'indie',
  description: 'Bring your independent scene with you.'
}, {
  id: 'theatre',
  name: 'Theatre performer',
  group: 'factory',
  description: 'Take your stage experience into recording.'
}, {
  id: 'country',
  name: 'Country circuit newcomer',
  group: 'country',
  description: 'Start with support from the country crowd.'
}];
const clone = v => JSON.parse(JSON.stringify(v));
function align(e, side) {
  e.side = side;
  e.movement = {
    ideology: side === 'movement' ? 80 : 38,
    legitimacy: side === 'movement' ? 78 : 38,
    financial: side === 'movement' ? 58 : 18
  };
  e.regime = {
    ideology: side === 'movement' ? 15 : 35,
    legitimacy: side === 'movement' ? 15 : 45,
    financial: side === 'movement' ? 15 : 45
  };
  e.fear = 24;
  e.enthusiasm = 70;
}
function setPlayerIdentity(s, name) {
  const p = s.characters.find(c => c.id === 'ivan');
  if (p) p.name = name || 'The Player';
  const team = s.groups.find(g => g.id === 'playerTeam');
  if (team) {
    team.name = `Team ${p.name}`;
    team.short = team.name;
  }
}
function backgroundGroups(s) {
  const b = PLAYER_BACKGROUNDS.find(b => b.id === s.background);
  return b?.custom ? s.backgroundGroups || [] : b?.group ? [b.group] : [];
}
function applyPlayerBackground(s, id, name, options = {}) {
  if (!s.annual || s.day !== 0 || s.background) throw Error('Backgrounds are chosen only when starting a new campaign.');
  const b = PLAYER_BACKGROUNDS.find(b => b.id === id);
  if (!b) throw Error('Choose a background.');
  const ids = b.custom ? [...new Set(options.groups || [])] : b.group ? [b.group] : [];
  if (b.custom && (!ids.length || ids.some(id => !s.groups.some(g => g.id === id && !g.audience)))) throw Error('Choose at least one circle.');
  const partners = ids.map(id => s.groups.find(g => g.id === id)),
    partner = partners[0],
    player = s.characters.find(c => c.id === 'ivan');
  for (const g of s.groups.filter(g => g.side === 'movement' && !g.audience)) {
    align(g, 'neutral');
    for (const c of s.characters.filter(c => (0, _membership.memberOf)(c, g.id) && c.id !== 'ivan' && c.side === 'movement')) align(c, 'neutral');
  }
  // Remove roster-authored allies everywhere, including audience representatives.
  for (const c of s.characters) {
    if (c.id === 'ivan' || ids.some(id => (0, _membership.memberOf)(c, id))) continue;
    if (c.side === 'movement') c.side = 'neutral';
    for (const key of ['ideology', 'legitimacy', 'financial']) c.movement[key] = Math.min(59, c.movement[key]);
  }
  for (const partner of partners) {
    align(partner, 'movement');
    partner.people = 12;
    partner.income = 6;
    const members = s.characters.filter(c => (0, _membership.memberOf)(c, partner.id) && c.id !== 'ivan');
    let seed = s.seed >>> 0 || 1;
    for (const letter of b.custom ? partner.id : id) seed = Math.imul(seed, 31) + letter.charCodeAt(0) >>> 0;
    const roll = () => {
      seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
      return seed / 4294967296;
    };
    const shuffled = [...members];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(roll() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const count = 1 + Math.floor(roll() * Math.max(1, members.length - 1)),
      supporters = new Set(shuffled.slice(0, count).map(c => c.id));
    members.forEach(c => align(c, supporters.has(c.id) ? 'movement' : 'neutral'));
    if (members[0]) partner.leader = members[0].id;
  }
  const team = {
    ...clone(partner || s.groups.find(g => g.id === 'students')),
    id: 'playerTeam',
    name: '',
    short: '',
    powerBase: 'Your team',
    category: 'Business',
    leader: 'ivan',
    people: 24,
    income: 6,
    base: 0,
    icon: '★',
    description: 'Your artist and personal crew. This is your starting team; grow its skills and protect its support.'
  };
  align(team, 'movement');
  s.groups.unshift(team);
  player.group = team.id;
  player.groups = [team.id];
  player.location = team.id;
  player.role = 'Artist & team leader';
  player.bio = 'Your artist, leading their own team.';
  align(player, 'movement');
  for (const [i, [name, role, skill, portraitKey]] of [['Casey', 'Manager', 'Organization', 'crew_casey'], ['Felicity', 'Publicist', 'Public Speaking', 'crew_felicity'], ['Remy', 'Production assistant', 'Technology', 'crew_remy']].entries()) {
    const c = {
      ...clone(player),
      id: `playerCrew${i}`,
      name,
      role,
      group: team.id,
      groups: [team.id],
      location: team.id,
      portraitKey,
      bio: `${role} on your personal team.`,
      skills: [skill],
      qualities: [],
      profile: 25,
      influence: 40,
      status: 'available',
      until: 0
    };
    s.characters.push(c);
  }
  s.background = id;
  if (b.custom) s.backgroundGroups = ids;
  s.alliances.movement.leader = 'ivan';
  setPlayerIdentity(s, name);
}
function refreshPlayerCrew(s) {
  for (const [id, name, portraitKey] of [['playerCrew0', 'Casey', 'crew_casey'], ['playerCrew1', 'Felicity', 'crew_felicity'], ['playerCrew2', 'Remy', 'crew_remy']]) {
    const c = s.characters.find(c => c.id === id);
    if (c) {
      c.name = name;
      c.portraitKey = portraitKey;
    }
  }
}
},"membership.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.memberOf = void 0;
// One character can belong to multiple circles without duplicating their state.
const memberOf = (character, groupId) => !!groupId && (character.group === groupId || character.groups?.includes(groupId) === true);
exports.memberOf = memberOf;
},"connection-income.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.CONNECTION_REASONS = void 0;
exports.connectionIncome = connectionIncome;
exports.connectionIncomeType = connectionIncomeType;
// Flavor for the existing weekly payout; these receipts never create extra earnings.
// A Premium bonus is paid by the engine and only shared across the receipts here.
const types = {
  artist: ['rock', 'country', 'latin', 'afrobeats', 'kpop', 'apple', 'producers', 'legacy', 'students', 'genZ', 'popBoys', 'rosaliaGuests', 'underground', 'rnb', 'sadBoys', 'indie', 'rapCollaborators', 'web', 'otf', 'regionalRap', 'opium', n => `${n} got you paid to make a cameo in a vicious diss video.`, n => `${n} got you paid to host a rapper’s scandal-soaked comeback party.`, n => `${n} got you paid to play a rapper’s love interest in a music video.`, n => `${n} got you paid to record a birthday shout-out for a producer’s secret girlfriend.`],
  nightlife: ['nightlife', 'edm', 'aeg', 'encoreGuests', 'birthdayBardi', 'hotGirlGuests', 'lgbtq', 'bardiFriends', n => `${n} got you paid to host a powder-room afterparty.`, n => `${n} got you paid to host an invite-only penthouse afterparty.`, n => `${n} got you paid to judge a nightclub’s best-dressed contest.`, n => `${n} got you paid to lead the birthday toast at an adults-only pool party.`],
  fashion: ['fashion', 'models', 'modelsBirthday', 'police', 'luxury', n => `${n} got you paid to sit front row at a barely-dressed fashion show.`, n => `${n} got you paid to wear a designer’s outfit to lunch with tipped-off photographers.`, n => `${n} got you paid to model a socialite’s clothing line in their penthouse.`],
  beauty: ['beauty', 'wellness', 'wellnessFriends', 'masquerade', n => `${n} got you paid to pose with the products at a billionaire’s vanity-brand launch.`, n => `${n} got you paid to demonstrate a gold face mask at a private spa party.`, n => `${n} got you paid to pose beside a perfume bottle at an influencer’s hotel launch.`],
  private: ['socialites', 'royalty', 'retail', 'hollywood', 'families', 'royalGuests', 'vacationFriends', n => `${n} got you paid to make an appearance at a champagne-soaked yacht party.`, n => `${n} got you paid to mingle with guests at a no-phones, no-questions yacht party.`, n => `${n} got you paid to join a millionaire’s yacht dinner as their glamorous plus-one.`, n => `${n} got you paid to sing happy birthday at a no-cameras villa party.`],
  backing: ['council', 'agency', 'court', n => `${n} secured your weekly payment from a publicity-shy backer.`],
  digital: ['spotify', 'gaming', 'internetComedy', 'radio', n => `${n} got you paid to take sides in a staged celebrity-feud reaction video.`, n => `${n} got you paid to flirt in a dating-app advert.`, n => `${n} got you paid to film a staged shopping spree for a boutique’s social page.`],
  screen: ['comedy', 'factory', 'alumni', 'prestigeActors', 'mainstream', 'youngHollywood', 'comedyFriends', 'screenFriends', n => `${n} got you paid to walk the red carpet at a scandal-hit film’s premiere.`, n => `${n} got you paid to play the jealous ex in a soap-opera promo.`, n => `${n} got you paid to pose as a mystery date for a reality-show teaser.`],
  community: ['artWorld', 'athletes', 'drag', 'politics', 'philanthropy', 'spiritual', n => `${n} got you paid to host a wealthy collector’s private art viewing.`, n => `${n} got you paid to judge costumes at a neighbourhood drag night.`]
};
const CONNECTION_REASONS = exports.CONNECTION_REASONS = {
  artist: [n => `${n} recommended you for a paid guest appearance. Your fee came through.`, n => `${n} put your name forward for a paid studio session. The session fee has arrived.`, n => `${n} introduced you to an artist who needed a guest for a promotional video. They paid for your time.`],
  nightlife: [n => `${n} got you a paid appearance at a club opening.`, n => `${n} arranged a fee for you to join a club’s guest list and pose for its photos.`, n => `${n} introduced you to a party promoter who paid you to host the evening.`],
  fashion: [n => `${n} recommended you for a clothing campaign. Your modelling fee arrived.`, n => `${n} arranged a paid appearance at a designer’s launch.`, n => `${n} put you forward for a fashion shoot. The client paid your fee.`],
  beauty: [n => `${n} got you a paid shoot for a beauty campaign.`, n => `${n} introduced you to a skincare brand that paid you to appear in its launch photos.`, n => `${n} arranged a paid product demonstration for a beauty retailer.`],
  private: [n => `${n} introduced you to someone who paid you to host a private birthday party.`, n => `${n} arranged a paid guest appearance at a private dinner.`, n => `${n} recommended you to a party planner. Your appearance fee came through.`],
  backing: [n => `${n} sent this week’s backing payment. They’re betting on your career.`, n => `${n} arranged another payment from your backers to help keep your career moving.`, n => `${n} renewed your weekly support. They want you to have time to focus on your career.`],
  digital: [n => `${n} put you in touch with a sponsor who paid for a post.`, n => `${n} arranged a paid appearance in a sponsored video.`, n => `${n} brought you a paid guest spot on a sponsored livestream.`],
  screen: [n => `${n} recommended you for a small paid part in a promotional film.`, n => `${n} introduced you to a casting contact who booked you for an advert.`, n => `${n} arranged a paid guest appearance at a screening.`],
  community: [n => `${n} recommended you as a paid host for a local event.`, n => `${n} introduced you to an event organiser who paid you to present an award.`, n => `${n} arranged a paid appearance at a community festival.`],
  social: [n => `${n} recommended you to an event organiser. Your guest appearance fee arrived.`, n => `${n} introduced you to a brand that paid you for a promotional shoot.`, n => `${n} brought you a paid invitation to a launch party.`, n => `${n} got you paid to host a millionaire’s divorce party.`, n => `${n} got you paid to host a lavish breakup brunch.`, n => `${n} got you paid to play matchmaker at a private singles mixer.`]
};
for (const [type, entries] of Object.entries(types)) CONNECTION_REASONS[type].push(...entries.filter(entry => typeof entry === 'function'));
function connectionIncomeType(g) {
  return Object.keys(types).find(type => types[type].includes(g.id)) || (g.powerBase === 'Music' || g.powerBase === 'Rap circles' ? 'artist' : 'social');
}
const hash = value => {
  let h = 0;
  for (const c of String(value)) h = Math.imul(h, 31) + c.charCodeAt(0) >>> 0;
  h = Math.imul(h ^ h >>> 16, 0x45d9f3b);
  h = Math.imul(h ^ h >>> 16, 0x45d9f3b);
  return (h ^ h >>> 16) >>> 0;
};
function connectionIncome(s, bonus = 0) {
  let total = 0,
    paid = 0;
  const rows = s.groups.filter(g => g.side === 'movement' && !g.audience && g.income > 0).map(g => {
    total += g.income * (g.disruption ? .5 : 1);
    const amount = Math.round(total) - paid;
    paid += amount;
    const contact = s.characters.find(c => c.id === g.leader && c.id !== 'ivan' && !['dead', 'removed'].includes(c.status)) || s.characters.find(c => c.group === g.id && c.id !== 'ivan' && !['dead', 'removed'].includes(c.status));
    const name = contact?.name || 'Your connections',
      type = connectionIncomeType(g),
      options = CONNECTION_REASONS[type];
    const order = options.map((_, i) => i).sort((a, b) => hash(`${s.seed}:${g.id}:${a}`) - hash(`${s.seed}:${g.id}:${b}`) || a - b);
    const variant = order[Math.floor(s.day / 7) % order.length];
    let detail = options[variant](name);
    if (g.disruption) detail += ' Disrupted plans cut this week’s income in half.';
    return {
      groupId: g.id,
      groupName: g.name,
      contact: contact?.name || null,
      type,
      amount,
      detail,
      variant
    };
  });
  if (!bonus) return rows;
  if (!rows.length) return [{
    groupId: 'premium',
    groupName: '♛',
    contact: null,
    type: 'premium',
    amount: bonus,
    detail: 'You got paid for appearances arranged by your connections.',
    variant: 0,
    premium: bonus
  }];
  rows.forEach((r, i) => {
    const share = Math.floor(bonus / rows.length) + (i < bonus % rows.length ? 1 : 0);
    if (share) {
      r.amount += share;
      r.premium = share;
      r.detail += ` ♛ +$${share}K.`;
    }
  });
  return rows;
}
},"artist-chart.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.ARTIST_BOOSTS = void 0;
exports.artistMomentum = artistMomentum;
exports.closeArtistWeek = closeArtistWeek;
var _musicReleases = require("./music-releases.js");
var _recognition = require("./recognition.js");
// Game momentum, independent of permanent public profile.
const ARTIST_BOOSTS = exports.ARTIST_BOOSTS = {
  breakthrough: {
    points: 300,
    days: 28
  },
  established: {
    points: 650,
    days: 35
  },
  acclaimed: {
    points: 1200,
    days: 42
  },
  icon: {
    points: 2200,
    days: 56
  },
  legacy: {
    points: 3000,
    days: 70
  }
};
const milestones = new Map(_recognition.recognitionMilestones.map(m => [m.id, m]));
const hash = text => {
  let n = 2166136261;
  for (const c of text) {
    n ^= c.charCodeAt(0);
    n = Math.imul(n, 16777619);
  }
  return (n >>> 0) / 4294967296;
};
function artistMomentum(s, activity = s.music?.week || {}, day = s.day) {
  const seen = new Set(),
    boosts = [];
  for (const r of s.annualResults || []) {
    const key = `${r.id}:${r.year}`,
      milestone = milestones.get(r.id);
    if (!r.awarded || !milestone || !Number.isFinite(r.day) || r.day > day || seen.has(key)) continue;
    seen.add(key);
    const rule = ARTIST_BOOSTS[milestone.tier] || ARTIST_BOOSTS.acclaimed,
      remaining = r.day + rule.days - day;
    if (remaining <= 0) continue;
    boosts.push({
      id: key,
      title: r.title || milestone.title,
      expires: r.day + rule.days,
      remaining,
      points: rule.points * remaining / rule.days
    });
  }
  const musicPoints = Math.max(0, activity.streams || 0) / 10000 + Math.max(0, activity.sales || 0) / 10;
  const milestonePoints = boosts.reduce((sum, b) => sum + b.points, 0);
  return {
    musicPoints,
    milestonePoints,
    points: musicPoints + milestonePoints,
    boosts
  };
}
function closeArtistWeek(s) {
  const m = s.music;
  if (m.artistChartDay === s.day) return;
  m.artistChartHistory ??= {};
  const previous = new Map((m.artistChart || []).map(r => [r.id, r.rank]));
  const week = Math.floor(s.day / 7),
    seen = new Set();
  const rows = _musicReleases.chartArtists.filter(a => !seen.has(a.name) && seen.add(a.name)).map(a => {
    const id = `artist:${a.name}`,
      base = 100 + Math.pow(hash(`${s.seed}:${id}`), 2) * 2400;
    const wave = .65 + .55 * (1 + Math.sin(week * .65 + hash(id) * Math.PI * 2)) / 2;
    return {
      id,
      name: a.name,
      artist: a.genre,
      owned: false,
      points: base * wave
    };
  });
  const momentum = artistMomentum(s);
  if (momentum.points > 0) rows.push({
    id: 'artist:player',
    name: s.characters.find(c => c.id === 'ivan')?.name || 'You',
    artist: 'Your current momentum',
    owned: true,
    ...momentum
  });
  m.artistChart = rows.sort((a, b) => b.points - a.points || a.id.localeCompare(b.id)).slice(0, 100).map((r, i) => {
    const rank = i + 1,
      last = previous.get(r.id) || null,
      old = m.artistChartHistory[r.id];
    const entry = {
      ...r,
      rank,
      last,
      peak: Math.min(old?.peak || 101, rank),
      weeks: (old?.weeks || 0) + 1,
      movement: last ? rank === last ? 'same' : rank < last ? 'up' : 'down' : old ? 'reentry' : 'new'
    };
    m.artistChartHistory[r.id] = {
      peak: entry.peak,
      weeks: entry.weeks
    };
    return entry;
  });
  m.artistChartDay = s.day;
  m.artistMomentum = momentum;
}
},"music-releases.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.chartArtists = void 0;
exports.refreshReleases = refreshReleases;
exports.releaseIdentity = releaseIdentity;
exports.songTitle = songTitle;
// Fictional releases by a broad real-artist pool, independent of campaign characters.
const scenes = {
  pop: {
    artists: ['Taylor Swift', 'Ariana Grande', 'Billie Eilish', 'Dua Lipa', 'Sabrina Carpenter', 'Bruno Mars', 'Lady Gaga', 'Harry Styles', 'Olivia Rodrigo', 'Miley Cyrus', 'Ed Sheeran', 'Chappell Roan', 'Tate McRae', 'Charli xcx', 'Addison Rae', 'Gracie Abrams', 'Lorde', 'Lana Del Rey', 'Madison Beer', 'Conan Gray', 'Troye Sivan', 'Halsey', 'Demi Lovato', 'Selena Gomez', 'Kesha', 'Katy Perry', 'Raye', 'Zara Larsson', 'Benson Boone', 'Shawn Mendes'],
    titles: ['You Can Keep the Jacket', 'I Said What I Said', 'Bad at Saying Goodbye', 'Someone You Almost Knew', 'Not Your Emergency', 'Call Me When You Mean It', 'Two Drinks Ago', 'Wish You Were Worse', 'That Was My Exit', 'Everybody But You', 'Never Liked Your Friends', 'The Way You Left It', 'Sorry About Saturday', 'Nothing to Wear', 'Borrowed Confidence', 'I Meant It Yesterday', 'Read the Room', 'You Look Better Leaving', 'A Little Too Honest', 'Tell Your Mother I Tried', 'Almost Moved On', 'Take the Long Way', 'Did You Get Home?', 'Leave Me on Read']
  },
  rap: {
    artists: ['Drake', 'Kendrick Lamar', 'Travis Scott', 'Nicki Minaj', 'Doja Cat', 'J. Cole', 'Future', 'Metro Boomin', 'Tyler, The Creator', 'A$AP Rocky', '21 Savage', 'Gunna', 'Lil Baby', 'Lil Uzi Vert', 'Playboi Carti', 'Megan Thee Stallion', 'Cardi B', 'Doechii', 'Latto', 'GloRilla', 'Ice Spice', 'Central Cee', 'Dave', 'Stormzy', 'Little Simz', 'Skepta', 'Don Toliver', 'Denzel Curry'],
    titles: ['No Plus Ones', 'Send the Invoice', 'Out of My Section', 'Paid in Full Again', 'Who Sent You?', 'Back Door Closed', 'Keep the Receipt', 'Rent Was Due', 'Different Zip Code', 'Off the Books Tonight', 'No Names in the Text', 'Had to Be There', 'Never Needed Permission', 'Keys to the Building', 'Already Outside', 'Talk to My People', 'Too Much to Explain', 'Do Not Forward', 'Last One in the Lobby', 'Price Went Up Again', 'All My Own Work', 'Nothing on Paper', 'Missed the Meeting', 'Not for Everybody']
  },
  soul: {
    artists: ['Beyoncé', 'The Weeknd', 'SZA', 'Rihanna', 'Frank Ocean', 'Summer Walker', 'Kehlani', 'Victoria Monét', 'Tyla', 'Tems', 'H.E.R.', 'Daniel Caesar', 'Giveon', 'Brent Faiyaz', 'Miguel', 'Jhené Aiko', 'Coco Jones', 'Ari Lennox', 'Muni Long', 'Usher', 'Alicia Keys', 'Leon Bridges'],
    titles: ['Your Side of the Bed', 'If You Still Have My Number', 'Stay Until the Coffee', 'Somebody Else’s Sunday', 'The Things We Don’t Say', 'Don’t Make Me Ask Twice', 'Half of What I Need', 'Only When It Rains Here', 'Let the Phone Ring', 'How You Used to Listen', 'Nothing Left to Prove', 'Until You Mean Forever', 'Come Get Your Things', 'I Can Hear You Smiling', 'You Never Stay for Breakfast', 'Make Room for Me', 'The Last Time Was Different', 'Still Have Your Key', 'Say It Without Looking Away', 'No Reason to Rush', 'Better With the Lights Off', 'What You Came Back For', 'Between Your Calls', 'We Could Leave It Here']
  },
  country: {
    artists: ['Morgan Wallen', 'Luke Combs', 'Zach Bryan', 'Kacey Musgraves', 'Chris Stapleton', 'Lainey Wilson', 'Megan Moroney', 'Kelsea Ballerini', 'Ella Langley', 'Cody Johnson', 'Tyler Childers', 'Sturgill Simpson', 'Dolly Parton', 'Miranda Lambert', 'Carrie Underwood', 'Jelly Roll', 'Post Malone', 'Shaboozey', 'Dylan Gossett', 'Koe Wetzel'],
    titles: ['Two Towns Past Sorry', 'The Truck Still Runs', 'Mama Kept the Porch Light', 'Cheaper Than a Wedding', 'Three Miles from Home', 'You Took the Good Records', 'A Bar I Don’t Go To', 'This Side of the County Line', 'The House We Never Bought', 'Nobody Leaves Here Quiet', 'A Sunday Kind of Lonely', 'That Dog Still Knows Me', 'Your Dad Was Right', 'Gas Money and Good Intentions', 'First Round on Me', 'The Long Way Through Tulsa', 'Back When We Had Nothing', 'Leave the Screen Door Open', 'Not Much of a Goodbye', 'One More Reason to Stay', 'Same Road Different Year', 'She Got the Kitchen Table', 'Somewhere Off the Interstate', 'Still Owe You a Dance']
  },
  alternative: {
    artists: ['Noah Kahan', 'Hozier', 'The 1975', 'Arctic Monkeys', 'Tame Impala', 'Paramore', 'Hayley Williams', 'Phoebe Bridgers', 'Mitski', 'Clairo', 'beabadoobee', 'Laufey', 'Japanese Breakfast', 'boygenius', 'Wet Leg', 'Fontaines D.C.', 'The Last Dinner Party', 'Wallows', 'Steve Lacy', 'Dominic Fike', 'd4vd', 'Lizzy McAlpine', 'Faye Webster', 'Ethel Cain'],
    titles: ['The Apartment Upstairs', 'Everyone’s Moving Away', 'Something Wrong With the Weather', 'Notes from the Kitchen Floor', 'I Forgot Why I Came Here', 'Your Plants Are Still Alive', 'An Inconvenient Feeling', 'Another Tuesday in November', 'Nobody at the Station', 'The Party Was Fine', 'Small Talk at the Funeral', 'Window Facing Nothing', 'The Person I Was in April', 'Good News for Someone Else', 'Leave It by the Stairs', 'Normal for a While', 'I Don’t Live There Anymore', 'You Were in the Background', 'All the Empty Chairs', 'A Very Ordinary Disaster', 'Objects in the Hallway', 'What the Neighbours Heard', 'Before We Had a Name', 'Please Don’t Fix It']
  },
  global: {
    artists: ['Bad Bunny', 'Karol G', 'Rosalía', 'Rauw Alejandro', 'Feid', 'Peso Pluma', 'Shakira', 'J Balvin', 'Maluma', 'Anitta', 'Becky G', 'Kali Uchis', 'Burna Boy', 'Wizkid', 'Davido', 'Rema', 'Ayra Starr', 'Asake', 'Omah Lay', 'Fireboy DML', 'BLACKPINK', 'BTS', 'Jung Kook', 'Jimin', 'LISA', 'JENNIE', 'Stray Kids', 'TWICE'],
    titles: ['No Me Llames Hoy', 'La Última Vez Aquí', 'Después de las Tres', 'Me Debes un Baile', 'Donde Dejaste las Llaves', 'Te Vi Llegar', 'Otro Domingo Sin Ti', 'Nada Que Explicar', 'Leave the Gate Open', 'One More Before You Go', 'Send Me Your Location', 'No Sleep Till Morning', 'Meet Me by the Water', 'Tell Me With Your Eyes', 'You Know Where I Stay', 'Don’t Wait Outside', 'Let Them Keep Talking', 'When the City Wakes Up', 'Your Favourite Mistake Again', 'Say You’re on Your Way', 'Too Late to Be Shy', 'Just for the Ride', 'We Don’t Have to Go Home', 'I Heard You the First Time']
  }
};
const chartArtists = exports.chartArtists = Object.entries(scenes).flatMap(([genre, v]) => v.artists.map(name => ({
  name,
  genre
})));
function seed(text) {
  let n = 2166136261;
  for (const c of text) {
    n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  }
  n ^= n >>> 16;
  n = Math.imul(n, 0x85ebca6b);
  n ^= n >>> 13;
  n = Math.imul(n, 0xc2b2ae35);
  return (n ^ n >>> 16) >>> 0;
}
function releaseIdentity(id) {
  const parts = id.split('-'),
    i = Number(parts.at(-1)) || 0,
    week = Number(parts[1]) || 0;
  const lead = chartArtists[(i * 37 + week * 53) % chartArtists.length];
  const peers = chartArtists.filter(a => a.genre === lead.genre && a.name !== lead.name);
  const featured = seed(id + ':feature') % 100 < 30 ? [peers[seed(id + ':guest') % peers.length].name] : [];
  return {
    leadArtist: lead.name,
    featuredArtists: featured,
    artist: lead.name + (featured.length ? ' feat. ' + featured.join(' & ') : ''),
    genre: lead.genre
  };
}
function songTitle(id, used = new Set()) {
  const {
    genre,
    leadArtist
  } = releaseIdentity(id);
  const pool = genre === 'global' ? scenes.global.artists.indexOf(leadArtist) < 12 ? scenes.global.titles : scenes.global.titles.slice(8) : scenes[genre].titles;
  const start = seed(id + ':title') % pool.length;
  for (let n = 0; n < pool.length; n++) {
    const name = pool[(start + n) % pool.length];
    if (!used.has(name)) return name;
  }
  // Conversational phrases instead of adjective/noun pairings or numbered sequels.
  const starts = ['I Wish You’d', 'You Never', 'Maybe We Should', 'I Thought You’d', 'Please Don’t', 'Why Did You', 'You Could Always', 'I Didn’t Want to', 'I Was Going to', 'You Forgot to', 'I Still Want to', 'We Could Just', 'You Said You’d', 'I Won’t', 'I Might', 'We Never'];
  const ends = ['Call Before You Leave', 'Tell Me the Whole Story', 'Come Back on Sunday', 'Say It to My Face', 'Leave the Light On', 'Wait Until Tomorrow', 'Ask Me How I’ve Been', 'Remember It Differently'];
  const total = starts.length * ends.length,
    offset = seed(id + ':fallback') % total;
  for (let n = 0; n < total; n++) {
    const x = (offset + n) % total,
      name = starts[Math.floor(x / 8)] + ' ' + ends[x % 8].toLowerCase();
    if (!used.has(name)) return name;
  }
  return pool[start];
}
function refreshReleases(m) {
  const used = new Set();
  for (const r of m.rivals) {
    Object.assign(r, releaseIdentity(r.id));
    if (r.titleVersion !== 2 || used.has(r.name)) r.name = songTitle(r.id, used);
    r.titleVersion = 2;
    used.add(r.name);
  }
  const current = new Map(m.rivals.map(r => [r.id, r]));
  for (const r of m.chart.filter(r => !r.owned)) {
    const source = current.get(r.id);
    Object.assign(r, releaseIdentity(r.id));
    r.name = source?.name || songTitle(r.id, used);
    used.add(r.name);
  }
}
},"recognition.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.careerRequirements = careerRequirements;
exports.careerWinCount = careerWinCount;
exports.recognitionMilestones = exports.milestoneTiers = void 0;
var _milestoneProjects = require("./milestone-projects.js");
var _milestoneWording = require("./milestone-wording.js");
var _recognitionNames = require("./recognition-names.js");
var _milestoneConnections = require("./milestone-connections.js");
const milestoneTiers = exports.milestoneTiers = [{
  id: 'breakthrough',
  name: 'Breakthrough',
  description: 'First selections and invitations.'
}, {
  id: 'established',
  name: 'Established',
  description: 'Bigger stages, covers and performances.'
}, {
  id: 'acclaimed',
  name: 'Acclaimed',
  description: 'Major awards and headline invitations.'
}, {
  id: 'icon',
  name: 'Icon',
  description: 'The biggest honors and global stages.'
}, {
  id: 'legacy',
  name: 'Legacy',
  description: 'A body of work built over several years.'
}];
const legacy = /Video Vanguard|Hall of Fame|Lifetime|Gershwin|Kennedy Center Honoree|Polar Music|National Medal|National Order|Academy Fellowship|Icon Award|Global Icon|Ultimate Icon|Outstanding Achievement|Outstanding Song Collection|Trustees Award|Person of the Year$|Career Retrospective|Legend Slot|Walk of Fame|Wax Figure/;
function lane(title) {
  if (/Fashion|Vogue|Met Gala|GQ Cover|Vanity Fair|Victoria's Secret/.test(title)) return 'Fashion';
  if (/Humanitarian|Peace|UNESCO|UNICEF|Ambassador|National Medal|National Order|City|State Artist|White House|Inauguration/.test(title)) return 'Cultural impact';
  if (/Cover|Selection|Freshman|DSCVR/.test(title)) return 'Media';
  if (/Set$|Concert|Performance$|Ceremony|Telecast|Residency|Halftime|Anthem|Guest|Live Lounge|COLORS|Episode|Unplugged|Debut|Membership|Tribute|Commission|Parade/.test(title)) return 'Stages';
  return 'Awards';
}
function requirements(id, title, category, tier) {
  const groups = _milestoneConnections.milestoneConnections[id];
  if (!groups) throw Error('Missing reviewed milestone connections: ' + id);
  let audience = category === 'Fashion' ? 'trendFollowers' : category === 'Media' ? 'trendFollowers' : category === 'Stages' ? 'coreFans' : 'enthusiasts';
  if (/Alternative|Mercury|Polaris|Primavera|Pitchfork|Newport/.test(title)) audience = 'liveAudience';
  const level = milestoneTiers.findIndex(x => x.id === tier),
    trust = [40, 50, 60, 72, 78][level];
  return {
    groups: [...new Set(groups)].slice(0, level === 0 ? 1 : 2),
    audiences: {
      [audience]: trust,
      ...(level >= 2 ? {
        public: trust - 5
      } : {})
    }
  };
}
const recognitionMilestones = exports.recognitionMilestones = _recognitionNames.recognitionNames.map((row, index) => {
  const tier = legacy.test(row.title) ? 'legacy' : row.source === 'Top Prestige' ? row.sourceTier === 'S+' ? 'icon' : 'acclaimed' : {
    C: 'breakthrough',
    B: 'breakthrough',
    A: 'established',
    S: 'acclaimed',
    'S+': 'icon'
  }[row.sourceTier];
  const category = lane(row.title),
    once = tier === 'legacy' || /Best New Artist|Freshman|30 Under 30|Membership|Artist on the Rise|DSCVR|Up Next|RADAR|Debut/.test(row.title);
  return {
    ...row,
    wording: _milestoneWording.milestoneWording[row.id],
    tier,
    category,
    once,
    deadline: tier === 'legacy' ? 365 : 60 + index * 17 % 290,
    ...requirements(row.id, row.title, category, tier),
    recruits: 0,
    public: 0,
    requires: [],
    hold: 0,
    careerWins: [],
    minYears: tier === 'legacy' ? 5 : 0,
    description: 'Meet the requirements by the listed date. Your career wins carry forward.'
  };
});
const byTitle = title => {
  const o = recognitionMilestones.find(o => o.title === title);
  if (!o) throw Error('Unknown recognition: ' + title);
  return o;
};
function link(title, prerequisite, count = 1) {
  byTitle(title).careerWins.push({
    ids: [byTitle(prerequisite).id],
    count
  });
}
link('Saturday Night Live Host and Musical Guest', 'Saturday Night Live Musical Guest', 2);
link('Apple Music Super Bowl Halftime Show', 'Guest in the Super Bowl Halftime Show');
link('Guest in the Super Bowl Halftime Show', 'Perform a Super Bowl Pregame Anthem');
link('Glastonbury Pyramid Stage Headline Set', 'Reading and Leeds Headline Set');
link('Coachella Headline Set', 'Bonnaroo Headline Set');
link('Sphere Residency', 'Las Vegas Residency', 2);
link('Wembley Stadium Headline Concert', 'Madison Square Garden Headline Concert', 2);
link('Madison Square Garden Headline Concert', 'The O2 Arena Headline Concert');
link('Vogue Cover', 'British Vogue Cover');
link('Met Gala Invitation', 'Vogue World Performance');
link('CFDA Fashion Awards — Fashion Icon Award', 'Vogue Cover', 2);
link('The Fashion Awards — Outstanding Achievement Award', 'The Fashion Awards — Cultural Innovator Award', 2);
link('TIME Cover', 'TIME100 Selection');
link('Grand Ole Opry Membership', 'Grand Ole Opry Debut');
link('United Nations Messenger of Peace Appointment', 'UNICEF Goodwill Ambassador Appointment', 2);
link('UNESCO Goodwill Ambassador Appointment', 'UNESCO Artist for Peace Appointment');
link('Grammy Awards — Lifetime Achievement Award', 'Grammy Awards — Album of the Year', 3);
link('Rock & Roll Hall of Fame — Performer Induction', 'Grammy Awards — Best Rock Album', 2);
link('Rock & Roll Hall of Fame — Performer Induction', 'Glastonbury Pyramid Stage Headline Set', 2);
link('Songwriters Hall of Fame — Induction', 'Grammy Awards — Song of the Year', 2);
link('Songwriters Hall of Fame — Johnny Mercer Award', 'Songwriters Hall of Fame — Induction');
link('The Ivors — Academy Fellowship', 'The Ivors — Songwriter of the Year', 3);
link('The Ivors — Outstanding Song Collection', 'The Ivors — Best Song Musically and Lyrically', 2);
link('Latin Grammy Awards — Lifetime Achievement Award', 'Latin Grammy Awards — Album of the Year', 3);
link('BRIT Awards — Global Icon', 'BRIT Awards — Artist of the Year', 3);
link('MTV Video Music Awards — Video Vanguard Award', 'MTV Video Music Awards — Video of the Year', 3);
link('CMA Awards — Willie Nelson Lifetime Achievement Award', 'CMA Awards — Entertainer of the Year', 3);
link('Glastonbury Legend Slot', 'Glastonbury Pyramid Stage Headline Set', 2);
// Other legacy honors offer a broad route through previous major wins, not a single railroad.
const major = recognitionMilestones.filter(o => ['acclaimed', 'icon'].includes(o.tier) && o.category === 'Awards').map(o => o.id);
for (const o of recognitionMilestones) {
  if (o.tier === 'legacy' && !o.careerWins.length) o.careerWins.push({
    ids: major,
    count: 5,
    label: 'Major award wins (Acclaimed or Icon tiers)'
  });
  if (o.tier === 'legacy') o.winningYears = 3;
}
// Project gates cover recording awards and live opportunities; specific flagship gates follow.
for (const o of recognitionMilestones) o.projects = (0, _milestoneProjects.milestoneProjects)(o);
const album = {
  type: 'record',
  kind: 'album',
  thisYear: true,
  rating: 8,
  count: 1
};
const track = {
  type: 'record',
  kind: 'track',
  thisYear: true,
  rating: 8,
  count: 1
};
for (const title of ['Grammy Awards — Album of the Year', 'Latin Grammy Awards — Album of the Year', 'BRIT Awards — Album of the Year', 'Mercury Prize — Album of the Year', 'Grammy Awards — Best Rock Album', 'The Ivors — Best Album']) byTitle(title).projects = [{
  ...album
}];
for (const title of ['Grammy Awards — Song of the Year', 'Grammy Awards — Record of the Year', 'Latin Grammy Awards — Song of the Year', 'The Ivors — Best Song Musically and Lyrically']) byTitle(title).projects = [{
  ...track
}];
byTitle('NPR Tiny Desk Concert').projects = [{
  type: 'record',
  kind: 'track',
  count: 2
}, {
  type: 'show',
  rating: 7,
  count: 1
}];
for (const title of ['Coachella Headline Set', 'Glastonbury Pyramid Stage Headline Set']) byTitle(title).projects = [{
  type: 'record',
  kind: 'track',
  count: 5
}, {
  type: 'tour',
  stops: 3,
  rating: 7.5,
  occupancy: .7
}];
byTitle('Apple Music Super Bowl Halftime Show').projects = [{
  type: 'record',
  kind: 'track',
  count: 3,
  streams: 1000000
}, {
  type: 'show',
  count: 3,
  capacity: 10000,
  occupancy: .8,
  rating: 8
}];
for (const title of ['Rock & Roll Hall of Fame — Performer Induction', 'Grammy Awards — Lifetime Achievement Award', 'Songwriters Hall of Fame — Induction']) byTitle(title).projects = [{
  type: 'record',
  kind: 'album',
  count: 3,
  rating: 8
}];
function careerWinCount(s, ids) {
  return new Set((s.annualResults || []).filter(r => r.awarded && ids.includes(r.id)).map(r => `${r.id}:${r.year}`)).size;
}
function careerRequirements(s, o, objectives = recognitionMilestones) {
  const year = Math.floor(Math.max(0, s.day - 1) / 365) + 1,
    checks = [];
  for (const r of o.careerWins || []) {
    const current = careerWinCount(s, r.ids);
    checks.push({
      label: `${r.label || objectives.find(x => x.id === r.ids[0])?.title || 'Career wins'}: ${current} / ${r.count} wins`,
      met: current >= r.count,
      milestoneIds: r.ids,
      current,
      required: r.count
    });
  }
  if (o.minYears) checks.push({
    label: `Career year ${year} / ${o.minYears}`,
    met: year >= o.minYears
  });
  if (o.winningYears) {
    const years = new Set((s.annualResults || []).filter(r => r.awarded && objectives.some(o => o.id === r.id)).map(r => r.year)).size;
    checks.push({
      label: `Years with a milestone win: ${years} / ${o.winningYears}`,
      met: years >= o.winningYears
    });
  }
  return checks;
}
},"milestone-projects.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.milestoneProjects = milestoneProjects;
// Simplified game gates, using projects the player can actually create.
// Genre, music-video production and third-party writing credits are not modeled yet.
function milestoneProjects(o) {
  const title = o.title,
    level = {
      breakthrough: 0,
      established: 1,
      acclaimed: 2,
      icon: 3,
      legacy: 4
    }[o.tier] ?? 1;
  const record = (kind, extra = {}) => ({
    type: 'record',
    kind,
    count: 1,
    ...extra
  });
  const annual = {
    thisYear: true,
    rating: 8
  };
  if (o.id.startsWith('award-') || o.id === 'coalition') {
    if (/Album/.test(title)) return [record('album', annual)];
    if (/Song of the Year|Record of the Year|Best .*Song|Best .*Performance|Best .*Recording/.test(title)) return [record('track', {
      ...annual,
      ...(/Solo Performance/.test(title) ? {
        solo: true
      } : {}),
      ...(/Duo\/Group Performance/.test(title) ? {
        featured: true
      } : {})
    })];
    if (/Best Music Video|Video of the Year/.test(title)) return [record('track', {
      ...annual,
      streams: 250000
    })];
    if (/Polaris Music Prize/.test(title)) return [record('album', annual)];
    if (/Entertainer of the Year/.test(title)) return [record('track', {
      count: 3,
      rating: 7.5
    }), {
      type: 'tour',
      stops: 3,
      rating: 7.5,
      occupancy: .7
    }];
    if (/New Artist/.test(title)) return [record('track', {
      ...annual,
      count: 2,
      streams: 100000
    })];
    if (/Artist of the Year|Group of the Year|Songwriter of the Year|Producer of the Year/.test(title)) return [record('track', {
      ...annual,
      count: 3,
      ...(/Group of the Year/.test(title) ? {
        featured: true
      } : {})
    })];
    // Music career honors require a body of work, in addition to their existing wins.
    if (o.tier === 'legacy' && !/Fashion|CFDA|National|Trustees|Ahmet Ertegun|Leadership/.test(title)) return [record('album', {
      count: 3,
      rating: 8
    })];
    if (/The Ivors/.test(title)) return [record('track', {
      count: 3,
      rating: 8
    })];
    return [];
  }
  if (/Song.*Commission/.test(title)) return [record('track', {
    count: 2,
    rating: 8,
    streams: 250000
  })];
  if (/Walk of Fame Star in Recording/.test(title)) return [record('album', {
    count: 3,
    rating: 8
  })];
  if (/Freshman|30 Under 30 Music|Up Next|RADAR|Artist on the Rise|DSCVR/.test(title)) return [record('track', {
    count: 2,
    rating: 7,
    streams: 25000
  })];
  // Induction is a career honor, not a stage booking despite “Ceremony” in its name.
  if (/Induction Ceremony/.test(title)) return [record('album', {
    count: 3,
    rating: 8
  })];
  if (/Headline|Residency|Legend Slot/.test(title)) return [record('track', {
    count: level >= 2 ? 5 : 3,
    rating: 7
  }), {
    type: 'tour',
    stops: level >= 2 ? 5 : 3,
    rating: level >= 2 ? 8 : 7.5,
    occupancy: level >= 2 ? .8 : .7,
    capacity: /Stadium/.test(title) ? 10000 : level >= 2 ? 2000 : 500
  }];
  if (/Performance|Perform |Concert|Kick Off Show|Ceremony|Halftime|Musical Guest|Live Lounge|Unplugged|Television Episode|Tribute|Grand Ole Opry/.test(title)) return [record('track', {
    count: level === 0 ? 1 : 2
  }), {
    type: 'show',
    count: level >= 2 ? 3 : 1,
    rating: [6.5, 7, 7.5, 8, 8][level],
    capacity: [100, 500, 2000, 10000, 10000][level],
    occupancy: level >= 2 ? .75 : .5
  }];
  // Covers, fashion invitations and civic honors retain their non-project routes.
  return [];
}
},"milestone-wording.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.milestoneWording = void 0;
// Context-specific wording for every milestone. Official display titles stay in recognition-names.js.
const milestoneWording = exports.milestoneWording = {
  "coalition": {
    "goalPhrase": "win the Grammy for Album of the Year",
    "calendarLabel": "Grammys: Album of the Year",
    "readyLine": "You’ve met the requirements to win the Grammy for Album of the Year. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Album of the Year.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Album of the Year",
    "missedLine": "We didn’t manage to win the Grammy for Album of the Year this year."
  },
  "award-002": {
    "goalPhrase": "receive the Gershwin Prize",
    "calendarLabel": "Gershwin Prize ceremony",
    "readyLine": "You’ve met the requirements to receive the Gershwin Prize. The decision is still ahead of us.",
    "achievementLine": "You received the Gershwin Prize.",
    "kind": "award",
    "managerGoalPhrase": "receive the Gershwin Prize",
    "missedLine": "We didn’t manage to receive the Gershwin Prize this year."
  },
  "award-003": {
    "goalPhrase": "win the Grammy for Record of the Year",
    "calendarLabel": "Grammys: Record of the Year",
    "readyLine": "You’ve met the requirements to win the Grammy for Record of the Year. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Record of the Year.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Record of the Year",
    "missedLine": "We didn’t manage to win the Grammy for Record of the Year this year."
  },
  "award-004": {
    "goalPhrase": "win the Grammy for Song of the Year",
    "calendarLabel": "Grammys: Song of the Year",
    "readyLine": "You’ve met the requirements to win the Grammy for Song of the Year. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Song of the Year.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Song of the Year",
    "missedLine": "We didn’t manage to win the Grammy for Song of the Year this year."
  },
  "award-005": {
    "goalPhrase": "be recognized at the Kennedy Center Honors",
    "calendarLabel": "Kennedy Center Honors",
    "readyLine": "You’ve met the requirements to be recognized at the Kennedy Center Honors. The decision is still ahead of us.",
    "achievementLine": "You were recognized at the Kennedy Center Honors.",
    "kind": "award",
    "managerGoalPhrase": "be recognized at the Kennedy Center Honors",
    "missedLine": "We didn’t manage to be recognized at the Kennedy Center Honors this year."
  },
  "award-006": {
    "goalPhrase": "receive the Polar Music Prize",
    "calendarLabel": "Polar Music Prize ceremony",
    "readyLine": "You’ve met the requirements to receive the Polar Music Prize. The decision is still ahead of us.",
    "achievementLine": "You received the Polar Music Prize.",
    "kind": "award",
    "managerGoalPhrase": "receive the Polar Music Prize",
    "missedLine": "We didn’t manage to receive the Polar Music Prize this year."
  },
  "award-007": {
    "goalPhrase": "receive the Grammy Lifetime Achievement Award",
    "calendarLabel": "Grammys: Lifetime Achievement Award",
    "readyLine": "You’ve met the requirements to receive the Grammy Lifetime Achievement Award. The decision is still ahead of us.",
    "achievementLine": "You received the Grammy Lifetime Achievement Award.",
    "kind": "award",
    "managerGoalPhrase": "receive the Grammy Lifetime Achievement Award",
    "missedLine": "We didn’t manage to receive the Grammy Lifetime Achievement Award this year."
  },
  "award-008": {
    "goalPhrase": "be inducted into the Rock & Roll Hall of Fame",
    "calendarLabel": "Rock & Roll Hall of Fame induction",
    "readyLine": "You’ve met the requirements to be inducted into the Rock & Roll Hall of Fame. The decision is still ahead of us.",
    "achievementLine": "You were inducted into the Rock & Roll Hall of Fame.",
    "kind": "award",
    "managerGoalPhrase": "be inducted into the Rock & Roll Hall of Fame",
    "missedLine": "We didn’t manage to be inducted into the Rock & Roll Hall of Fame this year."
  },
  "award-009": {
    "goalPhrase": "receive the National Medal of Arts",
    "calendarLabel": "National Medal of Arts ceremony",
    "readyLine": "You’ve met the requirements to receive the National Medal of Arts. The decision is still ahead of us.",
    "achievementLine": "You received the National Medal of Arts.",
    "kind": "award",
    "managerGoalPhrase": "receive the National Medal of Arts",
    "missedLine": "We didn’t manage to receive the National Medal of Arts this year."
  },
  "award-010": {
    "goalPhrase": "win the Johnny Mercer Award from the Songwriters Hall of Fame",
    "calendarLabel": "Songwriters Hall of Fame: Johnny Mercer Award",
    "readyLine": "You’ve met the requirements to win the Johnny Mercer Award from the Songwriters Hall of Fame. The decision is still ahead of us.",
    "achievementLine": "You won the Johnny Mercer Award from the Songwriters Hall of Fame.",
    "kind": "award",
    "managerGoalPhrase": "win the Johnny Mercer Award from the Songwriters Hall of Fame",
    "missedLine": "We didn’t manage to win the Johnny Mercer Award from the Songwriters Hall of Fame this year."
  },
  "award-011": {
    "goalPhrase": "become a Fellow of the Ivors Academy",
    "calendarLabel": "Ivors Academy Fellowship",
    "readyLine": "You’ve met the requirements to become a Fellow of the Ivors Academy. The decision is still ahead of us.",
    "achievementLine": "You became a Fellow of the Ivors Academy.",
    "kind": "award",
    "managerGoalPhrase": "become a Fellow of the Ivors Academy",
    "missedLine": "We didn’t manage to become a Fellow of the Ivors Academy this year."
  },
  "award-012": {
    "goalPhrase": "win the Grammy for Best New Artist",
    "calendarLabel": "Grammys: Best New Artist",
    "readyLine": "You’ve met the requirements to win the Grammy for Best New Artist. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best New Artist.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best New Artist",
    "missedLine": "We didn’t manage to win the Grammy for Best New Artist this year."
  },
  "award-013": {
    "goalPhrase": "receive the Grammy Trustees Award",
    "calendarLabel": "Grammys: Trustees Award",
    "readyLine": "You’ve met the requirements to receive the Grammy Trustees Award. The decision is still ahead of us.",
    "achievementLine": "You received the Grammy Trustees Award.",
    "kind": "award",
    "managerGoalPhrase": "receive the Grammy Trustees Award",
    "missedLine": "We didn’t manage to receive the Grammy Trustees Award this year."
  },
  "award-014": {
    "goalPhrase": "win the Musical Excellence Award from the Rock & Roll Hall of Fame",
    "calendarLabel": "Rock & Roll Hall of Fame: Musical Excellence Award",
    "readyLine": "You’ve met the requirements to win the Musical Excellence Award from the Rock & Roll Hall of Fame. The decision is still ahead of us.",
    "achievementLine": "You won the Musical Excellence Award from the Rock & Roll Hall of Fame.",
    "kind": "award",
    "managerGoalPhrase": "win the Musical Excellence Award from the Rock & Roll Hall of Fame",
    "missedLine": "We didn’t manage to win the Musical Excellence Award from the Rock & Roll Hall of Fame this year."
  },
  "award-015": {
    "goalPhrase": "win the Musical Influence Award from the Rock & Roll Hall of Fame",
    "calendarLabel": "Rock & Roll Hall of Fame: Musical Influence Award",
    "readyLine": "You’ve met the requirements to win the Musical Influence Award from the Rock & Roll Hall of Fame. The decision is still ahead of us.",
    "achievementLine": "You won the Musical Influence Award from the Rock & Roll Hall of Fame.",
    "kind": "award",
    "managerGoalPhrase": "win the Musical Influence Award from the Rock & Roll Hall of Fame",
    "missedLine": "We didn’t manage to win the Musical Influence Award from the Rock & Roll Hall of Fame this year."
  },
  "award-016": {
    "goalPhrase": "be inducted into the Songwriters Hall of Fame",
    "calendarLabel": "Songwriters Hall of Fame induction",
    "readyLine": "You’ve met the requirements to be inducted into the Songwriters Hall of Fame. The decision is still ahead of us.",
    "achievementLine": "You were inducted into the Songwriters Hall of Fame.",
    "kind": "award",
    "managerGoalPhrase": "be inducted into the Songwriters Hall of Fame",
    "missedLine": "We didn’t manage to be inducted into the Songwriters Hall of Fame this year."
  },
  "award-017": {
    "goalPhrase": "win the BRIT Award for Global Icon",
    "calendarLabel": "BRIT Awards: Global Icon",
    "readyLine": "You’ve met the requirements to win the BRIT Award for Global Icon. The decision is still ahead of us.",
    "achievementLine": "You won the BRIT Award for Global Icon.",
    "kind": "award",
    "managerGoalPhrase": "win the BRIT Award for Global Icon",
    "missedLine": "We didn’t manage to win the BRIT Award for Global Icon this year."
  },
  "award-018": {
    "goalPhrase": "win the Grammy for Producer of the Year, Non-Classical",
    "calendarLabel": "Grammys: Producer of the Year, Non-Classical",
    "readyLine": "You’ve met the requirements to win the Grammy for Producer of the Year, Non-Classical. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Producer of the Year, Non-Classical.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Producer of the Year, Non-Classical",
    "missedLine": "We didn’t manage to win the Grammy for Producer of the Year, Non-Classical this year."
  },
  "award-019": {
    "goalPhrase": "win the Grammy for Songwriter of the Year, Non-Classical",
    "calendarLabel": "Grammys: Songwriter of the Year, Non-Classical",
    "readyLine": "You’ve met the requirements to win the Grammy for Songwriter of the Year, Non-Classical. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Songwriter of the Year, Non-Classical.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Songwriter of the Year, Non-Classical",
    "missedLine": "We didn’t manage to win the Grammy for Songwriter of the Year, Non-Classical this year."
  },
  "award-020": {
    "goalPhrase": "receive a national order for my work in music or culture",
    "calendarLabel": "National order ceremony",
    "readyLine": "You’ve met the requirements to receive a national order for your work in music or culture. The decision is still ahead of us.",
    "achievementLine": "You received a national order for your work in music or culture.",
    "kind": "award",
    "managerGoalPhrase": "receive a national order for your work in music or culture",
    "missedLine": "We didn’t manage to receive a national order for your work in music or culture this year."
  },
  "award-021": {
    "goalPhrase": "win the Latin Grammy for Album of the Year",
    "calendarLabel": "Latin Grammys: Album of the Year",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Album of the Year. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Album of the Year.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Album of the Year",
    "missedLine": "We didn’t manage to win the Latin Grammy for Album of the Year this year."
  },
  "award-022": {
    "goalPhrase": "win the Latin Grammy for Record of the Year",
    "calendarLabel": "Latin Grammys: Record of the Year",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Record of the Year. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Record of the Year.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Record of the Year",
    "missedLine": "We didn’t manage to win the Latin Grammy for Record of the Year this year."
  },
  "award-023": {
    "goalPhrase": "win the Latin Grammy for Song of the Year",
    "calendarLabel": "Latin Grammys: Song of the Year",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Song of the Year. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Song of the Year.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Song of the Year",
    "missedLine": "We didn’t manage to win the Latin Grammy for Song of the Year this year."
  },
  "award-024": {
    "goalPhrase": "be named MusiCares Person of the Year",
    "calendarLabel": "MusiCares Person of the Year",
    "readyLine": "You’ve met the requirements to be named MusiCares Person of the Year. The decision is still ahead of us.",
    "achievementLine": "You were named MusiCares Person of the Year.",
    "kind": "award",
    "managerGoalPhrase": "be named MusiCares Person of the Year",
    "missedLine": "We didn’t manage to be named MusiCares Person of the Year this year."
  },
  "award-025": {
    "goalPhrase": "win the Ahmet Ertegun Award from the Rock & Roll Hall of Fame",
    "calendarLabel": "Rock & Roll Hall of Fame: Ahmet Ertegun Award",
    "readyLine": "You’ve met the requirements to win the Ahmet Ertegun Award from the Rock & Roll Hall of Fame. The decision is still ahead of us.",
    "achievementLine": "You won the Ahmet Ertegun Award from the Rock & Roll Hall of Fame.",
    "kind": "award",
    "managerGoalPhrase": "win the Ahmet Ertegun Award from the Rock & Roll Hall of Fame",
    "missedLine": "We didn’t manage to win the Ahmet Ertegun Award from the Rock & Roll Hall of Fame this year."
  },
  "award-026": {
    "goalPhrase": "win the Ivor Novello Award for Outstanding Song Collection",
    "calendarLabel": "The Ivors: Outstanding Song Collection",
    "readyLine": "You’ve met the requirements to win the Ivor Novello Award for Outstanding Song Collection. The decision is still ahead of us.",
    "achievementLine": "You won the Ivor Novello Award for Outstanding Song Collection.",
    "kind": "award",
    "managerGoalPhrase": "win the Ivor Novello Award for Outstanding Song Collection",
    "missedLine": "We didn’t manage to win the Ivor Novello Award for Outstanding Song Collection this year."
  },
  "award-027": {
    "goalPhrase": "win the Ivor Novello Award for Songwriter of the Year",
    "calendarLabel": "The Ivors: Songwriter of the Year",
    "readyLine": "You’ve met the requirements to win the Ivor Novello Award for Songwriter of the Year. The decision is still ahead of us.",
    "achievementLine": "You won the Ivor Novello Award for Songwriter of the Year.",
    "kind": "award",
    "managerGoalPhrase": "win the Ivor Novello Award for Songwriter of the Year",
    "missedLine": "We didn’t manage to win the Ivor Novello Award for Songwriter of the Year this year."
  },
  "award-028": {
    "goalPhrase": "be named Latin Grammy Person of the Year",
    "calendarLabel": "Latin Grammy Person of the Year",
    "readyLine": "You’ve met the requirements to be named Latin Grammy Person of the Year. The decision is still ahead of us.",
    "achievementLine": "You were named Latin Grammy Person of the Year.",
    "kind": "award",
    "managerGoalPhrase": "be named Latin Grammy Person of the Year",
    "missedLine": "We didn’t manage to be named Latin Grammy Person of the Year this year."
  },
  "award-029": {
    "goalPhrase": "win the Mercury Prize for Album of the Year",
    "calendarLabel": "Mercury Prize ceremony",
    "readyLine": "You’ve met the requirements to win the Mercury Prize for Album of the Year. The decision is still ahead of us.",
    "achievementLine": "You won the Mercury Prize for Album of the Year.",
    "kind": "award",
    "managerGoalPhrase": "win the Mercury Prize for Album of the Year",
    "missedLine": "We didn’t manage to win the Mercury Prize for Album of the Year this year."
  },
  "award-030": {
    "goalPhrase": "win the Ivor Novello Award for Best Song Musically and Lyrically",
    "calendarLabel": "The Ivors: Best Song Musically and Lyrically",
    "readyLine": "You’ve met the requirements to win the Ivor Novello Award for Best Song Musically and Lyrically. The decision is still ahead of us.",
    "achievementLine": "You won the Ivor Novello Award for Best Song Musically and Lyrically.",
    "kind": "award",
    "managerGoalPhrase": "win the Ivor Novello Award for Best Song Musically and Lyrically",
    "missedLine": "We didn’t manage to win the Ivor Novello Award for Best Song Musically and Lyrically this year."
  },
  "award-031": {
    "goalPhrase": "receive the Icon Award at the Ivors",
    "calendarLabel": "The Ivors: Icon Award",
    "readyLine": "You’ve met the requirements to receive the Icon Award at the Ivors. The decision is still ahead of us.",
    "achievementLine": "You received the Icon Award at the Ivors.",
    "kind": "award",
    "managerGoalPhrase": "receive the Icon Award at the Ivors",
    "missedLine": "We didn’t manage to receive the Icon Award at the Ivors this year."
  },
  "award-032": {
    "goalPhrase": "win the BRIT Award for Album of the Year",
    "calendarLabel": "BRIT Awards: Album of the Year",
    "readyLine": "You’ve met the requirements to win the BRIT Award for Album of the Year. The decision is still ahead of us.",
    "achievementLine": "You won the BRIT Award for Album of the Year.",
    "kind": "award",
    "managerGoalPhrase": "win the BRIT Award for Album of the Year",
    "missedLine": "We didn’t manage to win the BRIT Award for Album of the Year this year."
  },
  "award-033": {
    "goalPhrase": "win the Grammy for Best Rap Album",
    "calendarLabel": "Grammys: Best Rap Album",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Rap Album. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Rap Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Rap Album",
    "missedLine": "We didn’t manage to win the Grammy for Best Rap Album this year."
  },
  "award-034": {
    "goalPhrase": "receive the Latin Grammy Lifetime Achievement Award",
    "calendarLabel": "Latin Grammys: Lifetime Achievement Award",
    "readyLine": "You’ve met the requirements to receive the Latin Grammy Lifetime Achievement Award. The decision is still ahead of us.",
    "achievementLine": "You received the Latin Grammy Lifetime Achievement Award.",
    "kind": "award",
    "managerGoalPhrase": "receive the Latin Grammy Lifetime Achievement Award",
    "missedLine": "We didn’t manage to receive the Latin Grammy Lifetime Achievement Award this year."
  },
  "award-035": {
    "goalPhrase": "win the Ivor Novello Award for Best Album",
    "calendarLabel": "The Ivors: Best Album",
    "readyLine": "You’ve met the requirements to win the Ivor Novello Award for Best Album. The decision is still ahead of us.",
    "achievementLine": "You won the Ivor Novello Award for Best Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Ivor Novello Award for Best Album",
    "missedLine": "We didn’t manage to win the Ivor Novello Award for Best Album this year."
  },
  "award-036": {
    "goalPhrase": "receive the Special International Award at the Ivors",
    "calendarLabel": "The Ivors: Special International Award",
    "readyLine": "You’ve met the requirements to receive the Special International Award at the Ivors. The decision is still ahead of us.",
    "achievementLine": "You received the Special International Award at the Ivors.",
    "kind": "award",
    "managerGoalPhrase": "receive the Special International Award at the Ivors",
    "missedLine": "We didn’t manage to receive the Special International Award at the Ivors this year."
  },
  "award-037": {
    "goalPhrase": "win the BRIT Award for Artist of the Year",
    "calendarLabel": "BRIT Awards: Artist of the Year",
    "readyLine": "You’ve met the requirements to win the BRIT Award for Artist of the Year. The decision is still ahead of us.",
    "achievementLine": "You won the BRIT Award for Artist of the Year.",
    "kind": "award",
    "managerGoalPhrase": "win the BRIT Award for Artist of the Year",
    "missedLine": "We didn’t manage to win the BRIT Award for Artist of the Year this year."
  },
  "award-038": {
    "goalPhrase": "win the Fashion Icon Award at the CFDA Fashion Awards",
    "calendarLabel": "CFDA Fashion Awards: Fashion Icon Award",
    "readyLine": "You’ve met the requirements to win the Fashion Icon Award at the CFDA Fashion Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Fashion Icon Award at the CFDA Fashion Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Fashion Icon Award at the CFDA Fashion Awards",
    "missedLine": "We didn’t manage to win the Fashion Icon Award at the CFDA Fashion Awards this year."
  },
  "award-039": {
    "goalPhrase": "win the Grammy for Best Pop Solo Performance",
    "calendarLabel": "Grammys: Best Pop Solo Performance",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Pop Solo Performance. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Pop Solo Performance.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Pop Solo Performance",
    "missedLine": "We didn’t manage to win the Grammy for Best Pop Solo Performance this year."
  },
  "award-040": {
    "goalPhrase": "win the Grammy for Best Pop Vocal Album",
    "calendarLabel": "Grammys: Best Pop Vocal Album",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Pop Vocal Album. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Pop Vocal Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Pop Vocal Album",
    "missedLine": "We didn’t manage to win the Grammy for Best Pop Vocal Album this year."
  },
  "award-041": {
    "goalPhrase": "win the Grammy for Best R&B Album",
    "calendarLabel": "Grammys: Best R&B Album",
    "readyLine": "You’ve met the requirements to win the Grammy for Best R&B Album. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best R&B Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best R&B Album",
    "missedLine": "We didn’t manage to win the Grammy for Best R&B Album this year."
  },
  "award-042": {
    "goalPhrase": "win the Ivor Novello Award for Best Contemporary Song",
    "calendarLabel": "The Ivors: Best Contemporary Song",
    "readyLine": "You’ve met the requirements to win the Ivor Novello Award for Best Contemporary Song. The decision is still ahead of us.",
    "achievementLine": "You won the Ivor Novello Award for Best Contemporary Song.",
    "kind": "award",
    "managerGoalPhrase": "win the Ivor Novello Award for Best Contemporary Song",
    "missedLine": "We didn’t manage to win the Ivor Novello Award for Best Contemporary Song this year."
  },
  "award-043": {
    "goalPhrase": "receive the Visionary Award at the Ivors",
    "calendarLabel": "The Ivors: Visionary Award",
    "readyLine": "You’ve met the requirements to receive the Visionary Award at the Ivors. The decision is still ahead of us.",
    "achievementLine": "You received the Visionary Award at the Ivors.",
    "kind": "award",
    "managerGoalPhrase": "receive the Visionary Award at the Ivors",
    "missedLine": "We didn’t manage to receive the Visionary Award at the Ivors this year."
  },
  "award-044": {
    "goalPhrase": "win the Ultimate Icon Award at the BET Awards",
    "calendarLabel": "BET Awards: Ultimate Icon Award",
    "readyLine": "You’ve met the requirements to win the Ultimate Icon Award at the BET Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Ultimate Icon Award at the BET Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Ultimate Icon Award at the BET Awards",
    "missedLine": "We didn’t manage to win the Ultimate Icon Award at the BET Awards this year."
  },
  "award-045": {
    "goalPhrase": "win the BRIT Award for Group of the Year",
    "calendarLabel": "BRIT Awards: Group of the Year",
    "readyLine": "You’ve met the requirements to win the BRIT Award for Group of the Year. The decision is still ahead of us.",
    "achievementLine": "You won the BRIT Award for Group of the Year.",
    "kind": "award",
    "managerGoalPhrase": "win the BRIT Award for Group of the Year",
    "missedLine": "We didn’t manage to win the BRIT Award for Group of the Year this year."
  },
  "award-046": {
    "goalPhrase": "win the Grammy for Best Country Album",
    "calendarLabel": "Grammys: Best Country Album",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Country Album. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Country Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Country Album",
    "missedLine": "We didn’t manage to win the Grammy for Best Country Album this year."
  },
  "award-047": {
    "goalPhrase": "win the Grammy for Best Pop Duo/Group Performance",
    "calendarLabel": "Grammys: Best Pop Duo/Group Performance",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Pop Duo/Group Performance. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Pop Duo/Group Performance.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Pop Duo/Group Performance",
    "missedLine": "We didn’t manage to win the Grammy for Best Pop Duo/Group Performance this year."
  },
  "award-048": {
    "goalPhrase": "win the Grammy for Best R&B Song",
    "calendarLabel": "Grammys: Best R&B Song",
    "readyLine": "You’ve met the requirements to win the Grammy for Best R&B Song. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best R&B Song.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best R&B Song",
    "missedLine": "We didn’t manage to win the Grammy for Best R&B Song this year."
  },
  "award-049": {
    "goalPhrase": "win the Grammy for Best Rap Song",
    "calendarLabel": "Grammys: Best Rap Song",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Rap Song. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Rap Song.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Rap Song",
    "missedLine": "We didn’t manage to win the Grammy for Best Rap Song this year."
  },
  "award-050": {
    "goalPhrase": "win the Latin Grammy for Best New Artist",
    "calendarLabel": "Latin Grammys: Best New Artist",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best New Artist. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best New Artist.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best New Artist",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best New Artist this year."
  },
  "award-051": {
    "goalPhrase": "receive the Latin Grammy Trustees Award",
    "calendarLabel": "Latin Grammys: Trustees Award",
    "readyLine": "You’ve met the requirements to receive the Latin Grammy Trustees Award. The decision is still ahead of us.",
    "achievementLine": "You received the Latin Grammy Trustees Award.",
    "kind": "award",
    "managerGoalPhrase": "receive the Latin Grammy Trustees Award",
    "missedLine": "We didn’t manage to receive the Latin Grammy Trustees Award this year."
  },
  "award-052": {
    "goalPhrase": "win the Video Vanguard Award at the MTV Video Music Awards",
    "calendarLabel": "MTV Video Music Awards: Video Vanguard Award",
    "readyLine": "You’ve met the requirements to win the Video Vanguard Award at the MTV Video Music Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Video Vanguard Award at the MTV Video Music Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Video Vanguard Award at the MTV Video Music Awards",
    "missedLine": "We didn’t manage to win the Video Vanguard Award at the MTV Video Music Awards this year."
  },
  "award-053": {
    "goalPhrase": "win the Pioneer Award from the Songwriters Hall of Fame",
    "calendarLabel": "Songwriters Hall of Fame: Pioneer Award",
    "readyLine": "You’ve met the requirements to win the Pioneer Award from the Songwriters Hall of Fame. The decision is still ahead of us.",
    "achievementLine": "You won the Pioneer Award from the Songwriters Hall of Fame.",
    "kind": "award",
    "managerGoalPhrase": "win the Pioneer Award from the Songwriters Hall of Fame",
    "missedLine": "We didn’t manage to win the Pioneer Award from the Songwriters Hall of Fame this year."
  },
  "award-054": {
    "goalPhrase": "win the Visionary Leadership Award from the Songwriters Hall of Fame",
    "calendarLabel": "Songwriters Hall of Fame: Visionary Leadership Award",
    "readyLine": "You’ve met the requirements to win the Visionary Leadership Award from the Songwriters Hall of Fame. The decision is still ahead of us.",
    "achievementLine": "You won the Visionary Leadership Award from the Songwriters Hall of Fame.",
    "kind": "award",
    "managerGoalPhrase": "win the Visionary Leadership Award from the Songwriters Hall of Fame",
    "missedLine": "We didn’t manage to win the Visionary Leadership Award from the Songwriters Hall of Fame this year."
  },
  "award-055": {
    "goalPhrase": "be inducted into the ARIA Hall of Fame",
    "calendarLabel": "ARIA Hall of Fame induction",
    "readyLine": "You’ve met the requirements to be inducted into the ARIA Hall of Fame. The decision is still ahead of us.",
    "achievementLine": "You were inducted into the ARIA Hall of Fame.",
    "kind": "award",
    "managerGoalPhrase": "be inducted into the ARIA Hall of Fame",
    "missedLine": "We didn’t manage to be inducted into the ARIA Hall of Fame this year."
  },
  "award-056": {
    "goalPhrase": "win the Lifetime Achievement Award at the BET Awards",
    "calendarLabel": "BET Awards: Lifetime Achievement Award",
    "readyLine": "You’ve met the requirements to win the Lifetime Achievement Award at the BET Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Lifetime Achievement Award at the BET Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Lifetime Achievement Award at the BET Awards",
    "missedLine": "We didn’t manage to win the Lifetime Achievement Award at the BET Awards this year."
  },
  "award-057": {
    "goalPhrase": "win the BRIT Award for Song of the Year",
    "calendarLabel": "BRIT Awards: Song of the Year",
    "readyLine": "You’ve met the requirements to win the BRIT Award for Song of the Year. The decision is still ahead of us.",
    "achievementLine": "You won the BRIT Award for Song of the Year.",
    "kind": "award",
    "managerGoalPhrase": "win the BRIT Award for Song of the Year",
    "missedLine": "We didn’t manage to win the BRIT Award for Song of the Year this year."
  },
  "award-058": {
    "goalPhrase": "win the Willie Nelson Lifetime Achievement Award at the CMA Awards",
    "calendarLabel": "CMA Awards: Willie Nelson Lifetime Achievement Award",
    "readyLine": "You’ve met the requirements to win the Willie Nelson Lifetime Achievement Award at the CMA Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Willie Nelson Lifetime Achievement Award at the CMA Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Willie Nelson Lifetime Achievement Award at the CMA Awards",
    "missedLine": "We didn’t manage to win the Willie Nelson Lifetime Achievement Award at the CMA Awards this year."
  },
  "award-059": {
    "goalPhrase": "win the Grammy for Best Alternative Music Album",
    "calendarLabel": "Grammys: Best Alternative Music Album",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Alternative Music Album. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Alternative Music Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Alternative Music Album",
    "missedLine": "We didn’t manage to win the Grammy for Best Alternative Music Album this year."
  },
  "award-060": {
    "goalPhrase": "win the Grammy for Best Country Song",
    "calendarLabel": "Grammys: Best Country Song",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Country Song. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Country Song.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Country Song",
    "missedLine": "We didn’t manage to win the Grammy for Best Country Song this year."
  },
  "award-061": {
    "goalPhrase": "win the Grammy for Best Música Urbana Album",
    "calendarLabel": "Grammys: Best Música Urbana Album",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Música Urbana Album. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Música Urbana Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Música Urbana Album",
    "missedLine": "We didn’t manage to win the Grammy for Best Música Urbana Album this year."
  },
  "award-062": {
    "goalPhrase": "win the Grammy for Best R&B Performance",
    "calendarLabel": "Grammys: Best R&B Performance",
    "readyLine": "You’ve met the requirements to win the Grammy for Best R&B Performance. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best R&B Performance.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best R&B Performance",
    "missedLine": "We didn’t manage to win the Grammy for Best R&B Performance this year."
  },
  "award-063": {
    "goalPhrase": "win the Grammy for Best Rap Performance",
    "calendarLabel": "Grammys: Best Rap Performance",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Rap Performance. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Rap Performance.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Rap Performance",
    "missedLine": "We didn’t manage to win the Grammy for Best Rap Performance this year."
  },
  "award-064": {
    "goalPhrase": "win the Grammy for Best Rock Album",
    "calendarLabel": "Grammys: Best Rock Album",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Rock Album. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Rock Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Rock Album",
    "missedLine": "We didn’t manage to win the Grammy for Best Rock Album this year."
  },
  "award-065": {
    "goalPhrase": "be inducted into the Canadian Music Hall of Fame",
    "calendarLabel": "Canadian Music Hall of Fame induction",
    "readyLine": "You’ve met the requirements to be inducted into the Canadian Music Hall of Fame. The decision is still ahead of us.",
    "achievementLine": "You were inducted into the Canadian Music Hall of Fame.",
    "kind": "award",
    "managerGoalPhrase": "be inducted into the Canadian Music Hall of Fame",
    "missedLine": "We didn’t manage to be inducted into the Canadian Music Hall of Fame this year."
  },
  "award-066": {
    "goalPhrase": "win the Polaris Music Prize",
    "calendarLabel": "Polaris Music Prize ceremony",
    "readyLine": "You’ve met the requirements to win the Polaris Music Prize. The decision is still ahead of us.",
    "achievementLine": "You won the Polaris Music Prize.",
    "kind": "award",
    "managerGoalPhrase": "win the Polaris Music Prize",
    "missedLine": "We didn’t manage to win the Polaris Music Prize this year."
  },
  "award-067": {
    "goalPhrase": "win the Howie Richmond Hitmaker Award from the Songwriters Hall of Fame",
    "calendarLabel": "Songwriters Hall of Fame: Howie Richmond Hitmaker Award",
    "readyLine": "You’ve met the requirements to win the Howie Richmond Hitmaker Award from the Songwriters Hall of Fame. The decision is still ahead of us.",
    "achievementLine": "You won the Howie Richmond Hitmaker Award from the Songwriters Hall of Fame.",
    "kind": "award",
    "managerGoalPhrase": "win the Howie Richmond Hitmaker Award from the Songwriters Hall of Fame",
    "missedLine": "We didn’t manage to win the Howie Richmond Hitmaker Award from the Songwriters Hall of Fame this year."
  },
  "award-068": {
    "goalPhrase": "win the Icon Award at the American Music Awards",
    "calendarLabel": "American Music Awards: Icon Award",
    "readyLine": "You’ve met the requirements to win the Icon Award at the American Music Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Icon Award at the American Music Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Icon Award at the American Music Awards",
    "missedLine": "We didn’t manage to win the Icon Award at the American Music Awards this year."
  },
  "award-069": {
    "goalPhrase": "win the Lifetime Achievement Award at the American Music Awards",
    "calendarLabel": "American Music Awards: Lifetime Achievement Award",
    "readyLine": "You’ve met the requirements to win the Lifetime Achievement Award at the American Music Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Lifetime Achievement Award at the American Music Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Lifetime Achievement Award at the American Music Awards",
    "missedLine": "We didn’t manage to win the Lifetime Achievement Award at the American Music Awards this year."
  },
  "award-070": {
    "goalPhrase": "win the Entertainer of the Year at the CMA Awards",
    "calendarLabel": "CMA Awards: Entertainer of the Year",
    "readyLine": "You’ve met the requirements to win the Entertainer of the Year at the CMA Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Entertainer of the Year at the CMA Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Entertainer of the Year at the CMA Awards",
    "missedLine": "We didn’t manage to win the Entertainer of the Year at the CMA Awards this year."
  },
  "award-071": {
    "goalPhrase": "win the Grammy for Best African Music Performance",
    "calendarLabel": "Grammys: Best African Music Performance",
    "readyLine": "You’ve met the requirements to win the Grammy for Best African Music Performance. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best African Music Performance.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best African Music Performance",
    "missedLine": "We didn’t manage to win the Grammy for Best African Music Performance this year."
  },
  "award-072": {
    "goalPhrase": "win the Grammy for Best Dance/Electronic Album",
    "calendarLabel": "Grammys: Best Dance/Electronic Album",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Dance/Electronic Album. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Dance/Electronic Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Dance/Electronic Album",
    "missedLine": "We didn’t manage to win the Grammy for Best Dance/Electronic Album this year."
  },
  "award-073": {
    "goalPhrase": "win the Grammy for Best Global Music Album",
    "calendarLabel": "Grammys: Best Global Music Album",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Global Music Album. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Global Music Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Global Music Album",
    "missedLine": "We didn’t manage to win the Grammy for Best Global Music Album this year."
  },
  "award-074": {
    "goalPhrase": "win the Grammy for Best Latin Pop Album",
    "calendarLabel": "Grammys: Best Latin Pop Album",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Latin Pop Album. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Latin Pop Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Latin Pop Album",
    "missedLine": "We didn’t manage to win the Grammy for Best Latin Pop Album this year."
  },
  "award-075": {
    "goalPhrase": "win the Grammy for Best Melodic Rap Performance",
    "calendarLabel": "Grammys: Best Melodic Rap Performance",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Melodic Rap Performance. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Melodic Rap Performance.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Melodic Rap Performance",
    "missedLine": "We didn’t manage to win the Grammy for Best Melodic Rap Performance this year."
  },
  "award-076": {
    "goalPhrase": "win the Grammy for Best Music Video",
    "calendarLabel": "Grammys: Best Music Video",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Music Video. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Music Video.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Music Video",
    "missedLine": "We didn’t manage to win the Grammy for Best Music Video this year."
  },
  "award-077": {
    "goalPhrase": "win the Grammy for Best Progressive R&B Album",
    "calendarLabel": "Grammys: Best Progressive R&B Album",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Progressive R&B Album. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Progressive R&B Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Progressive R&B Album",
    "missedLine": "We didn’t manage to win the Grammy for Best Progressive R&B Album this year."
  },
  "award-078": {
    "goalPhrase": "win the Grammy for Best Rock Song",
    "calendarLabel": "Grammys: Best Rock Song",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Rock Song. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Rock Song.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Rock Song",
    "missedLine": "We didn’t manage to win the Grammy for Best Rock Song this year."
  },
  "award-079": {
    "goalPhrase": "win the Latin Grammy for Best Alternative Music Album",
    "calendarLabel": "Latin Grammys: Best Alternative Music Album",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Alternative Music Album. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Alternative Music Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Alternative Music Album",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Alternative Music Album this year."
  },
  "award-080": {
    "goalPhrase": "win the Latin Grammy for Best Alternative Song",
    "calendarLabel": "Latin Grammys: Best Alternative Song",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Alternative Song. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Alternative Song.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Alternative Song",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Alternative Song this year."
  },
  "award-081": {
    "goalPhrase": "win the Latin Grammy for Best Contemporary Pop Vocal Album",
    "calendarLabel": "Latin Grammys: Best Contemporary Pop Vocal Album",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Contemporary Pop Vocal Album. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Contemporary Pop Vocal Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Contemporary Pop Vocal Album",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Contemporary Pop Vocal Album this year."
  },
  "award-082": {
    "goalPhrase": "win the Latin Grammy for Best Merengue/Bachata Album",
    "calendarLabel": "Latin Grammys: Best Merengue/Bachata Album",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Merengue/Bachata Album. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Merengue/Bachata Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Merengue/Bachata Album",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Merengue/Bachata Album this year."
  },
  "award-083": {
    "goalPhrase": "win the Latin Grammy for Best Pop Song",
    "calendarLabel": "Latin Grammys: Best Pop Song",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Pop Song. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Pop Song.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Pop Song",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Pop Song this year."
  },
  "award-084": {
    "goalPhrase": "win the Latin Grammy for Best Portuguese Language Contemporary Pop Album",
    "calendarLabel": "Latin Grammys: Best Portuguese Language Contemporary Pop Album",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Portuguese Language Contemporary Pop Album. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Portuguese Language Contemporary Pop Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Portuguese Language Contemporary Pop Album",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Portuguese Language Contemporary Pop Album this year."
  },
  "award-085": {
    "goalPhrase": "win the Latin Grammy for Best Portuguese Language Rock or Alternative Album",
    "calendarLabel": "Latin Grammys: Best Portuguese Language Rock or Alternative Album",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Portuguese Language Rock or Alternative Album. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Portuguese Language Rock or Alternative Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Portuguese Language Rock or Alternative Album",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Portuguese Language Rock or Alternative Album this year."
  },
  "award-086": {
    "goalPhrase": "win the Latin Grammy for Best Portuguese Language Song",
    "calendarLabel": "Latin Grammys: Best Portuguese Language Song",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Portuguese Language Song. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Portuguese Language Song.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Portuguese Language Song",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Portuguese Language Song this year."
  },
  "award-087": {
    "goalPhrase": "win the Latin Grammy for Best Rap/Hip Hop Song",
    "calendarLabel": "Latin Grammys: Best Rap/Hip Hop Song",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Rap/Hip Hop Song. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Rap/Hip Hop Song.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Rap/Hip Hop Song",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Rap/Hip Hop Song this year."
  },
  "award-088": {
    "goalPhrase": "win the Latin Grammy for Best Reggaeton Performance",
    "calendarLabel": "Latin Grammys: Best Reggaeton Performance",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Reggaeton Performance. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Reggaeton Performance.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Reggaeton Performance",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Reggaeton Performance this year."
  },
  "award-089": {
    "goalPhrase": "win the Latin Grammy for Best Salsa Album",
    "calendarLabel": "Latin Grammys: Best Salsa Album",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Salsa Album. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Salsa Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Salsa Album",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Salsa Album this year."
  },
  "award-090": {
    "goalPhrase": "win the Latin Grammy for Best Singer-Songwriter Album",
    "calendarLabel": "Latin Grammys: Best Singer-Songwriter Album",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Singer-Songwriter Album. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Singer-Songwriter Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Singer-Songwriter Album",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Singer-Songwriter Album this year."
  },
  "award-091": {
    "goalPhrase": "win the Latin Grammy for Best Traditional Pop Vocal Album",
    "calendarLabel": "Latin Grammys: Best Traditional Pop Vocal Album",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Traditional Pop Vocal Album. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Traditional Pop Vocal Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Traditional Pop Vocal Album",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Traditional Pop Vocal Album this year."
  },
  "award-092": {
    "goalPhrase": "win the Latin Grammy for Best Tropical Song",
    "calendarLabel": "Latin Grammys: Best Tropical Song",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Tropical Song. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Tropical Song.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Tropical Song",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Tropical Song this year."
  },
  "award-093": {
    "goalPhrase": "win the Latin Grammy for Best Urban Music Album",
    "calendarLabel": "Latin Grammys: Best Urban Music Album",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Urban Music Album. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Urban Music Album.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Urban Music Album",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Urban Music Album this year."
  },
  "award-094": {
    "goalPhrase": "win the Latin Grammy for Best Urban Song",
    "calendarLabel": "Latin Grammys: Best Urban Song",
    "readyLine": "You’ve met the requirements to win the Latin Grammy for Best Urban Song. The decision is still ahead of us.",
    "achievementLine": "You won the Latin Grammy for Best Urban Song.",
    "kind": "award",
    "managerGoalPhrase": "win the Latin Grammy for Best Urban Song",
    "missedLine": "We didn’t manage to win the Latin Grammy for Best Urban Song this year."
  },
  "award-095": {
    "goalPhrase": "win the Global Icon Award at the MTV Video Music Awards",
    "calendarLabel": "MTV Video Music Awards: Global Icon Award",
    "readyLine": "You’ve met the requirements to win the Global Icon Award at the MTV Video Music Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Global Icon Award at the MTV Video Music Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Global Icon Award at the MTV Video Music Awards",
    "missedLine": "We didn’t manage to win the Global Icon Award at the MTV Video Music Awards this year."
  },
  "award-096": {
    "goalPhrase": "win the Chairman's Award at the NAACP Image Awards",
    "calendarLabel": "NAACP Image Awards: Chairman's Award",
    "readyLine": "You’ve met the requirements to win the Chairman's Award at the NAACP Image Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Chairman's Award at the NAACP Image Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Chairman's Award at the NAACP Image Awards",
    "missedLine": "We didn’t manage to win the Chairman's Award at the NAACP Image Awards this year."
  },
  "award-097": {
    "goalPhrase": "win the President's Award at the NAACP Image Awards",
    "calendarLabel": "NAACP Image Awards: President's Award",
    "readyLine": "You’ve met the requirements to win the President's Award at the NAACP Image Awards. The decision is still ahead of us.",
    "achievementLine": "You won the President's Award at the NAACP Image Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the President's Award at the NAACP Image Awards",
    "missedLine": "We didn’t manage to win the President's Award at the NAACP Image Awards this year."
  },
  "award-098": {
    "goalPhrase": "win the Hal David Starlight Award from the Songwriters Hall of Fame",
    "calendarLabel": "Songwriters Hall of Fame: Hal David Starlight Award",
    "readyLine": "You’ve met the requirements to win the Hal David Starlight Award from the Songwriters Hall of Fame. The decision is still ahead of us.",
    "achievementLine": "You won the Hal David Starlight Award from the Songwriters Hall of Fame.",
    "kind": "award",
    "managerGoalPhrase": "win the Hal David Starlight Award from the Songwriters Hall of Fame",
    "missedLine": "We didn’t manage to win the Hal David Starlight Award from the Songwriters Hall of Fame this year."
  },
  "award-099": {
    "goalPhrase": "win the Cultural Innovator Award at the The Fashion Awards",
    "calendarLabel": "The Fashion Awards: Cultural Innovator Award",
    "readyLine": "You’ve met the requirements to win the Cultural Innovator Award at the The Fashion Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Cultural Innovator Award at the The Fashion Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Cultural Innovator Award at the The Fashion Awards",
    "missedLine": "We didn’t manage to win the Cultural Innovator Award at the The Fashion Awards this year."
  },
  "award-100": {
    "goalPhrase": "win the Outstanding Achievement Award at the The Fashion Awards",
    "calendarLabel": "The Fashion Awards: Outstanding Achievement Award",
    "readyLine": "You’ve met the requirements to win the Outstanding Achievement Award at the The Fashion Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Outstanding Achievement Award at the The Fashion Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Outstanding Achievement Award at the The Fashion Awards",
    "missedLine": "We didn’t manage to win the Outstanding Achievement Award at the The Fashion Awards this year."
  },
  "award-101": {
    "goalPhrase": "win the Humanitarian Award at the BET Awards",
    "calendarLabel": "BET Awards: Humanitarian Award",
    "readyLine": "You’ve met the requirements to win the Humanitarian Award at the BET Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Humanitarian Award at the BET Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Humanitarian Award at the BET Awards",
    "missedLine": "We didn’t manage to win the Humanitarian Award at the BET Awards this year."
  },
  "award-102": {
    "goalPhrase": "win the BRIT Award for Best New Artist",
    "calendarLabel": "BRIT Awards: Best New Artist",
    "readyLine": "You’ve met the requirements to win the BRIT Award for Best New Artist. The decision is still ahead of us.",
    "achievementLine": "You won the BRIT Award for Best New Artist.",
    "kind": "award",
    "managerGoalPhrase": "win the BRIT Award for Best New Artist",
    "missedLine": "We didn’t manage to win the BRIT Award for Best New Artist this year."
  },
  "award-103": {
    "goalPhrase": "win the Grammy for Best Country Solo Performance",
    "calendarLabel": "Grammys: Best Country Solo Performance",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Country Solo Performance. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Country Solo Performance.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Country Solo Performance",
    "missedLine": "We didn’t manage to win the Grammy for Best Country Solo Performance this year."
  },
  "award-104": {
    "goalPhrase": "win the Grammy for Best Dance Pop Recording",
    "calendarLabel": "Grammys: Best Dance Pop Recording",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Dance Pop Recording. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Dance Pop Recording.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Dance Pop Recording",
    "missedLine": "We didn’t manage to win the Grammy for Best Dance Pop Recording this year."
  },
  "award-105": {
    "goalPhrase": "win the Grammy for Best Dance/Electronic Recording",
    "calendarLabel": "Grammys: Best Dance/Electronic Recording",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Dance/Electronic Recording. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Dance/Electronic Recording.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Dance/Electronic Recording",
    "missedLine": "We didn’t manage to win the Grammy for Best Dance/Electronic Recording this year."
  },
  "award-106": {
    "goalPhrase": "win the Grammy for Best Global Music Performance",
    "calendarLabel": "Grammys: Best Global Music Performance",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Global Music Performance. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Global Music Performance.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Global Music Performance",
    "missedLine": "We didn’t manage to win the Grammy for Best Global Music Performance this year."
  },
  "award-107": {
    "goalPhrase": "win the Grammy for Best Rock Performance",
    "calendarLabel": "Grammys: Best Rock Performance",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Rock Performance. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Rock Performance.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Rock Performance",
    "missedLine": "We didn’t manage to win the Grammy for Best Rock Performance this year."
  },
  "award-108": {
    "goalPhrase": "win the Grammy for Best Traditional R&B Performance",
    "calendarLabel": "Grammys: Best Traditional R&B Performance",
    "readyLine": "You’ve met the requirements to win the Grammy for Best Traditional R&B Performance. The decision is still ahead of us.",
    "achievementLine": "You won the Grammy for Best Traditional R&B Performance.",
    "kind": "award",
    "managerGoalPhrase": "win the Grammy for Best Traditional R&B Performance",
    "missedLine": "We didn’t manage to win the Grammy for Best Traditional R&B Performance this year."
  },
  "award-109": {
    "goalPhrase": "win the Video of the Year at the MTV Video Music Awards",
    "calendarLabel": "MTV Video Music Awards: Video of the Year",
    "readyLine": "You’ve met the requirements to win the Video of the Year at the MTV Video Music Awards. The decision is still ahead of us.",
    "achievementLine": "You won the Video of the Year at the MTV Video Music Awards.",
    "kind": "award",
    "managerGoalPhrase": "win the Video of the Year at the MTV Video Music Awards",
    "missedLine": "We didn’t manage to win the Video of the Year at the MTV Video Music Awards this year."
  },
  "honor-001": {
    "goalPhrase": "headline the Super Bowl halftime show",
    "calendarLabel": "Super Bowl halftime performance",
    "readyLine": "You’re booked to headline the Super Bowl halftime show. The date is on your calendar.",
    "achievementLine": "You headlined the Super Bowl halftime show.",
    "kind": "performance",
    "managerGoalPhrase": "headline the Super Bowl halftime show",
    "missedLine": "We didn’t manage to headline the Super Bowl halftime show this year."
  },
  "honor-002": {
    "goalPhrase": "perform at an Olympic opening or closing ceremony",
    "calendarLabel": "Performance at the Olympics",
    "readyLine": "You’re booked to perform at an Olympic opening or closing ceremony. The date is on your calendar.",
    "achievementLine": "You performed at an Olympic opening or closing ceremony.",
    "kind": "performance",
    "managerGoalPhrase": "perform at an Olympic opening or closing ceremony",
    "missedLine": "We didn’t manage to perform at an Olympic opening or closing ceremony this year."
  },
  "independent": {
    "goalPhrase": "headline the Pyramid Stage at Glastonbury",
    "calendarLabel": "Glastonbury Pyramid Stage headline set",
    "readyLine": "You’re booked to headline the Pyramid Stage at Glastonbury. The date is on your calendar.",
    "achievementLine": "You headlined the Pyramid Stage at Glastonbury.",
    "kind": "performance",
    "managerGoalPhrase": "headline the Pyramid Stage at Glastonbury",
    "missedLine": "We didn’t manage to headline the Pyramid Stage at Glastonbury this year."
  },
  "honor-004": {
    "goalPhrase": "perform at a FIFA World Cup ceremony",
    "calendarLabel": "FIFA World Cup ceremony performance",
    "readyLine": "You’re booked to perform at a FIFA World Cup ceremony. The date is on your calendar.",
    "achievementLine": "You performed at a FIFA World Cup ceremony.",
    "kind": "performance",
    "managerGoalPhrase": "perform at a FIFA World Cup ceremony",
    "missedLine": "We didn’t manage to perform at a FIFA World Cup ceremony this year."
  },
  "crew": {
    "goalPhrase": "headline Coachella",
    "calendarLabel": "Coachella headline set",
    "readyLine": "You’re booked to headline Coachella. The date is on your calendar.",
    "achievementLine": "You headlined Coachella.",
    "kind": "performance",
    "managerGoalPhrase": "headline Coachella",
    "missedLine": "We didn’t manage to headline Coachella this year."
  },
  "honor-006": {
    "goalPhrase": "record a James Bond theme song",
    "calendarLabel": "James Bond theme song commission",
    "readyLine": "You’ve been lined up to record a James Bond theme song. The date is on your calendar.",
    "achievementLine": "You landed the commission to record a James Bond theme song.",
    "kind": "commission",
    "managerGoalPhrase": "record a James Bond theme song",
    "missedLine": "We didn’t manage to record a James Bond theme song this year."
  },
  "honor-007": {
    "goalPhrase": "record an official Olympic theme song",
    "calendarLabel": "Olympic theme song commission",
    "readyLine": "You’ve been lined up to record an official Olympic theme song. The date is on your calendar.",
    "achievementLine": "You landed the commission to record an official Olympic theme song.",
    "kind": "commission",
    "managerGoalPhrase": "record an official Olympic theme song",
    "missedLine": "We didn’t manage to record an official Olympic theme song this year."
  },
  "honor-008": {
    "goalPhrase": "perform at a royal jubilee or coronation concert",
    "calendarLabel": "Royal celebration concert",
    "readyLine": "You’re booked to perform at a royal jubilee or coronation concert. The date is on your calendar.",
    "achievementLine": "You performed at a royal jubilee or coronation concert.",
    "kind": "performance",
    "managerGoalPhrase": "perform at a royal jubilee or coronation concert",
    "missedLine": "We didn’t manage to perform at a royal jubilee or coronation concert this year."
  },
  "honor-009": {
    "goalPhrase": "perform at the UEFA Champions League final",
    "calendarLabel": "Champions League final performance",
    "readyLine": "You’re booked to perform at the UEFA Champions League final. The date is on your calendar.",
    "achievementLine": "You performed at the UEFA Champions League final.",
    "kind": "performance",
    "managerGoalPhrase": "perform at the UEFA Champions League final",
    "missedLine": "We didn’t manage to perform at the UEFA Champions League final this year."
  },
  "honor-010": {
    "goalPhrase": "become a United Nations Messenger of Peace",
    "calendarLabel": "UN Messenger of Peace appointment",
    "readyLine": "You’ve met the requirements to become a United Nations Messenger of Peace. The date is on your calendar.",
    "achievementLine": "You became a United Nations Messenger of Peace.",
    "kind": "honor",
    "managerGoalPhrase": "become a United Nations Messenger of Peace",
    "missedLine": "We didn’t manage to become a United Nations Messenger of Peace this year."
  },
  "honor-011": {
    "goalPhrase": "play the legends slot at Glastonbury",
    "calendarLabel": "Glastonbury legends slot",
    "readyLine": "You’re booked to play the legends slot at Glastonbury. The date is on your calendar.",
    "achievementLine": "You played the legends slot at Glastonbury.",
    "kind": "performance",
    "managerGoalPhrase": "play the legends slot at Glastonbury",
    "missedLine": "We didn’t manage to play the legends slot at Glastonbury this year."
  },
  "honor-012": {
    "goalPhrase": "record an official FIFA World Cup song",
    "calendarLabel": "FIFA World Cup song commission",
    "readyLine": "You’ve been lined up to record an official FIFA World Cup song. The date is on your calendar.",
    "achievementLine": "You landed the commission to record an official FIFA World Cup song.",
    "kind": "commission",
    "managerGoalPhrase": "record an official FIFA World Cup song",
    "missedLine": "We didn’t manage to record an official FIFA World Cup song this year."
  },
  "honor-013": {
    "goalPhrase": "sing a pregame anthem at the Super Bowl",
    "calendarLabel": "Super Bowl pregame anthem",
    "readyLine": "You’re booked to sing a pregame anthem at the Super Bowl. The date is on your calendar.",
    "achievementLine": "You sang a pregame anthem at the Super Bowl.",
    "kind": "performance",
    "managerGoalPhrase": "sing a pregame anthem at the Super Bowl",
    "missedLine": "We didn’t manage to sing a pregame anthem at the Super Bowl this year."
  },
  "honor-014": {
    "goalPhrase": "perform at the Grammy Awards",
    "calendarLabel": "Grammy Awards performance",
    "readyLine": "You’re booked to perform at the Grammy Awards. The date is on your calendar.",
    "achievementLine": "You performed at the Grammy Awards.",
    "kind": "performance",
    "managerGoalPhrase": "perform at the Grammy Awards",
    "missedLine": "We didn’t manage to perform at the Grammy Awards this year."
  },
  "honor-015": {
    "goalPhrase": "appear on the cover of TIME",
    "calendarLabel": "TIME cover",
    "readyLine": "You’re booked to appear on the cover of TIME. The date is on your calendar.",
    "achievementLine": "You appeared on the cover of TIME.",
    "kind": "cover",
    "managerGoalPhrase": "appear on the cover of TIME",
    "missedLine": "We didn’t manage to appear on the cover of TIME this year."
  },
  "honor-016": {
    "goalPhrase": "appear as a guest in the Super Bowl halftime show",
    "calendarLabel": "Super Bowl halftime guest appearance",
    "readyLine": "You’re booked to appear as a guest in the Super Bowl halftime show. The date is on your calendar.",
    "achievementLine": "You appeared as a guest in the Super Bowl halftime show.",
    "kind": "performance",
    "managerGoalPhrase": "appear as a guest in the Super Bowl halftime show",
    "missedLine": "We didn’t manage to appear as a guest in the Super Bowl halftime show this year."
  },
  "honor-017": {
    "goalPhrase": "perform a tribute at the Kennedy Center Honors",
    "calendarLabel": "Kennedy Center Honors tribute",
    "readyLine": "You’re booked to perform a tribute at the Kennedy Center Honors. The date is on your calendar.",
    "achievementLine": "You performed a tribute at the Kennedy Center Honors.",
    "kind": "performance",
    "managerGoalPhrase": "perform a tribute at the Kennedy Center Honors",
    "missedLine": "We didn’t manage to perform a tribute at the Kennedy Center Honors this year."
  },
  "honor-018": {
    "goalPhrase": "perform at the Academy Awards",
    "calendarLabel": "Academy Awards performance",
    "readyLine": "You’re booked to perform at the Academy Awards. The date is on your calendar.",
    "achievementLine": "You performed at the Academy Awards.",
    "kind": "performance",
    "managerGoalPhrase": "perform at the Academy Awards",
    "missedLine": "We didn’t manage to perform at the Academy Awards this year."
  },
  "honor-019": {
    "goalPhrase": "appear on the cover of Vogue",
    "calendarLabel": "Vogue cover",
    "readyLine": "You’re booked to appear on the cover of Vogue. The date is on your calendar.",
    "achievementLine": "You appeared on the cover of Vogue.",
    "kind": "cover",
    "managerGoalPhrase": "appear on the cover of Vogue",
    "missedLine": "We didn’t manage to appear on the cover of Vogue this year."
  },
  "honor-020": {
    "goalPhrase": "headline Wembley Stadium",
    "calendarLabel": "Wembley Stadium headline concert",
    "readyLine": "You’re booked to headline Wembley Stadium. The date is on your calendar.",
    "achievementLine": "You headlined Wembley Stadium.",
    "kind": "performance",
    "managerGoalPhrase": "headline Wembley Stadium",
    "missedLine": "We didn’t manage to headline Wembley Stadium this year."
  },
  "honor-021": {
    "goalPhrase": "perform at a White House state dinner",
    "calendarLabel": "White House state dinner performance",
    "readyLine": "You’re booked to perform at a White House state dinner. The date is on your calendar.",
    "achievementLine": "You performed at a White House state dinner.",
    "kind": "performance",
    "managerGoalPhrase": "perform at a White House state dinner",
    "missedLine": "We didn’t manage to perform at a White House state dinner this year."
  },
  "honor-022": {
    "goalPhrase": "sing the national anthem at a major international final",
    "calendarLabel": "International final anthem performance",
    "readyLine": "You’re booked to sing the national anthem at a major international final. The date is on your calendar.",
    "achievementLine": "You sang the national anthem at a major international final.",
    "kind": "performance",
    "managerGoalPhrase": "sing the national anthem at a major international final",
    "missedLine": "We didn’t manage to sing the national anthem at a major international final this year."
  },
  "honor-023": {
    "goalPhrase": "perform at a presidential inauguration",
    "calendarLabel": "Presidential inauguration performance",
    "readyLine": "You’re booked to perform at a presidential inauguration. The date is on your calendar.",
    "achievementLine": "You performed at a presidential inauguration.",
    "kind": "performance",
    "managerGoalPhrase": "perform at a presidential inauguration",
    "missedLine": "We didn’t manage to perform at a presidential inauguration this year."
  },
  "honor-024": {
    "goalPhrase": "perform at the Rock & Roll Hall of Fame induction ceremony",
    "calendarLabel": "Rock & Roll Hall of Fame ceremony performance",
    "readyLine": "You’re booked to perform at the Rock & Roll Hall of Fame induction ceremony. The date is on your calendar.",
    "achievementLine": "You performed at the Rock & Roll Hall of Fame induction ceremony.",
    "kind": "performance",
    "managerGoalPhrase": "perform at the Rock & Roll Hall of Fame induction ceremony",
    "missedLine": "We didn’t manage to perform at the Rock & Roll Hall of Fame induction ceremony this year."
  },
  "honor-025": {
    "goalPhrase": "headline Rock in Rio",
    "calendarLabel": "Rock in Rio headline set",
    "readyLine": "You’re booked to headline Rock in Rio. The date is on your calendar.",
    "achievementLine": "You headlined Rock in Rio.",
    "kind": "performance",
    "managerGoalPhrase": "headline Rock in Rio",
    "missedLine": "We didn’t manage to headline Rock in Rio this year."
  },
  "honor-026": {
    "goalPhrase": "host Saturday Night Live and be its musical guest",
    "calendarLabel": "Saturday Night Live hosting and performance",
    "readyLine": "You’re booked to host Saturday Night Live and be its musical guest. The date is on your calendar.",
    "achievementLine": "You hosted Saturday Night Live and be its musical guest.",
    "kind": "performance",
    "managerGoalPhrase": "host Saturday Night Live and be its musical guest",
    "missedLine": "We didn’t manage to host Saturday Night Live and be its musical guest this year."
  },
  "honor-027": {
    "goalPhrase": "become a UNESCO Goodwill Ambassador",
    "calendarLabel": "UNESCO Goodwill Ambassador appointment",
    "readyLine": "You’ve met the requirements to become a UNESCO Goodwill Ambassador. The date is on your calendar.",
    "achievementLine": "You became a UNESCO Goodwill Ambassador.",
    "kind": "honor",
    "managerGoalPhrase": "become a UNESCO Goodwill Ambassador",
    "missedLine": "We didn’t manage to become a UNESCO Goodwill Ambassador this year."
  },
  "honor-028": {
    "goalPhrase": "become a UNICEF Goodwill Ambassador",
    "calendarLabel": "UNICEF Goodwill Ambassador appointment",
    "readyLine": "You’ve met the requirements to become a UNICEF Goodwill Ambassador. The date is on your calendar.",
    "achievementLine": "You became a UNICEF Goodwill Ambassador.",
    "kind": "honor",
    "managerGoalPhrase": "become a UNICEF Goodwill Ambassador",
    "missedLine": "We didn’t manage to become a UNICEF Goodwill Ambassador this year."
  },
  "honor-029": {
    "goalPhrase": "perform at Carnegie Hall",
    "calendarLabel": "Carnegie Hall concert",
    "readyLine": "You’re booked to perform at Carnegie Hall. The date is on your calendar.",
    "achievementLine": "You performed at Carnegie Hall.",
    "kind": "performance",
    "managerGoalPhrase": "perform at Carnegie Hall",
    "missedLine": "We didn’t manage to perform at Carnegie Hall this year."
  },
  "honor-030": {
    "goalPhrase": "join the Grand Ole Opry",
    "calendarLabel": "Grand Ole Opry membership",
    "readyLine": "You’ve met the requirements to join the Grand Ole Opry. The date is on your calendar.",
    "achievementLine": "You joined the Grand Ole Opry.",
    "kind": "honor",
    "managerGoalPhrase": "join the Grand Ole Opry",
    "missedLine": "We didn’t manage to join the Grand Ole Opry this year."
  },
  "honor-031": {
    "goalPhrase": "get a recording star on the Hollywood Walk of Fame",
    "calendarLabel": "Hollywood Walk of Fame star unveiling",
    "readyLine": "You’ve met the requirements to get a recording star on the Hollywood Walk of Fame. The date is on your calendar.",
    "achievementLine": "You now have a recording star on the Hollywood Walk of Fame.",
    "kind": "honor",
    "managerGoalPhrase": "get a recording star on the Hollywood Walk of Fame",
    "missedLine": "We didn’t manage to get a recording star on the Hollywood Walk of Fame this year."
  },
  "honor-032": {
    "goalPhrase": "headline Lollapalooza",
    "calendarLabel": "Lollapalooza headline set",
    "readyLine": "You’re booked to headline Lollapalooza. The date is on your calendar.",
    "achievementLine": "You headlined Lollapalooza.",
    "kind": "performance",
    "managerGoalPhrase": "headline Lollapalooza",
    "missedLine": "We didn’t manage to headline Lollapalooza this year."
  },
  "backing": {
    "goalPhrase": "headline Madison Square Garden",
    "calendarLabel": "Madison Square Garden headline concert",
    "readyLine": "You’re booked to headline Madison Square Garden. The date is on your calendar.",
    "achievementLine": "You headlined Madison Square Garden.",
    "kind": "performance",
    "managerGoalPhrase": "headline Madison Square Garden",
    "missedLine": "We didn’t manage to headline Madison Square Garden this year."
  },
  "honor-034": {
    "goalPhrase": "perform at the MusiCares Person of the Year tribute",
    "calendarLabel": "MusiCares tribute performance",
    "readyLine": "You’re booked to perform at the MusiCares Person of the Year tribute. The date is on your calendar.",
    "achievementLine": "You performed at the MusiCares Person of the Year tribute.",
    "kind": "performance",
    "managerGoalPhrase": "perform at the MusiCares Person of the Year tribute",
    "missedLine": "We didn’t manage to perform at the MusiCares Person of the Year tribute this year."
  },
  "honor-035": {
    "goalPhrase": "appear on the cover of Rolling Stone",
    "calendarLabel": "Rolling Stone cover",
    "readyLine": "You’re booked to appear on the cover of Rolling Stone. The date is on your calendar.",
    "achievementLine": "You appeared on the cover of Rolling Stone.",
    "kind": "cover",
    "managerGoalPhrase": "appear on the cover of Rolling Stone",
    "missedLine": "We didn’t manage to appear on the cover of Rolling Stone this year."
  },
  "honor-036": {
    "goalPhrase": "make the TIME100 list",
    "calendarLabel": "TIME100 announcement",
    "readyLine": "You’ve met the requirements to make the TIME100 list. The date is on your calendar.",
    "achievementLine": "You made the TIME100 list.",
    "kind": "honor",
    "managerGoalPhrase": "make the TIME100 list",
    "missedLine": "We didn’t manage to make the TIME100 list this year."
  },
  "honor-037": {
    "goalPhrase": "become a UNESCO Artist for Peace",
    "calendarLabel": "UNESCO Artist for Peace appointment",
    "readyLine": "You’ve met the requirements to become a UNESCO Artist for Peace. The date is on your calendar.",
    "achievementLine": "You became a UNESCO Artist for Peace.",
    "kind": "honor",
    "managerGoalPhrase": "become a UNESCO Artist for Peace",
    "missedLine": "We didn’t manage to become a UNESCO Artist for Peace this year."
  },
  "honor-038": {
    "goalPhrase": "appear on the cover of British Vogue",
    "calendarLabel": "British Vogue cover",
    "readyLine": "You’re booked to appear on the cover of British Vogue. The date is on your calendar.",
    "achievementLine": "You appeared on the cover of British Vogue.",
    "kind": "cover",
    "managerGoalPhrase": "appear on the cover of British Vogue",
    "missedLine": "We didn’t manage to appear on the cover of British Vogue this year."
  },
  "honor-039": {
    "goalPhrase": "get invited to the Met Gala",
    "calendarLabel": "Met Gala appearance",
    "readyLine": "You’ve met the requirements to get invited to the Met Gala. The date is on your calendar.",
    "achievementLine": "You were invited to the Met Gala.",
    "kind": "honor",
    "managerGoalPhrase": "get invited to the Met Gala",
    "missedLine": "We didn’t manage to get invited to the Met Gala this year."
  },
  "honor-040": {
    "goalPhrase": "headline the Montreux Jazz Festival",
    "calendarLabel": "Montreux Jazz Festival headline set",
    "readyLine": "You’re booked to headline the Montreux Jazz Festival. The date is on your calendar.",
    "achievementLine": "You headlined the Montreux Jazz Festival.",
    "kind": "performance",
    "managerGoalPhrase": "headline the Montreux Jazz Festival",
    "missedLine": "We didn’t manage to headline the Montreux Jazz Festival this year."
  },
  "honor-041": {
    "goalPhrase": "have a museum exhibition about my career",
    "calendarLabel": "Career retrospective exhibition",
    "readyLine": "You’ve met the requirements to have a museum exhibition about your career. The date is on your calendar.",
    "achievementLine": "You now have a museum exhibition about your career.",
    "kind": "honor",
    "managerGoalPhrase": "have a museum exhibition about your career",
    "missedLine": "We didn’t manage to have a museum exhibition about your career this year."
  },
  "honor-042": {
    "goalPhrase": "perform at the Nobel Peace Prize Concert",
    "calendarLabel": "Nobel Peace Prize Concert performance",
    "readyLine": "You’re booked to perform at the Nobel Peace Prize Concert. The date is on your calendar.",
    "achievementLine": "You performed at the Nobel Peace Prize Concert.",
    "kind": "performance",
    "managerGoalPhrase": "perform at the Nobel Peace Prize Concert",
    "missedLine": "We didn’t manage to perform at the Nobel Peace Prize Concert this year."
  },
  "honor-043": {
    "goalPhrase": "headline Primavera Sound",
    "calendarLabel": "Primavera Sound headline set",
    "readyLine": "You’re booked to headline Primavera Sound. The date is on your calendar.",
    "achievementLine": "You headlined Primavera Sound.",
    "kind": "performance",
    "managerGoalPhrase": "headline Primavera Sound",
    "missedLine": "We didn’t manage to headline Primavera Sound this year."
  },
  "honor-044": {
    "goalPhrase": "headline the Royal Albert Hall",
    "calendarLabel": "Royal Albert Hall concert",
    "readyLine": "You’re booked to headline the Royal Albert Hall. The date is on your calendar.",
    "achievementLine": "You headlined the Royal Albert Hall.",
    "kind": "performance",
    "managerGoalPhrase": "headline the Royal Albert Hall",
    "missedLine": "We didn’t manage to headline the Royal Albert Hall this year."
  },
  "honor-045": {
    "goalPhrase": "land a residency at Sphere",
    "calendarLabel": "Sphere residency",
    "readyLine": "You’ve met the requirements to land a residency at Sphere. The date is on your calendar.",
    "achievementLine": "You landed a residency at Sphere.",
    "kind": "honor",
    "managerGoalPhrase": "land a residency at Sphere",
    "missedLine": "We didn’t manage to land a residency at Sphere this year."
  },
  "honor-046": {
    "goalPhrase": "headline the main stage at Tomorrowland",
    "calendarLabel": "Tomorrowland headline set",
    "readyLine": "You’re booked to headline the main stage at Tomorrowland. The date is on your calendar.",
    "achievementLine": "You headlined the main stage at Tomorrowland.",
    "kind": "performance",
    "managerGoalPhrase": "headline the main stage at Tomorrowland",
    "missedLine": "We didn’t manage to headline the main stage at Tomorrowland this year."
  },
  "honor-047": {
    "goalPhrase": "headline BST Hyde Park",
    "calendarLabel": "BST Hyde Park headline show",
    "readyLine": "You’re booked to headline BST Hyde Park. The date is on your calendar.",
    "achievementLine": "You headlined BST Hyde Park.",
    "kind": "performance",
    "managerGoalPhrase": "headline BST Hyde Park",
    "missedLine": "We didn’t manage to headline BST Hyde Park this year."
  },
  "honor-048": {
    "goalPhrase": "become a national cultural ambassador",
    "calendarLabel": "National cultural ambassador appointment",
    "readyLine": "You’ve met the requirements to become a national cultural ambassador. The date is on your calendar.",
    "achievementLine": "You became a national cultural ambassador.",
    "kind": "honor",
    "managerGoalPhrase": "become a national cultural ambassador",
    "missedLine": "We didn’t manage to become a national cultural ambassador this year."
  },
  "honor-049": {
    "goalPhrase": "perform at the Royal Variety Performance",
    "calendarLabel": "Royal Variety Performance",
    "readyLine": "You’re booked to perform at the Royal Variety Performance. The date is on your calendar.",
    "achievementLine": "You performed at the Royal Variety Performance.",
    "kind": "performance",
    "managerGoalPhrase": "perform at the Royal Variety Performance",
    "missedLine": "We didn’t manage to perform at the Royal Variety Performance this year."
  },
  "honor-050": {
    "goalPhrase": "headline the Sydney Opera House",
    "calendarLabel": "Sydney Opera House concert",
    "readyLine": "You’re booked to headline the Sydney Opera House. The date is on your calendar.",
    "achievementLine": "You headlined the Sydney Opera House.",
    "kind": "performance",
    "managerGoalPhrase": "headline the Sydney Opera House",
    "missedLine": "We didn’t manage to headline the Sydney Opera House this year."
  },
  "honor-051": {
    "goalPhrase": "perform at a major artist’s tribute concert",
    "calendarLabel": "Artist tribute concert",
    "readyLine": "You’re booked to perform at a major artist’s tribute concert. The date is on your calendar.",
    "achievementLine": "You performed at a major artist’s tribute concert.",
    "kind": "performance",
    "managerGoalPhrase": "perform at a major artist’s tribute concert",
    "missedLine": "We didn’t manage to perform at a major artist’s tribute concert this year."
  },
  "honor-052": {
    "goalPhrase": "perform at the BRIT Awards",
    "calendarLabel": "BRIT Awards performance",
    "readyLine": "You’re booked to perform at the BRIT Awards. The date is on your calendar.",
    "achievementLine": "You performed at the BRIT Awards.",
    "kind": "performance",
    "managerGoalPhrase": "perform at the BRIT Awards",
    "missedLine": "We didn’t manage to perform at the BRIT Awards this year."
  },
  "honor-053": {
    "goalPhrase": "headline Reading and Leeds",
    "calendarLabel": "Reading and Leeds headline sets",
    "readyLine": "You’re booked to headline Reading and Leeds. The date is on your calendar.",
    "achievementLine": "You headlined Reading and Leeds.",
    "kind": "performance",
    "managerGoalPhrase": "headline Reading and Leeds",
    "missedLine": "We didn’t manage to headline Reading and Leeds this year."
  },
  "honor-054": {
    "goalPhrase": "headline Roskilde Festival",
    "calendarLabel": "Roskilde Festival headline set",
    "readyLine": "You’re booked to headline Roskilde Festival. The date is on your calendar.",
    "achievementLine": "You headlined Roskilde Festival.",
    "kind": "performance",
    "managerGoalPhrase": "headline Roskilde Festival",
    "missedLine": "We didn’t manage to headline Roskilde Festival this year."
  },
  "honor-055": {
    "goalPhrase": "be the musical guest on Saturday Night Live",
    "calendarLabel": "Saturday Night Live musical appearance",
    "readyLine": "You’re booked to be the musical guest on Saturday Night Live. The date is on your calendar.",
    "achievementLine": "You were the musical guest on Saturday Night Live.",
    "kind": "performance",
    "managerGoalPhrase": "be the musical guest on Saturday Night Live",
    "missedLine": "We didn’t manage to be the musical guest on Saturday Night Live this year."
  },
  "honor-056": {
    "goalPhrase": "appear on the cover of Vanity Fair",
    "calendarLabel": "Vanity Fair cover",
    "readyLine": "You’re booked to appear on the cover of Vanity Fair. The date is on your calendar.",
    "achievementLine": "You appeared on the cover of Vanity Fair.",
    "kind": "cover",
    "managerGoalPhrase": "appear on the cover of Vanity Fair",
    "missedLine": "We didn’t manage to appear on the cover of Vanity Fair this year."
  },
  "honor-057": {
    "goalPhrase": "headline Bonnaroo",
    "calendarLabel": "Bonnaroo headline set",
    "readyLine": "You’re booked to headline Bonnaroo. The date is on your calendar.",
    "achievementLine": "You headlined Bonnaroo.",
    "kind": "performance",
    "managerGoalPhrase": "headline Bonnaroo",
    "missedLine": "We didn’t manage to headline Bonnaroo this year."
  },
  "honor-058": {
    "goalPhrase": "become a FIFA music ambassador",
    "calendarLabel": "FIFA music ambassador appointment",
    "readyLine": "You’ve met the requirements to become a FIFA music ambassador. The date is on your calendar.",
    "achievementLine": "You became a FIFA music ambassador.",
    "kind": "honor",
    "managerGoalPhrase": "become a FIFA music ambassador",
    "missedLine": "We didn’t manage to become a FIFA music ambassador this year."
  },
  "honor-059": {
    "goalPhrase": "land a Las Vegas residency",
    "calendarLabel": "Las Vegas residency",
    "readyLine": "You’ve met the requirements to land a Las Vegas residency. The date is on your calendar.",
    "achievementLine": "You landed a Las Vegas residency.",
    "kind": "honor",
    "managerGoalPhrase": "land a Las Vegas residency",
    "missedLine": "We didn’t manage to land a Las Vegas residency this year."
  },
  "honor-060": {
    "goalPhrase": "record an MTV Unplugged special",
    "calendarLabel": "MTV Unplugged recording",
    "readyLine": "You’re booked to record an MTV Unplugged special. The date is on your calendar.",
    "achievementLine": "You recorded an MTV Unplugged special.",
    "kind": "performance",
    "managerGoalPhrase": "record an MTV Unplugged special",
    "missedLine": "We didn’t manage to record an MTV Unplugged special this year."
  },
  "honor-061": {
    "goalPhrase": "headline the New Year’s Eve show in Times Square",
    "calendarLabel": "Times Square New Year’s Eve performance",
    "readyLine": "You’re booked to headline the New Year’s Eve show in Times Square. The date is on your calendar.",
    "achievementLine": "You headlined the New Year’s Eve show in Times Square.",
    "kind": "performance",
    "managerGoalPhrase": "headline the New Year’s Eve show in Times Square",
    "missedLine": "We didn’t manage to headline the New Year’s Eve show in Times Square this year."
  },
  "honor-062": {
    "goalPhrase": "headline the Newport Jazz Festival",
    "calendarLabel": "Newport Jazz Festival headline set",
    "readyLine": "You’re booked to headline the Newport Jazz Festival. The date is on your calendar.",
    "achievementLine": "You headlined the Newport Jazz Festival.",
    "kind": "performance",
    "managerGoalPhrase": "headline the Newport Jazz Festival",
    "missedLine": "We didn’t manage to headline the Newport Jazz Festival this year."
  },
  "honor-063": {
    "goalPhrase": "perform at the MTV Video Music Awards",
    "calendarLabel": "MTV Video Music Awards performance",
    "readyLine": "You’re booked to perform at the MTV Video Music Awards. The date is on your calendar.",
    "achievementLine": "You performed at the MTV Video Music Awards.",
    "kind": "performance",
    "managerGoalPhrase": "perform at the MTV Video Music Awards",
    "missedLine": "We didn’t manage to perform at the MTV Video Music Awards this year."
  },
  "honor-064": {
    "goalPhrase": "headline The O2 Arena",
    "calendarLabel": "The O2 Arena headline concert",
    "readyLine": "You’re booked to headline The O2 Arena. The date is on your calendar.",
    "achievementLine": "You headlined The O2 Arena.",
    "kind": "performance",
    "managerGoalPhrase": "headline The O2 Arena",
    "missedLine": "We didn’t manage to headline The O2 Arena this year."
  },
  "honor-065": {
    "goalPhrase": "headline the Apollo Theater",
    "calendarLabel": "Apollo Theater headline performance",
    "readyLine": "You’re booked to headline the Apollo Theater. The date is on your calendar.",
    "achievementLine": "You headlined the Apollo Theater.",
    "kind": "performance",
    "managerGoalPhrase": "headline the Apollo Theater",
    "missedLine": "We didn’t manage to headline the Apollo Theater this year."
  },
  "honor-066": {
    "goalPhrase": "headline Austin City Limits Festival",
    "calendarLabel": "Austin City Limits Festival headline set",
    "readyLine": "You’re booked to headline Austin City Limits Festival. The date is on your calendar.",
    "achievementLine": "You headlined Austin City Limits Festival.",
    "kind": "performance",
    "managerGoalPhrase": "headline Austin City Limits Festival",
    "missedLine": "We didn’t manage to headline Austin City Limits Festival this year."
  },
  "honor-067": {
    "goalPhrase": "headline Fuji Rock",
    "calendarLabel": "Fuji Rock headline set",
    "readyLine": "You’re booked to headline Fuji Rock. The date is on your calendar.",
    "achievementLine": "You headlined Fuji Rock.",
    "kind": "performance",
    "managerGoalPhrase": "headline Fuji Rock",
    "missedLine": "We didn’t manage to headline Fuji Rock this year."
  },
  "honor-068": {
    "goalPhrase": "headline the Newport Folk Festival",
    "calendarLabel": "Newport Folk Festival headline set",
    "readyLine": "You’re booked to headline the Newport Folk Festival. The date is on your calendar.",
    "achievementLine": "You headlined the Newport Folk Festival.",
    "kind": "performance",
    "managerGoalPhrase": "headline the Newport Folk Festival",
    "missedLine": "We didn’t manage to headline the Newport Folk Festival this year."
  },
  "honor-069": {
    "goalPhrase": "perform at the BET Awards",
    "calendarLabel": "BET Awards performance",
    "readyLine": "You’re booked to perform at the BET Awards. The date is on your calendar.",
    "achievementLine": "You performed at the BET Awards.",
    "kind": "performance",
    "managerGoalPhrase": "perform at the BET Awards",
    "missedLine": "We didn’t manage to perform at the BET Awards this year."
  },
  "honor-070": {
    "goalPhrase": "headline Ultra Miami",
    "calendarLabel": "Ultra Miami headline set",
    "readyLine": "You’re booked to headline Ultra Miami. The date is on your calendar.",
    "achievementLine": "You headlined Ultra Miami.",
    "kind": "performance",
    "managerGoalPhrase": "headline Ultra Miami",
    "missedLine": "We didn’t manage to headline Ultra Miami this year."
  },
  "honor-071": {
    "goalPhrase": "perform at Vogue World",
    "calendarLabel": "Vogue World performance",
    "readyLine": "You’re booked to perform at Vogue World. The date is on your calendar.",
    "achievementLine": "You performed at Vogue World.",
    "kind": "performance",
    "managerGoalPhrase": "perform at Vogue World",
    "missedLine": "We didn’t manage to perform at Vogue World this year."
  },
  "honor-072": {
    "goalPhrase": "headline Afro Nation",
    "calendarLabel": "Afro Nation headline set",
    "readyLine": "You’re booked to headline Afro Nation. The date is on your calendar.",
    "achievementLine": "You headlined Afro Nation.",
    "kind": "performance",
    "managerGoalPhrase": "headline Afro Nation",
    "missedLine": "We didn’t manage to headline Afro Nation this year."
  },
  "honor-073": {
    "goalPhrase": "headline EDC Las Vegas",
    "calendarLabel": "EDC Las Vegas headline set",
    "readyLine": "You’re booked to headline EDC Las Vegas. The date is on your calendar.",
    "achievementLine": "You headlined EDC Las Vegas.",
    "kind": "performance",
    "managerGoalPhrase": "headline EDC Las Vegas",
    "missedLine": "We didn’t manage to headline EDC Las Vegas this year."
  },
  "honor-074": {
    "goalPhrase": "headline ESSENCE Festival",
    "calendarLabel": "ESSENCE Festival headline set",
    "readyLine": "You’re booked to headline ESSENCE Festival. The date is on your calendar.",
    "achievementLine": "You headlined ESSENCE Festival.",
    "kind": "performance",
    "managerGoalPhrase": "headline ESSENCE Festival",
    "missedLine": "We didn’t manage to headline ESSENCE Festival this year."
  },
  "honor-075": {
    "goalPhrase": "appear on the cover of GQ",
    "calendarLabel": "GQ cover",
    "readyLine": "You’re booked to appear on the cover of GQ. The date is on your calendar.",
    "achievementLine": "You appeared on the cover of GQ.",
    "kind": "cover",
    "managerGoalPhrase": "appear on the cover of GQ",
    "missedLine": "We didn’t manage to appear on the cover of GQ this year."
  },
  "honor-076": {
    "goalPhrase": "headline Outside Lands",
    "calendarLabel": "Outside Lands headline set",
    "readyLine": "You’re booked to headline Outside Lands. The date is on your calendar.",
    "achievementLine": "You headlined Outside Lands.",
    "kind": "performance",
    "managerGoalPhrase": "headline Outside Lands",
    "missedLine": "We didn’t manage to headline Outside Lands this year."
  },
  "honor-077": {
    "goalPhrase": "headline Rolling Loud",
    "calendarLabel": "Rolling Loud headline set",
    "readyLine": "You’re booked to headline Rolling Loud. The date is on your calendar.",
    "achievementLine": "You headlined Rolling Loud.",
    "kind": "performance",
    "managerGoalPhrase": "headline Rolling Loud",
    "missedLine": "We didn’t manage to headline Rolling Loud this year."
  },
  "honor-078": {
    "goalPhrase": "headline Summer Sonic",
    "calendarLabel": "Summer Sonic headline set",
    "readyLine": "You’re booked to headline Summer Sonic. The date is on your calendar.",
    "achievementLine": "You headlined Summer Sonic.",
    "kind": "performance",
    "managerGoalPhrase": "headline Summer Sonic",
    "missedLine": "We didn’t manage to headline Summer Sonic this year."
  },
  "honor-079": {
    "goalPhrase": "leave my handprints at the TCL Chinese Theatre",
    "calendarLabel": "TCL Chinese Theatre handprint ceremony",
    "readyLine": "You’ve met the requirements to leave your handprints at the TCL Chinese Theatre. The date is on your calendar.",
    "achievementLine": "You left your handprints at the TCL Chinese Theatre.",
    "kind": "honor",
    "managerGoalPhrase": "leave your handprints at the TCL Chinese Theatre",
    "missedLine": "We didn’t manage to leave your handprints at the TCL Chinese Theatre this year."
  },
  "honor-080": {
    "goalPhrase": "perform on Austin City Limits television",
    "calendarLabel": "Austin City Limits TV performance",
    "readyLine": "You’re booked to perform on Austin City Limits television. The date is on your calendar.",
    "achievementLine": "You performed on Austin City Limits television.",
    "kind": "performance",
    "managerGoalPhrase": "perform on Austin City Limits television",
    "missedLine": "We didn’t manage to perform on Austin City Limits television this year."
  },
  "honor-081": {
    "goalPhrase": "appear on the cover of Billboard",
    "calendarLabel": "Billboard cover",
    "readyLine": "You’re booked to appear on the cover of Billboard. The date is on your calendar.",
    "achievementLine": "You appeared on the cover of Billboard.",
    "kind": "cover",
    "managerGoalPhrase": "appear on the cover of Billboard",
    "missedLine": "We didn’t manage to appear on the cover of Billboard this year."
  },
  "honor-082": {
    "goalPhrase": "headline Global Citizen Festival",
    "calendarLabel": "Global Citizen Festival headline set",
    "readyLine": "You’re booked to headline Global Citizen Festival. The date is on your calendar.",
    "achievementLine": "You headlined Global Citizen Festival.",
    "kind": "performance",
    "managerGoalPhrase": "headline Global Citizen Festival",
    "missedLine": "We didn’t manage to headline Global Citizen Festival this year."
  },
  "honor-083": {
    "goalPhrase": "headline Governors Ball",
    "calendarLabel": "Governors Ball headline set",
    "readyLine": "You’re booked to headline Governors Ball. The date is on your calendar.",
    "achievementLine": "You headlined Governors Ball.",
    "kind": "performance",
    "managerGoalPhrase": "headline Governors Ball",
    "missedLine": "We didn’t manage to headline Governors Ball this year."
  },
  "honor-084": {
    "goalPhrase": "play an NPR Tiny Desk concert",
    "calendarLabel": "NPR Tiny Desk concert",
    "readyLine": "You’re booked to play an NPR Tiny Desk concert. The date is on your calendar.",
    "achievementLine": "You played an NPR Tiny Desk concert.",
    "kind": "performance",
    "managerGoalPhrase": "play an NPR Tiny Desk concert",
    "missedLine": "We didn’t manage to play an NPR Tiny Desk concert this year."
  },
  "honor-085": {
    "goalPhrase": "headline Red Rocks",
    "calendarLabel": "Red Rocks headline concert",
    "readyLine": "You’re booked to headline Red Rocks. The date is on your calendar.",
    "achievementLine": "You headlined Red Rocks.",
    "kind": "performance",
    "managerGoalPhrase": "headline Red Rocks",
    "missedLine": "We didn’t manage to headline Red Rocks this year."
  },
  "honor-086": {
    "goalPhrase": "headline Wireless Festival",
    "calendarLabel": "Wireless Festival headline set",
    "readyLine": "You’re booked to headline Wireless Festival. The date is on your calendar.",
    "achievementLine": "You headlined Wireless Festival.",
    "kind": "performance",
    "managerGoalPhrase": "headline Wireless Festival",
    "missedLine": "We didn’t manage to headline Wireless Festival this year."
  },
  "honor-087": {
    "goalPhrase": "headline BBC Radio 1’s Big Weekend",
    "calendarLabel": "BBC Radio 1 Big Weekend headline set",
    "readyLine": "You’re booked to headline BBC Radio 1’s Big Weekend. The date is on your calendar.",
    "achievementLine": "You headlined BBC Radio 1’s Big Weekend.",
    "kind": "performance",
    "managerGoalPhrase": "headline BBC Radio 1’s Big Weekend",
    "missedLine": "We didn’t manage to headline BBC Radio 1’s Big Weekend this year."
  },
  "honor-088": {
    "goalPhrase": "headline Mawazine",
    "calendarLabel": "Mawazine headline set",
    "readyLine": "You’re booked to headline Mawazine. The date is on your calendar.",
    "achievementLine": "You headlined Mawazine.",
    "kind": "performance",
    "managerGoalPhrase": "headline Mawazine",
    "missedLine": "We didn’t manage to headline Mawazine this year."
  },
  "honor-089": {
    "goalPhrase": "headline the Cape Town International Jazz Festival",
    "calendarLabel": "Cape Town International Jazz Festival headline set",
    "readyLine": "You’re booked to headline the Cape Town International Jazz Festival. The date is on your calendar.",
    "achievementLine": "You headlined the Cape Town International Jazz Festival.",
    "kind": "performance",
    "managerGoalPhrase": "headline the Cape Town International Jazz Festival",
    "missedLine": "We didn’t manage to headline the Cape Town International Jazz Festival this year."
  },
  "honor-090": {
    "goalPhrase": "receive a key to the city",
    "calendarLabel": "Key to the city presentation",
    "readyLine": "You’ve met the requirements to receive a key to the city. The date is on your calendar.",
    "achievementLine": "You received a key to the city.",
    "kind": "honor",
    "managerGoalPhrase": "receive a key to the city",
    "missedLine": "We didn’t manage to receive a key to the city this year."
  },
  "honor-091": {
    "goalPhrase": "perform on Later... with Jools Holland",
    "calendarLabel": "Later... with Jools Holland performance",
    "readyLine": "You’re booked to perform on Later... with Jools Holland. The date is on your calendar.",
    "achievementLine": "You performed on Later... with Jools Holland.",
    "kind": "performance",
    "managerGoalPhrase": "perform on Later... with Jools Holland",
    "missedLine": "We didn’t manage to perform on Later... with Jools Holland this year."
  },
  "honor-092": {
    "goalPhrase": "perform at halftime of the NBA All-Star Game",
    "calendarLabel": "NBA All-Star halftime performance",
    "readyLine": "You’re booked to perform at halftime of the NBA All-Star Game. The date is on your calendar.",
    "achievementLine": "You performed at halftime of the NBA All-Star Game.",
    "kind": "performance",
    "managerGoalPhrase": "perform at halftime of the NBA All-Star Game",
    "missedLine": "We didn’t manage to perform at halftime of the NBA All-Star Game this year."
  },
  "honor-093": {
    "goalPhrase": "headline Pitchfork Music Festival",
    "calendarLabel": "Pitchfork Music Festival headline set",
    "readyLine": "You’re booked to headline Pitchfork Music Festival. The date is on your calendar.",
    "achievementLine": "You headlined Pitchfork Music Festival.",
    "kind": "performance",
    "managerGoalPhrase": "headline Pitchfork Music Festival",
    "missedLine": "We didn’t manage to headline Pitchfork Music Festival this year."
  },
  "honor-094": {
    "goalPhrase": "perform in BBC Radio 1’s Live Lounge",
    "calendarLabel": "BBC Radio 1 Live Lounge performance",
    "readyLine": "You’re booked to perform in BBC Radio 1’s Live Lounge. The date is on your calendar.",
    "achievementLine": "You performed in BBC Radio 1’s Live Lounge.",
    "kind": "performance",
    "managerGoalPhrase": "perform in BBC Radio 1’s Live Lounge",
    "missedLine": "We didn’t manage to perform in BBC Radio 1’s Live Lounge this year."
  },
  "honor-095": {
    "goalPhrase": "sing the national anthem at the World Series",
    "calendarLabel": "World Series anthem performance",
    "readyLine": "You’re booked to sing the national anthem at the World Series. The date is on your calendar.",
    "achievementLine": "You sang the national anthem at the World Series.",
    "kind": "performance",
    "managerGoalPhrase": "sing the national anthem at the World Series",
    "missedLine": "We didn’t manage to sing the national anthem at the World Series this year."
  },
  "honor-096": {
    "goalPhrase": "get a wax figure at Madame Tussauds",
    "calendarLabel": "Madame Tussauds wax figure unveiling",
    "readyLine": "You’ve met the requirements to get a wax figure at Madame Tussauds. The date is on your calendar.",
    "achievementLine": "You now have a wax figure at Madame Tussauds.",
    "kind": "honor",
    "managerGoalPhrase": "get a wax figure at Madame Tussauds",
    "missedLine": "We didn’t manage to get a wax figure at Madame Tussauds this year."
  },
  "honor-097": {
    "goalPhrase": "have a city or state name a day in my honor",
    "calendarLabel": "Artist day proclamation",
    "readyLine": "You’ve met the requirements to have a city or state name a day in your honor. The date is on your calendar.",
    "achievementLine": "A city or state has officially named a day in your honor.",
    "kind": "honor",
    "managerGoalPhrase": "have a city or state name a day in your honor",
    "missedLine": "We didn’t manage to have a city or state name a day in your honor this year."
  },
  "honor-098": {
    "goalPhrase": "perform at the Victoria’s Secret Fashion Show",
    "calendarLabel": "Performance at the Victoria’s Secret Fashion Show",
    "readyLine": "You’re booked to perform at the Victoria’s Secret Fashion Show. The date is on your calendar.",
    "achievementLine": "You performed at the Victoria’s Secret Fashion Show.",
    "kind": "performance",
    "managerGoalPhrase": "perform at the Victoria’s Secret Fashion Show",
    "missedLine": "We didn’t manage to perform at the Victoria’s Secret Fashion Show this year."
  },
  "honor-099": {
    "goalPhrase": "perform at WrestleMania",
    "calendarLabel": "WrestleMania musical performance",
    "readyLine": "You’re booked to perform at WrestleMania. The date is on your calendar.",
    "achievementLine": "You performed at WrestleMania.",
    "kind": "performance",
    "managerGoalPhrase": "perform at WrestleMania",
    "missedLine": "We didn’t manage to perform at WrestleMania this year."
  },
  "honor-100": {
    "goalPhrase": "make the XXL Freshman Class",
    "calendarLabel": "XXL Freshman Class announcement",
    "readyLine": "You’ve met the requirements to make the XXL Freshman Class. The date is on your calendar.",
    "achievementLine": "You made the XXL Freshman Class.",
    "kind": "honor",
    "managerGoalPhrase": "make the XXL Freshman Class",
    "missedLine": "We didn’t manage to make the XXL Freshman Class this year."
  },
  "honor-101": {
    "goalPhrase": "perform on COLORS",
    "calendarLabel": "COLORS performance",
    "readyLine": "You’re booked to perform on COLORS. The date is on your calendar.",
    "achievementLine": "You performed on COLORS.",
    "kind": "performance",
    "managerGoalPhrase": "perform on COLORS",
    "missedLine": "We didn’t manage to perform on COLORS this year."
  },
  "honor-102": {
    "goalPhrase": "make the Forbes 30 Under 30 music list",
    "calendarLabel": "Forbes 30 Under 30 announcement",
    "readyLine": "You’ve met the requirements to make the Forbes 30 Under 30 music list. The date is on your calendar.",
    "achievementLine": "You made the Forbes 30 Under 30 music list.",
    "kind": "honor",
    "managerGoalPhrase": "make the Forbes 30 Under 30 music list",
    "missedLine": "We didn’t manage to make the Forbes 30 Under 30 music list this year."
  },
  "honor-103": {
    "goalPhrase": "make my Grand Ole Opry debut",
    "calendarLabel": "Grand Ole Opry debut",
    "readyLine": "You’re booked to make your Grand Ole Opry debut. The date is on your calendar.",
    "achievementLine": "You made your Grand Ole Opry debut.",
    "kind": "performance",
    "managerGoalPhrase": "make your Grand Ole Opry debut",
    "missedLine": "We didn’t manage to make your Grand Ole Opry debut this year."
  },
  "honor-104": {
    "goalPhrase": "perform in Macy’s Thanksgiving Day Parade",
    "calendarLabel": "Macy’s Thanksgiving Day Parade performance",
    "readyLine": "You’re booked to perform in Macy’s Thanksgiving Day Parade. The date is on your calendar.",
    "achievementLine": "You performed in Macy’s Thanksgiving Day Parade.",
    "kind": "performance",
    "managerGoalPhrase": "perform in Macy’s Thanksgiving Day Parade",
    "missedLine": "We didn’t manage to perform in Macy’s Thanksgiving Day Parade this year."
  },
  "honor-105": {
    "goalPhrase": "be selected for Apple Music Up Next",
    "calendarLabel": "Apple Music Up Next announcement",
    "readyLine": "You’ve met the requirements to be selected for Apple Music Up Next. The date is on your calendar.",
    "achievementLine": "You were selected for Apple Music Up Next.",
    "kind": "honor",
    "managerGoalPhrase": "be selected for Apple Music Up Next",
    "missedLine": "We didn’t manage to be selected for Apple Music Up Next this year."
  },
  "honor-106": {
    "goalPhrase": "be selected for Spotify RADAR",
    "calendarLabel": "Spotify RADAR announcement",
    "readyLine": "You’ve met the requirements to be selected for Spotify RADAR. The date is on your calendar.",
    "achievementLine": "You were selected for Spotify RADAR.",
    "kind": "honor",
    "managerGoalPhrase": "be selected for Spotify RADAR",
    "missedLine": "We didn’t manage to be selected for Spotify RADAR this year."
  },
  "honor-107": {
    "goalPhrase": "be named YouTube’s Artist on the Rise",
    "calendarLabel": "YouTube Artist on the Rise announcement",
    "readyLine": "You’ve met the requirements to be named YouTube’s Artist on the Rise. The date is on your calendar.",
    "achievementLine": "You were named YouTube’s Artist on the Rise.",
    "kind": "honor",
    "managerGoalPhrase": "be named YouTube’s Artist on the Rise",
    "missedLine": "We didn’t manage to be named YouTube’s Artist on the Rise this year."
  },
  "honor-108": {
    "goalPhrase": "be selected for VEVO DSCVR",
    "calendarLabel": "VEVO DSCVR announcement",
    "readyLine": "You’ve met the requirements to be selected for VEVO DSCVR. The date is on your calendar.",
    "achievementLine": "You were selected for VEVO DSCVR.",
    "kind": "honor",
    "managerGoalPhrase": "be selected for VEVO DSCVR",
    "missedLine": "We didn’t manage to be selected for VEVO DSCVR this year."
  }
};
},"recognition-names.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.recognitionNames = void 0;
// Names extracted from Top Prestige and Selected Honors only. Workbook: Artist_Recognition_Milestones_by_Prestige.xlsx.
const recognitionNames = exports.recognitionNames = [{
  "id": "coalition",
  "title": "Grammy Awards — Album of the Year",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-002",
  "title": "Gershwin Prize — Library of Congress Gershwin Prize for Popular Song",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-003",
  "title": "Grammy Awards — Record of the Year",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-004",
  "title": "Grammy Awards — Song of the Year",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-005",
  "title": "Kennedy Center Honors — Kennedy Center Honoree",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-006",
  "title": "Polar Music Prize — Polar Music Prize Laureate",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-007",
  "title": "Grammy Awards — Lifetime Achievement Award",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-008",
  "title": "Rock & Roll Hall of Fame — Performer Induction",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-009",
  "title": "Honorary State and Cultural Honors — United States National Medal of Arts",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-010",
  "title": "Songwriters Hall of Fame — Johnny Mercer Award",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-011",
  "title": "The Ivors — Academy Fellowship",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-012",
  "title": "Grammy Awards — Best New Artist",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-013",
  "title": "Grammy Awards — Trustees Award",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-014",
  "title": "Rock & Roll Hall of Fame — Musical Excellence Award",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-015",
  "title": "Rock & Roll Hall of Fame — Musical Influence Award",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-016",
  "title": "Songwriters Hall of Fame — Induction",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-017",
  "title": "BRIT Awards — Global Icon",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-018",
  "title": "Grammy Awards — Producer of the Year, Non-Classical",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-019",
  "title": "Grammy Awards — Songwriter of the Year, Non-Classical",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-020",
  "title": "Honorary State and Cultural Honors — Commander / Officer of a National Order for Music or Culture",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-021",
  "title": "Latin Grammy Awards — Album of the Year",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-022",
  "title": "Latin Grammy Awards — Record of the Year",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-023",
  "title": "Latin Grammy Awards — Song of the Year",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-024",
  "title": "MusiCares Person of the Year — MusiCares Person of the Year",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-025",
  "title": "Rock & Roll Hall of Fame — Ahmet Ertegun Award",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-026",
  "title": "The Ivors — Outstanding Song Collection",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-027",
  "title": "The Ivors — Songwriter of the Year",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-028",
  "title": "Latin Grammy Awards — Person of the Year",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-029",
  "title": "Mercury Prize — Album of the Year",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-030",
  "title": "The Ivors — Best Song Musically and Lyrically",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-031",
  "title": "The Ivors — Icon Award",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-032",
  "title": "BRIT Awards — Album of the Year",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-033",
  "title": "Grammy Awards — Best Rap Album",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-034",
  "title": "Latin Grammy Awards — Lifetime Achievement Award",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-035",
  "title": "The Ivors — Best Album",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-036",
  "title": "The Ivors — Special International Award",
  "source": "Top Prestige",
  "sourceTier": "S+"
}, {
  "id": "award-037",
  "title": "BRIT Awards — Artist of the Year",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-038",
  "title": "CFDA Fashion Awards — Fashion Icon Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-039",
  "title": "Grammy Awards — Best Pop Solo Performance",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-040",
  "title": "Grammy Awards — Best Pop Vocal Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-041",
  "title": "Grammy Awards — Best R&B Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-042",
  "title": "The Ivors — Best Contemporary Song",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-043",
  "title": "The Ivors — Visionary Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-044",
  "title": "BET Awards — Ultimate Icon Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-045",
  "title": "BRIT Awards — Group of the Year",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-046",
  "title": "Grammy Awards — Best Country Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-047",
  "title": "Grammy Awards — Best Pop Duo/Group Performance",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-048",
  "title": "Grammy Awards — Best R&B Song",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-049",
  "title": "Grammy Awards — Best Rap Song",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-050",
  "title": "Latin Grammy Awards — Best New Artist",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-051",
  "title": "Latin Grammy Awards — Trustees Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-052",
  "title": "MTV Video Music Awards — Video Vanguard Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-053",
  "title": "Songwriters Hall of Fame — Pioneer Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-054",
  "title": "Songwriters Hall of Fame — Visionary Leadership Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-055",
  "title": "ARIA Awards — ARIA Hall of Fame Induction",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-056",
  "title": "BET Awards — Lifetime Achievement Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-057",
  "title": "BRIT Awards — Song of the Year",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-058",
  "title": "CMA Awards — Willie Nelson Lifetime Achievement Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-059",
  "title": "Grammy Awards — Best Alternative Music Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-060",
  "title": "Grammy Awards — Best Country Song",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-061",
  "title": "Grammy Awards — Best Música Urbana Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-062",
  "title": "Grammy Awards — Best R&B Performance",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-063",
  "title": "Grammy Awards — Best Rap Performance",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-064",
  "title": "Grammy Awards — Best Rock Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-065",
  "title": "JUNO Awards — Canadian Music Hall of Fame Induction",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-066",
  "title": "Polaris Music Prize — Polaris Music Prize",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-067",
  "title": "Songwriters Hall of Fame — Howie Richmond Hitmaker Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-068",
  "title": "American Music Awards — Icon Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-069",
  "title": "American Music Awards — Lifetime Achievement Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-070",
  "title": "CMA Awards — Entertainer of the Year",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-071",
  "title": "Grammy Awards — Best African Music Performance",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-072",
  "title": "Grammy Awards — Best Dance/Electronic Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-073",
  "title": "Grammy Awards — Best Global Music Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-074",
  "title": "Grammy Awards — Best Latin Pop Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-075",
  "title": "Grammy Awards — Best Melodic Rap Performance",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-076",
  "title": "Grammy Awards — Best Music Video",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-077",
  "title": "Grammy Awards — Best Progressive R&B Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-078",
  "title": "Grammy Awards — Best Rock Song",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-079",
  "title": "Latin Grammy Awards — Best Alternative Music Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-080",
  "title": "Latin Grammy Awards — Best Alternative Song",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-081",
  "title": "Latin Grammy Awards — Best Contemporary Pop Vocal Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-082",
  "title": "Latin Grammy Awards — Best Merengue/Bachata Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-083",
  "title": "Latin Grammy Awards — Best Pop Song",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-084",
  "title": "Latin Grammy Awards — Best Portuguese Language Contemporary Pop Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-085",
  "title": "Latin Grammy Awards — Best Portuguese Language Rock or Alternative Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-086",
  "title": "Latin Grammy Awards — Best Portuguese Language Song",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-087",
  "title": "Latin Grammy Awards — Best Rap/Hip Hop Song",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-088",
  "title": "Latin Grammy Awards — Best Reggaeton Performance",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-089",
  "title": "Latin Grammy Awards — Best Salsa Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-090",
  "title": "Latin Grammy Awards — Best Singer-Songwriter Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-091",
  "title": "Latin Grammy Awards — Best Traditional Pop Vocal Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-092",
  "title": "Latin Grammy Awards — Best Tropical Song",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-093",
  "title": "Latin Grammy Awards — Best Urban Music Album",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-094",
  "title": "Latin Grammy Awards — Best Urban Song",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-095",
  "title": "MTV Video Music Awards — Global Icon Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-096",
  "title": "NAACP Image Awards — Chairman's Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-097",
  "title": "NAACP Image Awards — President's Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-098",
  "title": "Songwriters Hall of Fame — Hal David Starlight Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-099",
  "title": "The Fashion Awards — Cultural Innovator Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-100",
  "title": "The Fashion Awards — Outstanding Achievement Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-101",
  "title": "BET Awards — Humanitarian Award",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-102",
  "title": "BRIT Awards — Best New Artist",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-103",
  "title": "Grammy Awards — Best Country Solo Performance",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-104",
  "title": "Grammy Awards — Best Dance Pop Recording",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-105",
  "title": "Grammy Awards — Best Dance/Electronic Recording",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-106",
  "title": "Grammy Awards — Best Global Music Performance",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-107",
  "title": "Grammy Awards — Best Rock Performance",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-108",
  "title": "Grammy Awards — Best Traditional R&B Performance",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "award-109",
  "title": "MTV Video Music Awards — Video of the Year",
  "source": "Top Prestige",
  "sourceTier": "S"
}, {
  "id": "honor-001",
  "title": "Apple Music Super Bowl Halftime Show",
  "source": "Selected Honors",
  "sourceTier": "S+"
}, {
  "id": "honor-002",
  "title": "Perform at an Olympic Opening or Closing Ceremony",
  "source": "Selected Honors",
  "sourceTier": "S+"
}, {
  "id": "independent",
  "title": "Glastonbury Pyramid Stage Headline Set",
  "source": "Selected Honors",
  "sourceTier": "S+"
}, {
  "id": "honor-004",
  "title": "Perform at a FIFA World Cup Opening, Closing or Final Ceremony",
  "source": "Selected Honors",
  "sourceTier": "S+"
}, {
  "id": "crew",
  "title": "Coachella Headline Set",
  "source": "Selected Honors",
  "sourceTier": "S+"
}, {
  "id": "honor-006",
  "title": "James Bond Theme Song Commission",
  "source": "Selected Honors",
  "sourceTier": "S+"
}, {
  "id": "honor-007",
  "title": "Official Olympic Song or Theme Commission",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-008",
  "title": "Royal Jubilee or Coronation Concert Performance",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-009",
  "title": "UEFA Champions League Final Kick Off Show",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-010",
  "title": "United Nations Messenger of Peace Appointment",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-011",
  "title": "Glastonbury Legend Slot",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-012",
  "title": "Official FIFA World Cup Song Commission",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-013",
  "title": "Perform a Super Bowl Pregame Anthem",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-014",
  "title": "Perform on the Grammy Awards Telecast",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-015",
  "title": "TIME Cover",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-016",
  "title": "Guest in the Super Bowl Halftime Show",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-017",
  "title": "Kennedy Center Honors Tribute",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-018",
  "title": "Perform on the Academy Awards Telecast",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-019",
  "title": "Vogue Cover",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-020",
  "title": "Wembley Stadium Headline Concert",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-021",
  "title": "White House State Dinner Performance",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-022",
  "title": "Perform the National Anthem at a Major International Final",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-023",
  "title": "Presidential Inauguration Performance",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-024",
  "title": "Rock & Roll Hall of Fame Induction Ceremony",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-025",
  "title": "Rock in Rio Headline Set",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-026",
  "title": "Saturday Night Live Host and Musical Guest",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-027",
  "title": "UNESCO Goodwill Ambassador Appointment",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-028",
  "title": "UNICEF Goodwill Ambassador Appointment",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-029",
  "title": "Carnegie Hall Debut or Headline Concert",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-030",
  "title": "Grand Ole Opry Membership",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-031",
  "title": "Hollywood Walk of Fame Star in Recording",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-032",
  "title": "Lollapalooza Headline Set",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "backing",
  "title": "Madison Square Garden Headline Concert",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-034",
  "title": "MusiCares Person of the Year Tribute",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-035",
  "title": "Rolling Stone Cover",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-036",
  "title": "TIME100 Selection",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-037",
  "title": "UNESCO Artist for Peace Appointment",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-038",
  "title": "British Vogue Cover",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-039",
  "title": "Met Gala Invitation",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-040",
  "title": "Montreux Jazz Festival Headline Set",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-041",
  "title": "Museum Career Retrospective Exhibition",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-042",
  "title": "Nobel Peace Prize Concert Performance",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-043",
  "title": "Primavera Sound Headline Set",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-044",
  "title": "Royal Albert Hall Headline Concert",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-045",
  "title": "Sphere Residency",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-046",
  "title": "Tomorrowland Mainstage Headline Set",
  "source": "Selected Honors",
  "sourceTier": "S"
}, {
  "id": "honor-047",
  "title": "BST Hyde Park Headline Show",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-048",
  "title": "National Cultural Ambassador Appointment",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-049",
  "title": "Royal Variety Performance Invitation",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-050",
  "title": "Sydney Opera House Headline Performance",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-051",
  "title": "Major Artist Tribute Concert Invitation",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-052",
  "title": "Perform on the BRIT Awards Telecast",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-053",
  "title": "Reading and Leeds Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-054",
  "title": "Roskilde Festival Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-055",
  "title": "Saturday Night Live Musical Guest",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-056",
  "title": "Vanity Fair Cover",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-057",
  "title": "Bonnaroo Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-058",
  "title": "FIFA Music Ambassador Appointment",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-059",
  "title": "Las Vegas Residency",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-060",
  "title": "MTV Unplugged Special",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-061",
  "title": "New Year's Eve Times Square Headline Performance",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-062",
  "title": "Newport Jazz Festival Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-063",
  "title": "Perform on the MTV Video Music Awards Telecast",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-064",
  "title": "The O2 Arena Headline Concert",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-065",
  "title": "Apollo Theater Headline Performance",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-066",
  "title": "Austin City Limits Festival Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-067",
  "title": "Fuji Rock Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-068",
  "title": "Newport Folk Festival Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-069",
  "title": "Perform on the BET Awards Telecast",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-070",
  "title": "Ultra Miami Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-071",
  "title": "Vogue World Performance",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-072",
  "title": "Afro Nation Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-073",
  "title": "EDC Las Vegas Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-074",
  "title": "ESSENCE Festival Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-075",
  "title": "GQ Cover",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-076",
  "title": "Outside Lands Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-077",
  "title": "Rolling Loud Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-078",
  "title": "Summer Sonic Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-079",
  "title": "TCL Chinese Theatre Handprints Ceremony",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-080",
  "title": "Austin City Limits Television Episode",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-081",
  "title": "Billboard Cover",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-082",
  "title": "Global Citizen Festival Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-083",
  "title": "Governors Ball Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-084",
  "title": "NPR Tiny Desk Concert",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-085",
  "title": "Red Rocks Headline Concert",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-086",
  "title": "Wireless Festival Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-087",
  "title": "BBC Radio 1 Big Weekend Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-088",
  "title": "Mawazine Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-089",
  "title": "Cape Town International Jazz Festival Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-090",
  "title": "Key to the City Presentation",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-091",
  "title": "Later... with Jools Holland Performance",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-092",
  "title": "NBA All-Star Game Halftime Performance",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-093",
  "title": "Pitchfork Music Festival Headline Set",
  "source": "Selected Honors",
  "sourceTier": "A"
}, {
  "id": "honor-094",
  "title": "BBC Radio 1 Live Lounge",
  "source": "Selected Honors",
  "sourceTier": "B"
}, {
  "id": "honor-095",
  "title": "World Series National Anthem Performance",
  "source": "Selected Honors",
  "sourceTier": "B"
}, {
  "id": "honor-096",
  "title": "Madame Tussauds Wax Figure Unveiling",
  "source": "Selected Honors",
  "sourceTier": "B"
}, {
  "id": "honor-097",
  "title": "Official City or State Artist Day Proclamation",
  "source": "Selected Honors",
  "sourceTier": "B"
}, {
  "id": "honor-098",
  "title": "Victoria's Secret Fashion Show Performance",
  "source": "Selected Honors",
  "sourceTier": "B"
}, {
  "id": "honor-099",
  "title": "WrestleMania Featured Musical Performance",
  "source": "Selected Honors",
  "sourceTier": "B"
}, {
  "id": "honor-100",
  "title": "XXL Freshman Class",
  "source": "Selected Honors",
  "sourceTier": "B"
}, {
  "id": "honor-101",
  "title": "COLORS Performance",
  "source": "Selected Honors",
  "sourceTier": "B"
}, {
  "id": "honor-102",
  "title": "Forbes 30 Under 30 Music Selection",
  "source": "Selected Honors",
  "sourceTier": "B"
}, {
  "id": "honor-103",
  "title": "Grand Ole Opry Debut",
  "source": "Selected Honors",
  "sourceTier": "B"
}, {
  "id": "honor-104",
  "title": "Macy's Thanksgiving Day Parade Featured Performance",
  "source": "Selected Honors",
  "sourceTier": "B"
}, {
  "id": "honor-105",
  "title": "Apple Music Up Next Selection",
  "source": "Selected Honors",
  "sourceTier": "B"
}, {
  "id": "honor-106",
  "title": "Spotify RADAR Selection",
  "source": "Selected Honors",
  "sourceTier": "B"
}, {
  "id": "honor-107",
  "title": "YouTube Artist on the Rise Selection",
  "source": "Selected Honors",
  "sourceTier": "C"
}, {
  "id": "honor-108",
  "title": "VEVO DSCVR Artist Selection",
  "source": "Selected Honors",
  "sourceTier": "C"
}];
},"milestone-connections.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.milestoneConnections = void 0;
// Individually reviewed game connections, keyed by stable milestone ID.
// These circles provide fictional backing, not real-world control or eligibility.
const milestoneConnections = exports.milestoneConnections = {
  "coalition": ["council", "producers"],
  // Grammy Awards — Album of the Year
  "award-002": ["apple", "politics"],
  // Gershwin Prize — Library of Congress Gershwin Prize for Popular Song
  "award-003": ["producers", "council"],
  // Grammy Awards — Record of the Year
  "award-004": ["apple", "producers"],
  // Grammy Awards — Song of the Year
  "award-005": ["politics", "apple"],
  // Kennedy Center Honors — Kennedy Center Honoree
  "award-006": ["council", "apple"],
  // Polar Music Prize — Polar Music Prize Laureate
  "award-007": ["council", "legacy"],
  // Grammy Awards — Lifetime Achievement Award
  "award-008": ["rock", "council"],
  // Rock & Roll Hall of Fame — Performer Induction
  "award-009": ["politics", "artWorld"],
  // Honorary State and Cultural Honors — United States National Medal of Arts
  "award-010": ["apple", "producers"],
  // Songwriters Hall of Fame — Johnny Mercer Award
  "award-011": ["apple", "producers"],
  // The Ivors — Academy Fellowship
  "award-012": ["council", "genZ"],
  // Grammy Awards — Best New Artist
  "award-013": ["council", "producers"],
  // Grammy Awards — Trustees Award
  "award-014": ["rock", "producers"],
  // Rock & Roll Hall of Fame — Musical Excellence Award
  "award-015": ["rock", "apple"],
  // Rock & Roll Hall of Fame — Musical Influence Award
  "award-016": ["apple", "producers"],
  // Songwriters Hall of Fame — Induction
  "award-017": ["council", "duaFriends"],
  // BRIT Awards — Global Icon
  "award-018": ["producers", "council"],
  // Grammy Awards — Producer of the Year, Non-Classical
  "award-019": ["apple", "producers"],
  // Grammy Awards — Songwriter of the Year, Non-Classical
  "award-020": ["politics", "artWorld"],
  // Honorary State and Cultural Honors — Commander / Officer of a National Order for Music or Culture
  "award-021": ["latin", "producers"],
  // Latin Grammy Awards — Album of the Year
  "award-022": ["latin", "producers"],
  // Latin Grammy Awards — Record of the Year
  "award-023": ["latin", "apple"],
  // Latin Grammy Awards — Song of the Year
  "award-024": ["philanthropy", "council"],
  // MusiCares Person of the Year — MusiCares Person of the Year
  "award-025": ["council", "agency"],
  // Rock & Roll Hall of Fame — Ahmet Ertegun Award
  "award-026": ["apple", "producers"],
  // The Ivors — Outstanding Song Collection
  "award-027": ["apple", "producers"],
  // The Ivors — Songwriter of the Year
  "award-028": ["latin", "council"],
  // Latin Grammy Awards — Person of the Year
  "award-029": ["indie", "producers"],
  // Mercury Prize — Album of the Year
  "award-030": ["apple", "producers"],
  // The Ivors — Best Song Musically and Lyrically
  "award-031": ["apple", "council"],
  // The Ivors — Icon Award
  "award-032": ["duaFriends", "producers"],
  // BRIT Awards — Album of the Year
  "award-033": ["web", "producers"],
  // Grammy Awards — Best Rap Album
  "award-034": ["latin", "council"],
  // Latin Grammy Awards — Lifetime Achievement Award
  "award-035": ["apple", "producers"],
  // The Ivors — Best Album
  "award-036": ["apple", "council"],
  // The Ivors — Special International Award
  "award-037": ["duaFriends", "council"],
  // BRIT Awards — Artist of the Year
  "award-038": ["fashion", "luxury"],
  // CFDA Fashion Awards — Fashion Icon Award
  "award-039": ["students", "producers"],
  // Grammy Awards — Best Pop Solo Performance
  "award-040": ["students", "producers"],
  // Grammy Awards — Best Pop Vocal Album
  "award-041": ["rnb", "producers"],
  // Grammy Awards — Best R&B Album
  "award-042": ["apple", "producers"],
  // The Ivors — Best Contemporary Song
  "award-043": ["producers", "artWorld"],
  // The Ivors — Visionary Award
  "award-044": ["legacy", "council"],
  // BET Awards — Ultimate Icon Award
  "award-045": ["aeg", "council"],
  // BRIT Awards — Group of the Year
  "award-046": ["country", "producers"],
  // Grammy Awards — Best Country Album
  "award-047": ["students", "popBoys"],
  // Grammy Awards — Best Pop Duo/Group Performance
  "award-048": ["rnb", "apple"],
  // Grammy Awards — Best R&B Song
  "award-049": ["web", "apple"],
  // Grammy Awards — Best Rap Song
  "award-050": ["latin", "council"],
  // Latin Grammy Awards — Best New Artist
  "award-051": ["latin", "council"],
  // Latin Grammy Awards — Trustees Award
  "award-052": ["legacy", "artWorld"],
  // MTV Video Music Awards — Video Vanguard Award
  "award-053": ["apple", "council"],
  // Songwriters Hall of Fame — Pioneer Award
  "award-054": ["council", "apple"],
  // Songwriters Hall of Fame — Visionary Leadership Award
  "award-055": ["council", "rock"],
  // ARIA Awards — ARIA Hall of Fame Induction
  "award-056": ["legacy", "council"],
  // BET Awards — Lifetime Achievement Award
  "award-057": ["duaFriends", "producers"],
  // BRIT Awards — Song of the Year
  "award-058": ["country", "council"],
  // CMA Awards — Willie Nelson Lifetime Achievement Award
  "award-059": ["indie", "producers"],
  // Grammy Awards — Best Alternative Music Album
  "award-060": ["country", "apple"],
  // Grammy Awards — Best Country Song
  "award-061": ["latin", "rosaliaGuests"],
  // Grammy Awards — Best Música Urbana Album
  "award-062": ["rnb", "producers"],
  // Grammy Awards — Best R&B Performance
  "award-063": ["web", "producers"],
  // Grammy Awards — Best Rap Performance
  "award-064": ["rock", "producers"],
  // Grammy Awards — Best Rock Album
  "award-065": ["council", "apple"],
  // JUNO Awards — Canadian Music Hall of Fame Induction
  "award-066": ["indie", "producers"],
  // Polaris Music Prize — Polaris Music Prize
  "award-067": ["apple", "council"],
  // Songwriters Hall of Fame — Howie Richmond Hitmaker Award
  "award-068": ["students", "council"],
  // American Music Awards — Icon Award
  "award-069": ["legacy", "council"],
  // American Music Awards — Lifetime Achievement Award
  "award-070": ["country", "agency"],
  // CMA Awards — Entertainer of the Year
  "award-071": ["afrobeats", "producers"],
  // Grammy Awards — Best African Music Performance
  "award-072": ["edm", "producers"],
  // Grammy Awards — Best Dance/Electronic Album
  "award-073": ["afrobeats", "council"],
  // Grammy Awards — Best Global Music Album
  "award-074": ["latin", "producers"],
  // Grammy Awards — Best Latin Pop Album
  "award-075": ["rapCollaborators", "producers"],
  // Grammy Awards — Best Melodic Rap Performance
  "award-076": ["artWorld", "producers"],
  // Grammy Awards — Best Music Video
  "award-077": ["rnb", "producers"],
  // Grammy Awards — Best Progressive R&B Album
  "award-078": ["rock", "apple"],
  // Grammy Awards — Best Rock Song
  "award-079": ["latin", "indie"],
  // Latin Grammy Awards — Best Alternative Music Album
  "award-080": ["latin", "apple"],
  // Latin Grammy Awards — Best Alternative Song
  "award-081": ["latin", "producers"],
  // Latin Grammy Awards — Best Contemporary Pop Vocal Album
  "award-082": ["latin", "producers"],
  // Latin Grammy Awards — Best Merengue/Bachata Album
  "award-083": ["latin", "apple"],
  // Latin Grammy Awards — Best Pop Song
  "award-084": ["latin", "producers"],
  // Latin Grammy Awards — Best Portuguese Language Contemporary Pop Album
  "award-085": ["latin", "rock"],
  // Latin Grammy Awards — Best Portuguese Language Rock or Alternative Album
  "award-086": ["latin", "apple"],
  // Latin Grammy Awards — Best Portuguese Language Song
  "award-087": ["latin", "web"],
  // Latin Grammy Awards — Best Rap/Hip Hop Song
  "award-088": ["latin", "rosaliaGuests"],
  // Latin Grammy Awards — Best Reggaeton Performance
  "award-089": ["latin", "producers"],
  // Latin Grammy Awards — Best Salsa Album
  "award-090": ["latin", "apple"],
  // Latin Grammy Awards — Best Singer-Songwriter Album
  "award-091": ["latin", "producers"],
  // Latin Grammy Awards — Best Traditional Pop Vocal Album
  "award-092": ["latin", "apple"],
  // Latin Grammy Awards — Best Tropical Song
  "award-093": ["latin", "producers"],
  // Latin Grammy Awards — Best Urban Music Album
  "award-094": ["latin", "apple"],
  // Latin Grammy Awards — Best Urban Song
  "award-095": ["legacy", "agency"],
  // MTV Video Music Awards — Global Icon Award
  "award-096": ["philanthropy", "court"],
  // NAACP Image Awards — Chairman's Award
  "award-097": ["philanthropy", "court"],
  // NAACP Image Awards — President's Award
  "award-098": ["apple", "genZ"],
  // Songwriters Hall of Fame — Hal David Starlight Award
  "award-099": ["fashion", "luxury"],
  // The Fashion Awards — Cultural Innovator Award
  "award-100": ["fashion", "models"],
  // The Fashion Awards — Outstanding Achievement Award
  "award-101": ["philanthropy", "legacy"],
  // BET Awards — Humanitarian Award
  "award-102": ["duaFriends", "council"],
  // BRIT Awards — Best New Artist
  "award-103": ["country", "producers"],
  // Grammy Awards — Best Country Solo Performance
  "award-104": ["edm", "duaFriends"],
  // Grammy Awards — Best Dance Pop Recording
  "award-105": ["edm", "producers"],
  // Grammy Awards — Best Dance/Electronic Recording
  "award-106": ["afrobeats", "agency"],
  // Grammy Awards — Best Global Music Performance
  "award-107": ["rock", "producers"],
  // Grammy Awards — Best Rock Performance
  "award-108": ["legacy", "rnb"],
  // Grammy Awards — Best Traditional R&B Performance
  "award-109": ["artWorld", "students"],
  // MTV Video Music Awards — Video of the Year
  "honor-001": ["agency", "legacy"],
  // Apple Music Super Bowl Halftime Show
  "honor-002": ["agency", "athletes"],
  // Perform at an Olympic Opening or Closing Ceremony
  "independent": ["agency", "rock"],
  // Glastonbury Pyramid Stage Headline Set
  "honor-004": ["agency", "latin"],
  // Perform at a FIFA World Cup Opening, Closing or Final Ceremony
  "crew": ["agency", "aeg"],
  // Coachella Headline Set
  "honor-006": ["producers", "wellnessFriends"],
  // James Bond Theme Song Commission
  "honor-007": ["producers", "athletes"],
  // Official Olympic Song or Theme Commission
  "honor-008": ["agency", "apple"],
  // Royal Jubilee or Coronation Concert Performance
  "honor-009": ["agency", "duaFriends"],
  // UEFA Champions League Final Kick Off Show
  "honor-010": ["philanthropy", "politics"],
  // United Nations Messenger of Peace Appointment
  "honor-011": ["rock", "agency"],
  // Glastonbury Legend Slot
  "honor-012": ["latin", "producers"],
  // Official FIFA World Cup Song Commission
  "honor-013": ["agency", "athletes"],
  // Perform a Super Bowl Pregame Anthem
  "honor-014": ["council", "producers"],
  // Perform on the Grammy Awards Telecast
  "honor-015": ["agency", "royalty"],
  // TIME Cover
  "honor-016": ["legacy", "agency"],
  // Guest in the Super Bowl Halftime Show
  "honor-017": ["apple", "politics"],
  // Kennedy Center Honors Tribute
  "honor-018": ["agency", "factory"],
  // Perform on the Academy Awards Telecast
  "honor-019": ["fashion", "models"],
  // Vogue Cover
  "honor-020": ["agency", "students"],
  // Wembley Stadium Headline Concert
  "honor-021": ["politics", "agency"],
  // White House State Dinner Performance
  "honor-022": ["athletes", "agency"],
  // Perform the National Anthem at a Major International Final
  "honor-023": ["politics", "agency"],
  // Presidential Inauguration Performance
  "honor-024": ["rock", "council"],
  // Rock & Roll Hall of Fame Induction Ceremony
  "honor-025": ["agency", "latin"],
  // Rock in Rio Headline Set
  "honor-026": ["alumni", "comedy"],
  // Saturday Night Live Host and Musical Guest
  "honor-027": ["philanthropy", "politics"],
  // UNESCO Goodwill Ambassador Appointment
  "honor-028": ["philanthropy", "agency"],
  // UNICEF Goodwill Ambassador Appointment
  "honor-029": ["agency", "factory"],
  // Carnegie Hall Debut or Headline Concert
  "honor-030": ["country", "agency"],
  // Grand Ole Opry Membership
  "honor-031": ["council", "agency"],
  // Hollywood Walk of Fame Star in Recording
  "honor-032": ["agency", "rock"],
  // Lollapalooza Headline Set
  "backing": ["agency", "council"],
  // Madison Square Garden Headline Concert
  "honor-034": ["philanthropy", "council"],
  // MusiCares Person of the Year Tribute
  "honor-035": ["council", "rock"],
  // Rolling Stone Cover
  "honor-036": ["philanthropy", "royalty"],
  // TIME100 Selection
  "honor-037": ["artWorld", "philanthropy"],
  // UNESCO Artist for Peace Appointment
  "honor-038": ["fashion", "models"],
  // British Vogue Cover
  "honor-039": ["fashion", "reality"],
  // Met Gala Invitation
  "honor-040": ["agency", "rnb"],
  // Montreux Jazz Festival Headline Set
  "honor-041": ["artWorld", "agency"],
  // Museum Career Retrospective Exhibition
  "honor-042": ["philanthropy", "agency"],
  // Nobel Peace Prize Concert Performance
  "honor-043": ["agency", "indie"],
  // Primavera Sound Headline Set
  "honor-044": ["agency", "apple"],
  // Royal Albert Hall Headline Concert
  "honor-045": ["agency", "producers"],
  // Sphere Residency
  "honor-046": ["edm", "agency"],
  // Tomorrowland Mainstage Headline Set
  "honor-047": ["agency", "rock"],
  // BST Hyde Park Headline Show
  "honor-048": ["politics", "philanthropy"],
  // National Cultural Ambassador Appointment
  "honor-049": ["agency", "factory"],
  // Royal Variety Performance Invitation
  "honor-050": ["agency", "apple"],
  // Sydney Opera House Headline Performance
  "honor-051": ["council", "apple"],
  // Major Artist Tribute Concert Invitation
  "honor-052": ["council", "duaFriends"],
  // Perform on the BRIT Awards Telecast
  "honor-053": ["rock", "agency"],
  // Reading and Leeds Headline Set
  "honor-054": ["agency", "indie"],
  // Roskilde Festival Headline Set
  "honor-055": ["alumni", "agency"],
  // Saturday Night Live Musical Guest
  "honor-056": ["agency", "prestigeActors"],
  // Vanity Fair Cover
  "honor-057": ["agency", "rock"],
  // Bonnaroo Headline Set
  "honor-058": ["athletes", "latin"],
  // FIFA Music Ambassador Appointment
  "honor-059": ["agency", "council"],
  // Las Vegas Residency
  "honor-060": ["apple", "producers"],
  // MTV Unplugged Special
  "honor-061": ["agency", "mainstream"],
  // New Year's Eve Times Square Headline Performance
  "honor-062": ["rnb", "agency"],
  // Newport Jazz Festival Headline Set
  "honor-063": ["agency", "legacy"],
  // Perform on the MTV Video Music Awards Telecast
  "honor-064": ["agency", "duaFriends"],
  // The O2 Arena Headline Concert
  "honor-065": ["rnb", "agency"],
  // Apollo Theater Headline Performance
  "honor-066": ["rock", "agency"],
  // Austin City Limits Festival Headline Set
  "honor-067": ["rock", "agency"],
  // Fuji Rock Headline Set
  "honor-068": ["apple", "indie"],
  // Newport Folk Festival Headline Set
  "honor-069": ["legacy", "agency"],
  // Perform on the BET Awards Telecast
  "honor-070": ["edm", "agency"],
  // Ultra Miami Headline Set
  "honor-071": ["fashion", "duaFriends"],
  // Vogue World Performance
  "honor-072": ["afrobeats", "agency"],
  // Afro Nation Headline Set
  "honor-073": ["edm", "agency"],
  // EDC Las Vegas Headline Set
  "honor-074": ["legacy", "rnb"],
  // ESSENCE Festival Headline Set
  "honor-075": ["fashion", "taste"],
  // GQ Cover
  "honor-076": ["agency", "indie"],
  // Outside Lands Headline Set
  "honor-077": ["rapCollaborators", "agency"],
  // Rolling Loud Headline Set
  "honor-078": ["rock", "agency"],
  // Summer Sonic Headline Set
  "honor-079": ["agency", "youngHollywood"],
  // TCL Chinese Theatre Handprints Ceremony
  "honor-080": ["apple", "agency"],
  // Austin City Limits Television Episode
  "honor-081": ["council", "agency"],
  // Billboard Cover
  "honor-082": ["philanthropy", "agency"],
  // Global Citizen Festival Headline Set
  "honor-083": ["agency", "aeg"],
  // Governors Ball Headline Set
  "honor-084": ["apple", "producers"],
  // NPR Tiny Desk Concert
  "honor-085": ["agency", "rock"],
  // Red Rocks Headline Concert
  "honor-086": ["rapCollaborators", "agency"],
  // Wireless Festival Headline Set
  "honor-087": ["duaFriends", "agency"],
  // BBC Radio 1 Big Weekend Headline Set
  "honor-088": ["afrobeats", "latin"],
  // Mawazine Headline Set
  "honor-089": ["rnb", "afrobeats"],
  // Cape Town International Jazz Festival Headline Set
  "honor-090": ["politics", "philanthropy"],
  // Key to the City Presentation
  "honor-091": ["apple", "producers"],
  // Later... with Jools Holland Performance
  "honor-092": ["athletes", "agency"],
  // NBA All-Star Game Halftime Performance
  "honor-093": ["indie", "agency"],
  // Pitchfork Music Festival Headline Set
  "honor-094": ["duaFriends"],
  // BBC Radio 1 Live Lounge
  "honor-095": ["athletes"],
  // World Series National Anthem Performance
  "honor-096": ["agency", "reality"],
  // Madame Tussauds Wax Figure Unveiling
  "honor-097": ["politics"],
  // Official City or State Artist Day Proclamation
  "honor-098": ["fashion"],
  // Victoria's Secret Fashion Show Performance
  "honor-099": ["athletes"],
  // WrestleMania Featured Musical Performance
  "honor-100": ["regionalRap"],
  // XXL Freshman Class
  "honor-101": ["rnb"],
  // COLORS Performance
  "honor-102": ["council"],
  // Forbes 30 Under 30 Music Selection
  "honor-103": ["country"],
  // Grand Ole Opry Debut
  "honor-104": ["agency"],
  // Macy's Thanksgiving Day Parade Featured Performance
  "honor-105": ["council"],
  // Apple Music Up Next Selection
  "honor-106": ["council"],
  // Spotify RADAR Selection
  "honor-107": ["council"],
  // YouTube Artist on the Rise Selection
  "honor-108": ["producers"] // VEVO DSCVR Artist Selection
};
},"public-profile.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.PROFILE_REWARDS = exports.PROFILE_CATEGORY_LIMITS = void 0;
exports.milestoneProfile = milestoneProfile;
exports.syncPublicProfile = syncPublicProfile;
// Lasting campaign recognition, derived from earned milestone history.
const PROFILE_REWARDS = exports.PROFILE_REWARDS = {
  breakthrough: 4,
  established: 7,
  acclaimed: 10,
  icon: 15,
  legacy: 20
};
// Early honors alone cannot be farmed into superstar status.
const PROFILE_CATEGORY_LIMITS = exports.PROFILE_CATEGORY_LIMITS = {
  breakthrough: 19,
  established: 20,
  acclaimed: 35,
  icon: 50,
  legacy: 50
};
function milestoneProfile(results, objectives) {
  const totals = Object.fromEntries(Object.keys(PROFILE_REWARDS).map(k => [k, 0])),
    counts = {},
    seen = new Set();
  for (const result of results || []) {
    if (!result.awarded) continue;
    const definition = objectives.find(o => o.id === result.id),
      tier = definition?.tier;
    if (!PROFILE_REWARDS[tier]) continue;
    const key = `${result.id}:${result.year}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const repeat = counts[result.id] || 0;
    counts[result.id] = repeat + 1;
    if (definition.once && repeat) continue;
    totals[tier] += PROFILE_REWARDS[tier] * Math.pow(.5, repeat);
  }
  return Math.min(100, Math.floor(Object.entries(totals).reduce((n, [tier, points]) => n + Math.min(points, PROFILE_CATEGORY_LIMITS[tier]), 0)));
}
function syncPublicProfile(s, objectives) {
  if (!s.annual) return 0;
  const player = s.characters.find(c => c.id === 'ivan');
  if (!player) return 0;
  const before = player.profile || 0;
  player.profile = milestoneProfile(s.annualResults, objectives);
  // Campaign player rank must use profile, not old authored/absolute-reach overrides.
  delete player.celebrityTier;
  delete player.reach;
  return player.profile - before;
}
},"atmosphere.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.careerPresence = careerPresence;
exports.tickAtmosphere = tickAtmosphere;
// Small, persistent career encounters. No RNG consumption or hidden stat bonuses.
const present = c => c && !['dead', 'removed', 'imprisoned', 'detained', 'house_arrest', 'sidelined'].includes(c.status);
function careerPresence(s) {
  const wins = (s.annualResults || []).filter(x => x.awarded).length;
  const tracks = (s.musicCatalog || []).filter(x => x.kind === 'track' && Number.isFinite(x.releasedDay) && x.releasedDay <= s.day);
  const shows = (s.performances || []).flatMap(t => t.results || []);
  const profile = s.characters.find(c => c.id === 'ivan')?.profile || 0;
  return {
    level: profile >= 75 ? 3 : profile >= 40 ? 2 : profile >= 20 ? 1 : 0,
    tracks,
    shows,
    wins
  };
}
function tickAtmosphere(s) {
  if (!s.annual || !present(s.characters.find(c => c.id === 'ivan'))) return;
  const m = s.atmosphere ??= {
    seen: {},
    lastDay: -100,
    fanVisits: 0
  };
  m.seen ??= {};
  const p = careerPresence(s),
    manager = s.characters.find(c => c.id === 'playerCrew0' && present(c));
  if (!manager) return;
  const fans = s.characters.filter(c => present(c) && s.groups.some(g => g.id === c.group && g.audience));
  const fan = fans.find(c => c.id === m.fan) || fans.find(c => c.group === 'coreFans') || fans[0];
  if (fan) m.fan = fan.id;
  const record = p.tracks.at(-1) || null;
  const candidates = [];
  const add = (key, kind, extra = {}, priority = 0) => {
    if (!m.seen[key]) candidates.push({
      key,
      kind,
      level: p.level,
      speaker: manager.id,
      ...extra,
      priority
    });
  };
  // Show aftermath is attached to the actual performance, never a fabricated sellout.
  for (const t of s.performances || []) for (const [i, result] of (t.results || []).entries()) if (s.day - result.day <= 7 && result.day <= s.day) {
    const ratio = result.attendance / Math.max(1, result.capacity);
    add(`show:${t.id}:${i}`, 'aftermath', {
      result,
      tourName: t.name,
      merch: t.merch,
      record: s.musicCatalog?.find(x => t.setlist?.includes(x.id)) || null,
      mood: ratio >= .85 ? 'full' : ratio < .35 ? 'quiet' : 'warm'
    }, 100);
  }
  if (s.day >= 3) add(`recognition:${p.level}`, 'recognition', {
    speaker: p.level && fan ? fan.id : manager.id,
    record
  }, 30);
  if (s.day >= 10) add(`access:${p.level >= 2 ? 'in' : 'out'}`, 'access', {}, 25);
  if (fan && record && s.day >= 14) {
    const visit = m.fanVisits || 0;
    if (visit < 3 && s.day - (m.lastFanDay ?? -100) >= 28) add(`fan:${visit}`, 'fan', {
      speaker: fan.id,
      record,
      visit
    }, 20);
  }
  if (record && s.day - record.releasedDay >= 3) {
    const pool = fans.filter(c => c.group === fan?.group);
    const visit = m.worldVisits || 0;
    let listener = pool[visit % pool.length] || fan;
    if (pool.length > 1 && listener.id === m.lastWorldFan) listener = pool[(visit + 1) % pool.length];
    add(`world:${record.id}`, 'world', {
      speaker: listener?.id || manager.id,
      record,
      variant: visit % 6
    }, 15);
  }
  if (p.level >= 1 && s.day >= 21) add(`private:${Math.min(p.level, 3)}`, 'private', {
    speaker: p.level >= 2 && fan ? fan.id : manager.id,
    record
  }, 15);
  if (p.level >= 2) add(`pleasure:${p.level}`, 'pleasure', {
    honor: (s.annualResults || []).filter(x => x.awarded).at(-1)?.title || null
  }, 25);
  // A remembered favor or confrontation must come from a recorded successful action.
  for (const e of [...s.log].reverse()) {
    if (e.type !== 'movement' || !e.success || !e.action || s.day - e.day < 7 || s.day - e.day > 60) continue;
    const positive = ['community', 'charity'].includes(e.action.tactic),
      negative = ['harass', 'boycott', 'noncooperation'].includes(e.action.tactic);
    if (!positive && !negative) continue;
    const target = s.characters.find(c => c.id === e.action.target && present(c)) || s.characters.find(c => c.group === e.action.target && c.id !== 'ivan' && present(c));
    if (target) add(`memory:${target.id}:${positive ? 'favor' : 'snub'}`, 'memory', {
      speaker: target.id,
      positive,
      source: e.id,
      sourceDay: e.day,
      tactic: e.action.tactic
    }, 20);
  }
  // One optional moment per week, or a recent show's aftermath after a two-day gap.
  const candidate = candidates.sort((a, b) => b.priority - a.priority)[0];
  if (!candidate) return;
  if (s.day - m.lastDay < (candidate.kind === 'aftermath' ? 2 : 7)) return;
  // Do not bury a threat or an award under an unrelated lifestyle interruption.
  if (s.log.some(e => e.day === s.day && ['rivalry', 'objective', 'milestone-ready'].includes(e.type))) return;
  const {
    priority,
    ...moment
  } = candidate;
  m.seen[moment.key] = s.day;
  m.lastDay = s.day;
  if (moment.kind === 'world') {
    m.worldVisits = (m.worldVisits || 0) + 1;
    m.lastWorldFan = moment.speaker;
  }
  if (moment.kind === 'fan') {
    m.fanVisits++;
    m.lastFanDay = s.day;
  }
  s.log.push({
    id: s.nextId++,
    day: s.day,
    type: 'atmosphere',
    title: {
      recognition: 'Being recognized',
      access: 'At the door',
      fan: 'A familiar face',
      aftermath: 'After the show',
      world: 'Your song, out in the world',
      private: 'Off the clock',
      pleasure: 'Enjoy this moment',
      memory: 'They remember'
    }[moment.kind],
    detail: moment.record ? `“${moment.record.name}”` : moment.result?.name || '',
    atmosphere: moment
  });
}
},"project-backing.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.backingActive = backingActive;
exports.backingBenefit = backingBenefit;
exports.backingBusy = backingBusy;
exports.backingForecast = backingForecast;
exports.backingOptions = backingOptions;
exports.brandPeople = void 0;
exports.reserveBacking = reserveBacking;
var _audience = require("./audience.js");
var _groupOfferings = require("./group-offerings.js");
const year = day => Math.floor(Math.max(0, day - 1) / 365) + 1;
const brandPeople = s => (s.brands || []).flatMap(b => b.collections || []).filter(c => c.status === 'preparing').reduce((n, c) => n + c.people, 0);
exports.brandPeople = brandPeople;
function backingBusy(s, id) {
  return (s.music?.pending || []).some(a => a.groupId === id) || (s.music?.productions || []).some(a => a.backing?.group === id) || (s.performances || []).some(a => ['scheduled', 'active'].includes(a.status) && a.backing?.group === id) || (s.brands || []).some(b => b.collections.some(a => a.status === 'preparing' && a.backing?.group === id));
}
function backingActive(s, b) {
  return !!b && s.groups.some(g => g.id === b.group && g.side === 'movement' && !g.disruption);
}
function backingOptions(s, kind = 'music', productType) {
  const team = s.characters.find(c => c.id === 'ivan')?.group;
  return s.groups.filter(g => !(0, _audience.isAudience)(g) && g.id !== team).flatMap(g => {
    const same = s.music?.promotionYear === year(s.day),
      remaining = Math.max(0, (same ? s.music?.cooldowns?.[g.id] || 0 : 0) - s.day),
      cooldown = 14 * 2 ** Math.min(20, same ? s.music?.groupUses?.[g.id] || 0 : 0);
    const reason = g.side !== 'movement' ? 'Bring this group into your circle' : g.disruption ? 'Group is disrupted' : backingBusy(s, g.id) ? 'Group is already assigned' : remaining ? `Ready in ${remaining} days` : null;
    return (0, _groupOfferings.groupOffers)(g.id, kind, productType).map(o => ({
      ...o,
      group: g.id,
      groupName: g.name,
      cooldown,
      reason
    }));
  });
}
function backingForecast(s, selection, kind, productType) {
  if (!selection) return {
    cost: 0,
    people: 0,
    backing: null,
    error: null
  };
  const option = backingOptions(s, kind, productType).find(o => o.group === selection.group && o.effect === selection.effect);
  return {
    cost: option?.cost || 0,
    people: option?.people || 0,
    backing: option ? {
      group: option.group,
      groupName: option.groupName,
      name: option.name,
      description: option.description,
      effect: option.effect,
      bonus: option.bonus,
      cost: option.cost,
      people: option.people
    } : null,
    error: option?.reason || (!option ? 'This group does not offer that backing for this project' : null)
  };
}
function backingBenefit(b, kind) {
  if (!b) return '';
  return b.effect === 'reviews' ? `+${b.bonus.toFixed(1)} review score` : `+${Math.round(b.bonus * 100)}% ${kind === 'live' ? 'ticket demand' : kind === 'brand' ? 'product demand' : 'launch streams / sales · 7d'}`;
}
function reserveBacking(s, b, end) {
  if (!b) return;
  s.music ??= {};
  if (s.music.promotionYear !== year(s.day)) {
    s.music.promotionYear = year(s.day);
    s.music.cooldowns = {};
    s.music.groupUses = {};
    s.music.uses = {};
  }
  s.music.cooldowns ??= {};
  s.music.groupUses ??= {};
  const uses = s.music.groupUses[b.group] || 0;
  s.music.cooldowns[b.group] = end + 14 * 2 ** Math.min(20, uses);
  s.music.groupUses[b.group] = uses + 1;
}
},"audience.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.isAudience = exports.audienceSupport = exports.audienceGroups = void 0;
exports.shiftAudience = shiftAudience;
const isAudience = e => !!e && (e.audience === true || e.id === 'public');
exports.isAudience = isAudience;
const audienceGroups = s => s.groups.filter(isAudience);
exports.audienceGroups = audienceGroups;
const audienceSupport = (s, side = 'movement') => {
  const groups = audienceGroups(s);
  return groups.length ? groups.reduce((n, g) => n + g[side].legitimacy, 0) / groups.length : 0;
};
// General publicity reaches all audiences. A targeted action also applies its
// target bonus only to the selected segment, using the existing tactic amounts.
exports.audienceSupport = audienceSupport;
function shiftAudience(s, side, amount) {
  for (const g of audienceGroups(s)) g[side].legitimacy = Math.max(0, Math.min(100, g[side].legitimacy + amount));
}
},"group-offerings.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.GROUP_OFFERINGS = void 0;
exports.groupOffers = groupOffers;
// Authored game benefits for every circle. These are fictional gameplay offers,
// not claims about real members providing endorsements or controlling reviews.
// A group has at most one sales and one reviews offer per project category.
const LEVELS = {
  focused: {
    cost: 10,
    people: 2,
    sales: .2,
    reviews: .4
  },
  standard: {
    cost: 12,
    people: 2,
    sales: .25,
    reviews: .6
  },
  specialist: {
    cost: 16,
    people: 3,
    sales: .3,
    reviews: .8
  }
};
const S = (name, description, level = 'standard', types) => ({
  name,
  description,
  effect: 'sales',
  bonus: LEVELS[level].sales,
  cost: LEVELS[level].cost,
  people: LEVELS[level].people,
  ...(types ? {
    types
  } : {})
});
const R = (name, description, level = 'standard', types) => ({
  name,
  description,
  effect: 'reviews',
  bonus: LEVELS[level].reviews,
  cost: LEVELS[level].cost,
  people: LEVELS[level].people,
  ...(types ? {
    types
  } : {})
});
const F = ['Clothing'],
  B = ['Makeup', 'Skincare', 'Fragrance'];
const GROUP_OFFERINGS = exports.GROUP_OFFERINGS = {
  comedy: {
    audience: 'International Audience',
    music: [S('Comedy clip soundtrack', 'They use your release in a comedy clip and link listeners to it.', 'focused')],
    live: [S('Comic opening spot', 'They warm up your audience and promote the date to their fans.'), R('Work the room', 'They rehearse your crowd banter so the breaks between songs land.', 'focused')]
  },
  factory: {
    audience: 'International Audience',
    music: [R('Vocal workshop', 'The theatre circle works on your diction, phrasing and vocal delivery.', 'specialist')],
    live: [S('Theatre-night invitation', 'They invite theatre audiences to your show.', 'focused'), R('Stagecraft rehearsal', 'They help shape entrances, pacing and live vocals.', 'specialist')]
  },
  alumni: {
    audience: 'Stans',
    music: [S('Alumni listening reunion', 'They share your release during a reunion listening session.'), R('Pop vocal coaching', 'They help tighten your harmonies and pop delivery.')],
    live: [S('Reunion guest night', 'They publicize a shared guest night at your show.'), R('Camera-ready rehearsal', 'They coach your movement and timing for a polished stage performance.')]
  },
  spotify: {
    audience: 'Youth Audience',
    music: [S('Creator sound challenge', 'They build a short-video challenge around your release.', 'specialist')],
    live: [S('Show-day creator diary', 'Their behind-the-scenes videos point viewers toward your tour dates.')],
    brand: [S('Creator unboxing', 'They open your collection on camera and show followers where to buy.', 'specialist')]
  },
  gaming: {
    audience: 'Youth Audience',
    music: [S('Stream listening session', 'They play your release during a stream and direct viewers to it.', 'specialist')],
    live: [S('Stream-to-stage invitation', 'They announce your show to their viewers and share the ticket link.')],
    brand: [S('On-stream product demo', 'They try your collection live and share the shop link.')]
  },
  fashion: {
    audience: 'International Audience',
    music: [S('Runway soundtrack placement', 'They use your release for a runway presentation and credit the music.')],
    live: [R('Stage wardrobe direction', 'They refine the costumes and quick changes for your show.')],
    brand: [S('Fashion-editor preview', 'They present your collection to fashion editors and shoppers.', 'standard', F), R('Collection design review', 'They review silhouettes, materials and styling before production.', 'specialist', F)]
  },
  models: {
    audience: 'International Audience',
    music: [S('Model diary soundtrack', 'They feature your release in their fashion-week diaries.', 'focused')],
    live: [R('Stage presence coaching', 'They rehearse posture, movement and how you hold the stage.', 'focused')],
    brand: [S('Model campaign shoot', 'They wear your collection in a campaign that directs fans to your shop.', 'specialist', F), R('Fit and wear test', 'They test the fit and movement of your pieces before launch.', 'standard', F)]
  },
  socialites: {
    audience: 'International Audience',
    live: [S('Private guest-list push', 'They invite their social circle to buy tickets for your show.')],
    brand: [S('Private collection viewing', 'They host a preview for buyers in their social circle.', 'standard', ['Clothing', 'Fragrance'])]
  },
  rock: {
    audience: 'Alternative Audience',
    music: [S('Band-to-band recommendation', 'They recommend your release to listeners who follow their bands.'), R('Live-room recording advice', 'They help your instruments and vocals sound tighter together.')],
    live: [S('Rock crowd invitation', 'They put your dates in front of their live-music fans.'), R('Band rehearsal check', 'They work on transitions, energy and the balance of your live band.', 'specialist')]
  },
  country: {
    audience: 'International Audience',
    music: [S('Song-circle premiere', 'They introduce your release to their songwriting and country audiences.'), R('Storytelling rewrite', 'They help sharpen the story and phrasing in your lyrics.')],
    live: [S('Country-night invitation', 'They invite their listeners to your show.'), R('Acoustic stage coaching', 'They help your voice and instruments carry the room.')]
  },
  latin: {
    audience: 'International Audience',
    music: [S('Bilingual release introduction', 'They introduce your release to listeners across their Spanish- and English-speaking fan circles.', 'specialist'), R('Rhythm and vocal session', 'They help refine rhythmic phrasing and vocal arrangements.')],
    live: [S('International fan invitation', 'They share your dates with their fans in different markets.', 'specialist'), R('Dance-band rehearsal', 'They tighten the connection between dancers, vocals and live percussion.')]
  },
  afrobeats: {
    audience: 'International Audience',
    music: [S('DJ-to-fan introduction', 'They share your release with the DJs and listeners in their circle.'), R('Groove workshop', 'They help the rhythm, bass and vocal phrasing sit together.')],
    live: [S('Dance-night ticket push', 'They introduce your dates to their dance and live-music audiences.'), R('Live groove rehearsal', 'They rehearse the band and dancers together for a stronger groove.')]
  },
  kpop: {
    audience: 'Stans',
    music: [S('Fan-channel listening event', 'They host a listening event and point their fans to your release.', 'specialist'), R('Vocal arrangement check', 'They help layer harmonies and refine the recording.')],
    live: [S('Fanclub tour announcement', 'They share your tour dates through their fan communities.', 'specialist'), R('Precision dance rehearsal', 'They work on synchronized movement and clean transitions.', 'specialist')]
  },
  edm: {
    audience: 'Youth Audience',
    music: [S('DJ set debut', 'They play your release in their sets and identify it for listeners.'), R('Club mix check', 'They test your mix on a club system and help fix weak spots.')],
    live: [S('Dance-floor invitation', 'They promote your date to their club audiences.'), R('Set flow workshop', 'They help sequence the show so the energy builds.')]
  },
  apple: {
    audience: 'Alternative Audience',
    music: [S('Songwriters’ listening pick', 'They recommend your release during their listening sessions.', 'focused'), R('Lyric and melody session', 'They help strengthen the melody and make the lyrics more precise.', 'specialist')],
    live: [R('Stripped-back rehearsal', 'They work on delivery and arrangements that hold up without spectacle.')]
  },
  producers: {
    audience: 'Stans',
    music: [S('Studio preview premiere', 'They share a preview from your recording session and link the finished release.'), R('Production polish', 'They review the arrangement, mix and vocal takes before you finish.')],
    live: [R('Live sound preparation', 'They help adapt the backing tracks and sound balance for the stage.')]
  },
  council: {
    audience: 'International Audience',
    music: [S('Release campaign coordination', 'They coordinate a focused campaign that directs listeners to your release.', 'specialist')],
    live: [S('Industry ticket campaign', 'They help organize advertising around your announced show dates.')],
    brand: [S('Retail launch introductions', 'They connect your collection campaign with retailers who can reach buyers.')]
  },
  nightlife: {
    audience: 'Youth Audience',
    music: [S('Club listening night', 'They build a night around your release and tell guests where to find it.')],
    live: [S('After-party ticket bundle', 'They advertise an after-party alongside your show to attract ticket buyers.')],
    brand: [S('Night-out collection preview', 'They showcase your collection at a launch party.', 'focused', ['Clothing', 'Makeup', 'Fragrance'])]
  },
  artWorld: {
    audience: 'Alternative Audience',
    live: [R('Stage art direction', 'They develop the stage visuals so they support the performance.', 'specialist')],
    brand: [S('Gallery collection preview', 'They introduce your collection at a gallery event.', 'focused', ['Clothing', 'Other']), R('Visual design critique', 'They refine the visual concept and finish of your collection.', 'standard', ['Clothing', 'Other'])]
  },
  beauty: {
    audience: 'Youth Audience',
    music: [S('Get-ready soundtrack', 'They use your release in a makeup tutorial and credit the song.', 'focused')],
    live: [R('Performance makeup test', 'They test stage looks under lights so the presentation holds up.', 'focused')],
    brand: [S('Beauty tutorial launch', 'They demonstrate your products and link viewers to the collection.', 'specialist', B), R('Beauty product feedback', 'They test application, texture and presentation before the collection launches.', 'standard', B)]
  },
  wellness: {
    audience: 'International Audience',
    music: [S('Workout playlist feature', 'They put your release in a featured workout session.', 'focused')],
    brand: [S('Routine product feature', 'They demonstrate how your collection fits into a daily routine.', 'standard', ['Skincare', 'Fragrance', 'Clothing', 'Other']), R('Everyday-use testing', 'They test comfort and ease of use before the collection launches.', 'focused', ['Skincare', 'Clothing'])]
  },
  athletes: {
    audience: 'International Audience',
    music: [S('Training-day soundtrack', 'They share training clips set to your release.')],
    live: [S('Athlete fan invitation', 'They share your show dates with their supporters.')],
    brand: [S('Off-court collection shoot', 'They wear or use your products in a campaign.', 'standard', ['Clothing', 'Skincare', 'Fragrance']), R('Movement and comfort test', 'They test how your clothing moves and feels during activity.', 'focused', ['Clothing'])]
  },
  drag: {
    audience: 'Alternative Audience',
    music: [S('Lip-sync night feature', 'They perform to your release and tell the room where to find it.')],
    live: [S('Ballroom guest invitation', 'They invite their performance communities to your show.'), R('Performance character workshop', 'They help develop your stage character, movement and crowd interaction.', 'specialist')],
    brand: [S('Drag-room product demo', 'They show how your collection works in their looks.', 'standard', ['Makeup', 'Clothing']), R('Stage-wear stress test', 'They test your products through a full performance.', 'standard', ['Makeup', 'Clothing'])]
  },
  internetComedy: {
    audience: 'Youth Audience',
    music: [S('Sketch sound feature', 'They build a sketch around your release and credit it.')],
    live: [S('Tour-date comedy clip', 'They make a short sketch that ends with your show dates.', 'focused')],
    brand: [S('Product reveal sketch', 'They introduce your collection through a comedy video.')]
  },
  radio: {
    audience: 'International Audience',
    music: [S('Podcast listening spotlight', 'They discuss your release on their show and direct listeners to it.')],
    live: [S('Tour interview plug', 'They interview you about the tour and share the ticket details.')],
    brand: [S('Founder interview', 'They interview you about the collection and tell listeners where it is sold.', 'focused')]
  },
  politics: {
    audience: 'International Audience',
    music: [S('Campaign-event soundtrack', 'They credit your release when it plays at a public event.', 'focused')],
    live: [S('Civic guest invitation', 'They invite their public-event network to your announced show.', 'focused')]
  },
  philanthropy: {
    audience: 'International Audience',
    music: [S('Cause-event listening feature', 'They introduce your release to the audience at a cause-focused event.', 'focused')],
    live: [S('Benefit audience invitation', 'They invite their event supporters to your performance.')],
    brand: [S('Supporters’ collection preview', 'They share your collection with supporters in their network.', 'focused')]
  },
  spiritual: {
    audience: 'Alternative Audience',
    music: [S('Listening-circle selection', 'They feature your release in a hosted listening circle.', 'focused')],
    live: [S('Retreat audience invitation', 'They share your performance date with their retreat community.', 'focused')],
    brand: [S('Ritual shelf feature', 'They feature your collection in their daily-routine content.', 'focused', ['Fragrance', 'Skincare', 'Other'])]
  },
  agency: {
    audience: 'International Audience',
    music: [S('Press booking round', 'They arrange interviews where you can introduce the release.')],
    live: [S('Tour publicity bookings', 'They arrange appearances that direct audiences to your tour.')],
    brand: [S('Launch publicity round', 'They organize appearances focused on your collection.')]
  },
  reality: {
    audience: 'Youth Audience',
    music: [S('Family-feed song feature', 'They share your release across their family’s social feeds.')],
    brand: [S('Beauty launch takeover', 'They feature your collection in a coordinated social launch.', 'specialist', B), R('Packaging and shade review', 'They offer feedback on shade selection, packaging and how the line is presented.', 'standard', ['Makeup'])]
  },
  royalty: {
    audience: 'International Audience',
    music: [S('Guest-list listening brunch', 'They introduce your release to guests at a hosted brunch.', 'focused')],
    live: [S('Talk-of-the-table invitation', 'They make your show the next outing for their social circle.')],
    brand: [S('Host’s collection pick', 'They recommend your collection to their guests and followers.')]
  },
  modelsBirthday: {
    audience: 'Youth Audience',
    music: [S('Fashion-party song debut', 'They make your release the soundtrack to a fashion-party recap.')],
    brand: [S('Runway friends campaign', 'Their fashion circle models your collection for a coordinated launch.', 'specialist', F), R('Camera and fit test', 'They check how the pieces fit and photograph.', 'focused', F)]
  },
  tabloid: {
    audience: 'International Audience',
    music: [S('Conversation-starting preview', 'They share a preview together, drawing attention to your release.')],
    live: [S('Front-row appearance', 'They publicize plans to attend your show, drawing their followers to the date.')],
    brand: [S('Street-style sighting', 'They wear your collection in a public outing.', 'standard', F)]
  },
  prestigeActors: {
    audience: 'International Audience',
    music: [S('Book-club listening pick', 'They recommend your release alongside their culture picks.', 'focused')],
    live: [R('Character and delivery session', 'They help you make the emotion in your stage delivery clearer.')],
    brand: [S('Premiere-night wardrobe', 'They wear your pieces for a premiere and credit the collection.', 'standard', F)]
  },
  aeg: {
    audience: 'Stans',
    music: [S('After-hours listening party', 'They host a late-night first listen and point fans to your release.'), R('Pop experiment session', 'They help test unusual vocal and production choices.')],
    live: [S('Late-night fan invitation', 'They invite their party and pop audiences to your show.'), R('Club-stage rehearsal', 'They help translate a club-heavy sound into a live performance.')]
  },
  retail: {
    audience: 'International Audience',
    music: [S('Party-host playlist pick', 'They share your release as a pick for their next gathering.', 'focused')],
    brand: [S('Launch-party shopping edit', 'They showcase a selection from your collection at their launch gathering.')],
    live: [S('Celebrity host invitation', 'They host a ticket announcement for your show.')]
  },
  mainstream: {
    audience: 'International Audience',
    music: [S('Late-night couch introduction', 'They introduce your release during their entertainment appearances.')],
    live: [S('Talk-show tour plug', 'They help put your tour dates into a light entertainment segment.'), R('Between-song banter session', 'They help your introductions sound relaxed and keep the room engaged.', 'focused')]
  },
  police: {
    audience: 'International Audience',
    music: [S('Dinner-party soundtrack', 'They credit your release in a recap of their gathering.', 'focused')],
    brand: [S('Designer friends preview', 'They introduce your pieces to their fashion and celebrity circle.', 'standard', F), R('Wardrobe edit', 'They help make the collection’s styling and outfits feel consistent.', 'focused', F)]
  },
  wellnessFriends: {
    audience: 'International Audience',
    music: [S('Friends’ listening recommendation', 'They recommend your release in their interviews and personal posts.', 'focused')],
    brand: [S('Lifestyle edit feature', 'They include your collection in a lifestyle product edit.', 'standard', ['Skincare', 'Fragrance', 'Clothing', 'Other'])]
  },
  legacy: {
    audience: 'Stans',
    music: [S('Vocal trio listening pick', 'They present your release to their longstanding fan communities.'), R('Harmony and vocal direction', 'They work on layered harmonies and expressive lead vocals.', 'specialist')],
    live: [S('Fan-family show invitation', 'They introduce your show to their established audiences.'), R('Full-show rehearsal notes', 'They refine vocal stamina, choreography and pacing across the whole set.', 'specialist')]
  },
  hollywood: {
    audience: 'International Audience',
    music: [S('Summer gathering soundtrack', 'They feature your release in a recap of their summer gathering.', 'focused')],
    live: [S('Premiere-week show invitation', 'They invite their film and fashion friends to your show.')],
    brand: [S('Holiday wardrobe feature', 'They wear your collection in vacation photos.', 'standard', F)]
  },
  encoreGuests: {
    audience: 'Youth Audience',
    music: [S('Encore-party song feature', 'They highlight your release in their party recap.')],
    live: [S('Encore guest announcement', 'They promote a guest appearance at your show.')],
    brand: [S('After-show outfit credit', 'They wear your pieces after a performance and credit your collection.', 'focused', F)]
  },
  families: {
    audience: 'International Audience',
    music: [S('Holiday playlist pick', 'They share your release on their holiday playlists.', 'focused')],
    live: [S('Holiday outing invitation', 'They make your show a group outing and publicize the date.', 'focused')],
    brand: [S('Holiday gift selection', 'They feature your collection in a gift-shopping edit.')]
  },
  students: {
    audience: 'Stans',
    music: [S('Friendship listening circle', 'They each share a favorite moment from your release with their fans.', 'specialist'), R('Pop song feedback circle', 'Their songwriters give notes on your hooks and storytelling.')],
    live: [S('Fan friendship night', 'They invite their overlapping fan communities to your show.', 'specialist')],
    brand: [S('Friends wearing your line', 'They wear matching pieces from your collection and share the shop link.', 'standard', F)]
  },
  taste: {
    audience: 'International Audience',
    music: [S('Favourite-record recommendation', 'They name your release as their current listening pick.', 'focused')],
    live: [S('Weekend show recommendation', 'They recommend your show as a weekend outing.')],
    brand: [S('Favourite things selection', 'They feature your collection among their personal picks.')]
  },
  genZ: {
    audience: 'Youth Audience',
    music: [S('New-release reaction circle', 'They share first reactions to your release with their younger fans.'), R('Confessional pop workshop', 'They help make your vocal delivery and lyrics feel direct.')],
    live: [S('Young fan tour invitation', 'They introduce your dates to their online fan communities.'), R('High-energy stage session', 'They work with you on movement, stamina and stage confidence.')]
  },
  masquerade: {
    audience: 'Youth Audience',
    music: [S('Get-the-look song feature', 'They use your release in a look-reveal video.')],
    live: [R('Visual performance rehearsal', 'They refine the connection between movement, makeup and costume.')],
    brand: [S('Face-card launch shoot', 'They showcase your products in a beauty and styling shoot.', 'standard', ['Makeup', 'Clothing']), R('Look test session', 'They test how the products work together in a finished look.', 'focused', ['Makeup', 'Clothing'])]
  },
  couples: {
    audience: 'International Audience',
    music: [S('Cross-promotion release clip', 'They include your release in a coordinated entertainment clip.')],
    live: [S('Joint tour announcement', 'They record a shared invitation to your show.')],
    brand: [S('Couple’s collection campaign', 'They front a paired product campaign for your collection.')]
  },
  birthdayBardi: {
    audience: 'Stans',
    music: [S('Birthday-party premiere', 'They premiere your release at a party and share the listening link.')],
    live: [S('Party crew ticket push', 'They get their party circle talking about your show.')],
    brand: [S('Party outfit reveal', 'They feature your collection in their party looks.', 'standard', ['Clothing', 'Makeup'])]
  },
  popBoys: {
    audience: 'Stans',
    music: [S('Pop-circle release shout-out', 'They share your release with their pop and R&B fans.'), R('Pop and R&B vocal notes', 'Their singers help refine your phrasing and harmonies.', 'focused')],
    brand: [S('Off-duty outfit campaign', 'They wear your collection in casual daily-life posts.', 'standard', F)],
    live: [S('Pop guest-night invitation', 'They publicize a guest night at your performance.')]
  },
  youngHollywood: {
    audience: 'International Audience',
    music: [S('Actors’ listening recommendation', 'They name your release in a culture interview.', 'focused')],
    live: [R('Stage storytelling coaching', 'They help you carry emotion through the performance.', 'focused')],
    brand: [S('Premiere wardrobe credit', 'They wear and credit your pieces at a premiere.', 'standard', F)]
  },
  parents: {
    audience: 'International Audience',
    music: [S('Weekend listening mention', 'They share your release in their weekend recommendations.', 'focused')],
    live: [S('Date-night show pick', 'They recommend your show as a night out.')],
    brand: [S('Everyday favorites feature', 'They show how they use your collection in everyday life.', 'focused')]
  },
  rosaliaGuests: {
    audience: 'International Audience',
    music: [S('Motomami listening night', 'They host a listening night for your release.'), R('Experimental vocal exchange', 'Their musicians help you explore vocal texture and phrasing.')],
    live: [R('Movement and rhythm workshop', 'They help build expressive movement around your songs.')],
    brand: [S('Statement-look shoot', 'They showcase the boldest looks from your collection.', 'standard', ['Clothing', 'Makeup'])]
  },
  hotGirlGuests: {
    audience: 'Stans',
    music: [S('Plus-one listening event', 'They bring their fan circles together to hear your release.')],
    live: [S('Girls’ night ticket push', 'They promote your show as their next group night out.')],
    brand: [S('Night-out product edit', 'They feature your pieces in a coordinated night-out look.', 'standard', ['Clothing', 'Makeup', 'Fragrance'])]
  },
  royalGuests: {
    audience: 'International Audience',
    music: [S('Host’s listening recommendation', 'They recommend your release during a hosted conversation.', 'focused')],
    brand: [S('Guest-list product introduction', 'They present your collection to their lifestyle and event audiences.')],
    live: [S('Special-evening invitation', 'They invite their event circle to your show.', 'focused')]
  },
  vacationFriends: {
    audience: 'Youth Audience',
    music: [S('Vacation recap soundtrack', 'They set their trip recaps to your release.')],
    brand: [S('Pack-with-me feature', 'They pack and credit your collection in travel content.', 'standard', ['Clothing', 'Skincare', 'Fragrance'])],
    live: [S('Summer outing ticket push', 'They promote your show as part of their summer plans.', 'focused')]
  },
  lgbtq: {
    audience: 'Youth Audience',
    music: [S('Committee listening takeover', 'They take turns sharing your release with their followers.'), R('Voice and attitude session', 'Their performers help bring more character to your vocal delivery.')],
    live: [S('Hot-girl show invitation', 'They invite their fans to a shared night at your show.'), R('Confidence and crowd rehearsal', 'They work on stage confidence and how you address the crowd.')]
  },
  court: {
    audience: 'International Audience',
    music: [S('Screen-scene soundtrack feature', 'They feature and credit your release in a promotional screen clip.')],
    live: [R('Dramatic stage direction', 'They help you connect the songs through clear stage storytelling.')],
    brand: [S('Cast wardrobe spotlight', 'Their screen circle wears your collection in a publicity shoot.', 'focused', F)]
  },
  underground: {
    audience: 'Alternative Audience',
    music: [S('Club friends release debut', 'They debut your release for their club and pop followers.'), R('Electronic pop lab', 'They help refine unusual sounds and vocal treatments.')],
    live: [S('Club-to-tour invitation', 'They bring attention to your dates through their club circle.'), R('Dance-floor stage pacing', 'They shape transitions so the set keeps its momentum.')],
    brand: [S('Clubwear look reveal', 'They show your collection in a club-night styling shoot.', 'focused', F)]
  },
  badCompany: {
    audience: 'Youth Audience',
    music: [S('Offbeat release reaction', 'They share playful reactions that direct fans to your release.'), R('Vocal character session', 'Their musicians help make your delivery sound more distinctive.')],
    live: [S('Friends-at-the-show clip', 'They film an invitation to come see you perform.')],
    brand: [S('Unexpected outfit feature', 'They build unusual outfits around your collection.', 'focused', F)]
  },
  rnb: {
    audience: 'Stans',
    music: [S('After-dark listening pick', 'They recommend your release to their R&B and dance audiences.'), R('Soul and groove session', 'They refine the vocal runs, phrasing and groove of your recording.', 'specialist')],
    live: [R('Live vocal arrangement', 'They help build live harmonies and arrangements around your voice.', 'specialist'), S('R&B night invitation', 'They invite their fans to a night at your show.')]
  },
  sadBoys: {
    audience: 'Alternative Audience',
    music: [S('Indie film-circle listening pick', 'They introduce your release to their film and culture followers.', 'focused')],
    live: [R('Intimate delivery rehearsal', 'They help you make quieter stage moments feel intentional.', 'focused')],
    brand: [S('Festival wardrobe diary', 'They wear your pieces in their film-festival diaries.', 'focused', F)]
  },
  indie: {
    audience: 'Alternative Audience',
    music: [S('Songwriters’ fan recommendation', 'They share your release with their devoted songwriting audiences.'), R('Honest lyric workshop', 'They work with you on lyrics, restraint and emotional delivery.', 'specialist')],
    live: [S('Listening-room invitation', 'They invite attentive live-music fans to your show.'), R('Emotional set rehearsal', 'They help the performance’s quiet and intense moments connect.')]
  },
  comedyFriends: {
    audience: 'International Audience',
    music: [S('Friends’ sketch soundtrack', 'They use your release in a short comedy sketch.', 'focused')],
    live: [S('Comedy-circle show invitation', 'They share a group invitation to your performance.'), R('Stage banter run-through', 'They help trim awkward introductions and improve your timing.', 'focused')]
  },
  luxury: {
    audience: 'Youth Audience',
    music: [S('Front-row soundtrack credit', 'They feature your release in their fashion-show recap.')],
    brand: [S('Front-row collection debut', 'They wear your collection during fashion-week appearances.', 'specialist', F), R('Statement styling review', 'They help the collection’s styling read clearly as a whole.', 'focused', F)]
  },
  closeFriends: {
    audience: 'Youth Audience',
    music: [S('Close-friends listening reveal', 'They bring a private listening reaction onto their public feeds.', 'focused')],
    brand: [S('Coordinated style drop', 'They each style pieces from your collection on launch day.', 'standard', ['Clothing', 'Makeup', 'Skincare'])]
  },
  bardiFriends: {
    audience: 'Stans',
    music: [S('Rap and R&B listening circle', 'They share your release with their rap and R&B followers.'), R('Delivery and hook session', 'Their vocalists help sharpen the hook and your delivery.')],
    live: [R('Choreography and attitude rehearsal', 'They work on dance, vocal delivery and stage attitude.')],
    brand: [S('Statement beauty campaign', 'They showcase your collection in bold coordinated looks.', 'standard', ['Makeup', 'Clothing'])]
  },
  duaFriends: {
    audience: 'International Audience',
    music: [S('Holiday release diary', 'They use your release in a travel and studio diary.')],
    live: [R('Dance-pop stage coaching', 'Their performers help tighten movement and transitions.')],
    brand: [S('Designer holiday campaign', 'They showcase your collection through fashion and travel content.', 'standard', F), R('Designer capsule review', 'They help refine the collection’s cuts, colors and styling.', 'standard', F)]
  },
  screenFriends: {
    audience: 'Youth Audience',
    music: [S('Cast-circle listening pick', 'They recommend your release to their screen and social audiences.', 'focused')],
    live: [S('Cast reunion show night', 'They promote a night out together at your show.')],
    brand: [S('Cast beauty and style edit', 'They feature your collection in a shared beauty and wardrobe edit.', 'standard', ['Clothing', 'Makeup', 'Skincare'])]
  },
  girlsNight: {
    audience: 'Stans',
    music: [S('Getting-ready listening party', 'They play your release while getting ready and share the link.'), R('Harmony and hook check', 'Their singers help polish the hook and backing vocals.', 'focused')],
    live: [S('Girls’ night show plan', 'They invite followers to make your performance their next night out.')],
    brand: [S('Get-ready collection demo', 'They use your collection in getting-ready videos.', 'standard', ['Makeup', 'Clothing', 'Fragrance'])]
  },
  rapCollaborators: {
    audience: 'Stans',
    music: [S('Rap-circle release relay', 'They each share your release across their overlapping fan circles.', 'specialist'), R('Hook and verse workshop', 'They help tighten the structure and delivery of your track.')],
    live: [S('Guest-set ticket announcement', 'They advertise a guest appearance at your show.', 'specialist')],
    brand: [S('Backstage streetwear credit', 'They wear your pieces in backstage photos.', 'standard', F)]
  },
  web: {
    audience: 'Alternative Audience',
    music: [S('Crew listening recommendation', 'They introduce your release to their crew’s listeners.'), R('Verse and concept workshop', 'They work on lyrical clarity, structure and the record’s central idea.', 'specialist')],
    live: [R('Live narrative direction', 'They help make the set’s themes and transitions clearer.')],
    brand: [S('Crew wardrobe feature', 'They wear your collection in a group publicity shoot.', 'focused', F)]
  },
  otf: {
    audience: 'Stans',
    music: [S('Crew release-day push', 'They share your release together on launch day.'), R('Rap delivery run-through', 'They help sharpen your phrasing and delivery.', 'focused')],
    live: [S('Crew fan ticket invitation', 'They invite their shared fan community to your performance.')],
    brand: [S('Crew collection shoot', 'They model your collection together.', 'focused', F)]
  },
  regionalRap: {
    audience: 'Alternative Audience',
    music: [S('Collective listening session', 'They introduce your release at a shared listening session.'), R('Writing-camp feedback', 'They workshop verses, hooks and the flow between songs.', 'specialist')],
    live: [S('Collective fan invitation', 'They bring your dates to the attention of their collective’s fans.'), R('Live verse rehearsal', 'They help you deliver verses clearly over a live arrangement.')]
  },
  opium: {
    audience: 'Youth Audience',
    music: [S('Midnight release signal', 'They share your release in a coordinated late-night post.'), R('Distorted sound lab', 'They help balance abrasive textures with a clear vocal and beat.')],
    live: [S('Rage-show ticket push', 'They promote your dates to their high-energy live audiences.'), R('High-impact stage design', 'They help sequence lighting and movement around the set’s peaks.')],
    brand: [S('After-dark wardrobe reveal', 'They wear your collection in a dark concert styling shoot.', 'standard', F)]
  }
};
function groupOffers(id, kind, productType) {
  return (GROUP_OFFERINGS[id]?.[kind] || []).filter(o => !productType || !o.types || o.types.includes(productType));
}
},"brands.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.activeCollectionTotal = exports.activeCollectionCount = exports.MAX_ACTIVE_COLLECTIONS = exports.BRAND_TYPES = exports.BRAND_BATCHES = void 0;
exports.brandDesignPricing = brandDesignPricing;
exports.cancelCollection = cancelCollection;
exports.collectionForecast = collectionForecast;
exports.createBrand = createBrand;
exports.launchCollection = launchCollection;
exports.tickBrands = tickBrands;
var _premium = require("./premium.js");
var _audience = require("./audience.js");
var _projectBacking = require("./project-backing.js");
const BRAND_TYPES = exports.BRAND_TYPES = ['Clothing', 'Makeup', 'Skincare', 'Fragrance', 'Other'];
const MAX_ACTIVE_COLLECTIONS = exports.MAX_ACTIVE_COLLECTIONS = 3;
const activeCollectionCount = brand => (brand?.collections || []).filter(c => ['preparing', 'selling'].includes(c.status)).length;
// The limit is shared by all brands, so opening more brands never adds sales capacity.
exports.activeCollectionCount = activeCollectionCount;
const activeCollectionTotal = brands => (brands || []).reduce((n, b) => n + activeCollectionCount(b), 0);
exports.activeCollectionTotal = activeCollectionTotal;
const BRAND_BATCHES = exports.BRAND_BATCHES = {
  small: {
    name: 'Small',
    units: 500,
    cost: 20,
    days: 7,
    people: 3
  },
  medium: {
    name: 'Medium',
    units: 1500,
    cost: 50,
    days: 10,
    people: 5
  },
  large: {
    name: 'Large',
    units: 4000,
    cost: 120,
    days: 14,
    people: 8
  }
};
const LEGACY_PRICES = {
  accessible: {
    name: 'Accessible',
    revenue: .07,
    demand: 1.25
  },
  standard: {
    name: 'Standard',
    revenue: .1,
    demand: 1
  },
  premium: {
    name: 'Premium',
    revenue: .15,
    demand: .6
  }
};
// Design choices determine production expense and the resulting shelf price.
const SHAPE_COSTS = {
  Clothing: [1, 1.4, .95, 1.8, .8, 1.2],
  Makeup: [1.5, 1.05, .85, .8, 1.3, .9],
  Skincare: [1, 1.2, 1.1, 1.05, .75, 1.65],
  Fragrance: [1, 1.1, 1.3, 1.35, 1.05, 1.5],
  Other: [1, 1.1, 1.3, 1.35, 1.05, 1.5]
};
const index = value => Number.isInteger(value) && value >= 0 && value < 6 ? value : 0;
const money = value => Math.round(value * 100) / 100;
function brandDesignPricing(type, design = {}) {
  const d = design || {},
    bottle = type === 'Fragrance' || type === 'Other',
    shape = index(bottle ? d.bottleShape : d.productShape);
  const parts = [{
    name: bottle ? 'Bottle' : 'Product',
    multiplier: (SHAPE_COSTS[type] || SHAPE_COSTS.Other)[shape]
  }];
  if (bottle) {
    parts.push({
      name: 'Cap',
      multiplier: [.1, .3, .2, .25, .08, .35][index(d.capShape)]
    });
    if ((d.capColor || '#d4ae65') !== '#18141b') parts.push({
      name: 'Cap finish',
      multiplier: .05
    });
  }
  const compact = type === 'Makeup' && shape === 1;
  const label = compact ? 1 : d.labelStyle ?? (type === 'Clothing' || type === 'Makeup' ? 1 : 0);
  if (label === 0) parts.push({
    name: type === 'Clothing' ? 'Patch' : 'Label plate',
    multiplier: .05
  });
  if (label === 2) parts.push({
    name: type === 'Clothing' ? 'Badge' : 'Label seal',
    multiplier: .1
  });
  if (d.monogram && !compact) parts.push({
    name: 'Monogram',
    multiplier: .04
  });
  if (['#d4ae65', '#d58e94'].includes(d.inkColor)) parts.push({
    name: 'Metallic print',
    multiplier: .06
  });
  const costMultiplier = money(parts.reduce((sum, p) => sum + p.multiplier, 0));
  // Higher-priced designs cost more to make and attract fewer buyers at that price.
  const unitPrice = Math.round((.05 + .045 * costMultiplier) * 1000) / 1000;
  const demand = Math.max(.65, Math.min(1.25, 1.05 / Math.sqrt(costMultiplier)));
  return {
    costMultiplier,
    unitPrice,
    demand,
    parts
  };
}
function createBrand(s, name, type) {
  if (!s.annual || s.status !== 'active') throw Error('Start an active industry campaign');
  if (typeof name !== 'string' || !name.trim()) throw Error('Name your brand');
  if (!BRAND_TYPES.includes(type)) throw Error('Choose a product line');
  s.brands ??= [];
  const brand = {
    id: s.nextId++,
    name: name.trim().slice(0, 60),
    type,
    collections: []
  };
  s.brands.push(brand);
  return brand;
}
function collectionForecast(s, brandId, r) {
  const brand = (s.brands || []).find(b => b.id === brandId),
    tier = BRAND_BATCHES[r.batch],
    designPricing = brandDesignPricing(brand?.type, r.design),
    price = {
      revenue: designPricing.unitPrice,
      demand: designPricing.demand
    },
    c = s.characters.find(c => c.id === r.coordinator),
    support = (0, _projectBacking.backingForecast)(s, r.backing, 'brand', brand?.type);
  const productionCost = money((tier?.cost || 0) * designPricing.costMultiplier),
    cost = money(productionCost + support.cost),
    people = (tier?.people || 0) + support.people,
    days = Math.max(3, (tier?.days || 7) - Math.min(2, (c?.skills || []).filter(x => ['Organization', 'Technology'].includes(x)).length));
  const committed = (s.actions || []).reduce((n, a) => n + a.people, 0) + (s.music?.pending || []).reduce((n, a) => n + a.people, 0) + (s.music?.productions || []).reduce((n, a) => n + a.people, 0) + (s.performances || []).filter(t => ['scheduled', 'active'].includes(t.status)).reduce((n, t) => n + t.people, 0) + (0, _projectBacking.brandPeople)(s);
  const available = (0, _premium.crewPeople)(s) - committed;
  const rating = 7 + ((c?.skills || []).includes('Organization') ? .2 : 0) + (support.backing?.effect === 'reviews' ? support.backing.bonus : 0);
  const dailyDemand = Math.max(1, Math.round((4 + (0, _audience.audienceSupport)(s) * 1.8 + (s.characters.find(c => c.id === 'ivan')?.profile || 0)) * (price?.demand || 1) * (rating / 7) * (support.backing?.effect === 'sales' ? 1 + support.backing.bonus : 1)));
  const competition = 1 + (s.brands || []).flatMap(b => b.collections).filter(c => c.status === 'selling' || c.status === 'preparing').length;
  const units = Math.min(tier?.units || 0, Math.max(1, Math.round(dailyDemand / Math.sqrt(competition))) * 28),
    revenue = Math.round(units * (price?.revenue || 0) * 100) / 100;
  const error = !s.annual || s.status !== 'active' ? 'Campaign is not active' : !brand ? 'Choose a brand' : activeCollectionTotal(s.brands) >= MAX_ACTIVE_COLLECTIONS ? 'You already have 3 active collections across your brands. Wait for one to finish selling.' : !r.name?.trim() ? 'Name your collection' : !tier ? 'Choose batch size' : !c || c.side !== 'movement' || c.status !== 'available' ? 'Choose an available coordinator' : support.error || (s.funds < cost ? 'Not enough funds' : available < people ? 'Not enough available crew' : null);
  return {
    error,
    cost,
    productionCost,
    unitPrice: price.revenue,
    designPricing,
    people,
    days,
    rating,
    units,
    revenue,
    profit: Math.round((revenue - cost) * 100) / 100,
    backing: support.backing
  };
}
function launchCollection(s, brandId, r) {
  const f = collectionForecast(s, brandId, r);
  if (f.error) throw Error(f.error);
  const c = s.characters.find(c => c.id === r.coordinator),
    tier = BRAND_BATCHES[r.batch],
    collection = {
      id: s.nextId++,
      name: r.name.trim().slice(0, 60),
      batch: r.batch,
      unitPrice: f.unitPrice,
      priceDemand: f.designPricing.demand,
      design: r.design ? structuredClone(r.design) : null,
      coordinator: r.coordinator,
      backing: f.backing,
      status: 'preparing',
      end: s.day + f.days,
      people: f.people,
      cost: f.cost,
      stock: tier.units,
      sold: 0,
      revenue: 0,
      rating: 0,
      lastDay: s.day
    };
  (0, _projectBacking.reserveBacking)(s, collection.backing, collection.end);
  s.brands.find(b => b.id === brandId).collections.push(collection);
  s.funds -= f.cost;
  c.status = 'busy';
  c.until = collection.end;
  return collection;
}
function note(s, title, detail) {
  s.log.push({
    id: s.nextId++,
    day: s.day,
    type: 'brand',
    title,
    detail
  });
}
function tickBrands(s) {
  for (const b of s.brands || []) for (const r of b.collections) {
    if (r.status === 'preparing' && s.day >= r.end) {
      const c = s.characters.find(c => c.id === r.coordinator),
        ok = c?.side === 'movement' && c.status === 'busy' && c.until === r.end;
      if (c?.status === 'busy' && c.until === r.end) {
        c.status = 'available';
        c.until = 0;
      }
      if (!ok) {
        r.status = 'cancelled';
        note(s, 'Collection cancelled', `“${r.name}” could not launch. Production costs were spent.`);
        continue;
      }
      r.rating = Math.round((7 + (c.skills.includes('Organization') ? .2 : 0) + ((0, _projectBacking.backingActive)(s, r.backing) && r.backing.effect === 'reviews' ? r.backing.bonus : 0)) * 10) / 10;
      r.status = 'selling';
      r.launchedDay = s.day;
      r.lastDay = s.day - 1;
      note(s, 'Collection launched', `${b.name}: “${r.name}” is on sale. Reviews: ${r.rating}/10.`);
    }
    if (r.status !== 'selling' || r.lastDay >= s.day) continue;
    const derived = brandDesignPricing(b.type, r.design),
      price = Number.isFinite(r.unitPrice) ? {
        revenue: r.unitPrice,
        demand: r.priceDemand ?? derived.demand
      } : LEGACY_PRICES[r.pricing] || {
        revenue: derived.unitPrice,
        demand: derived.demand
      },
      boost = (0, _projectBacking.backingActive)(s, r.backing) && r.backing.effect === 'sales' ? 1 + r.backing.bonus : 1;
    const competition = (s.brands || []).flatMap(x => x.collections).filter(x => x.status === 'selling').length;
    const daily = Math.max(1, Math.round((4 + (0, _audience.audienceSupport)(s) * 1.8 + (s.characters.find(c => c.id === 'ivan')?.profile || 0)) * price.demand * (r.rating / 7) * boost / Math.sqrt(competition)));
    const units = Math.min(r.stock - r.sold, daily),
      revenue = Math.round(units * price.revenue * 100) / 100;
    r.sold += units;
    r.revenue = Math.round((r.revenue + revenue) * 100) / 100;
    s.funds += revenue;
    r.sales ??= [];
    r.sales.push({
      day: s.day,
      units,
      revenue
    });
    r.lastDay = s.day;
    if (r.sold === r.stock || s.day >= r.launchedDay + 27) {
      r.status = r.sold === r.stock ? 'sold out' : 'closed';
      note(s, r.status === 'sold out' ? 'Collection sold out' : 'Collection finished', `${b.name}: “${r.name}” sold ${r.sold}/${r.stock}. Profit: ${Math.round((r.revenue - r.cost) * 100) / 100} funds.`);
    }
  }
}
function cancelCollection(s, id) {
  const r = (s.brands || []).flatMap(b => b.collections).find(c => c.id === id && c.status === 'preparing');
  if (!r) return;
  const c = s.characters.find(c => c.id === r.coordinator);
  if (c?.status === 'busy' && c.until === r.end) {
    c.status = 'available';
    c.until = 0;
  }
  r.status = 'cancelled';
  note(s, 'Collection cancelled', `“${r.name}” was cancelled. Production costs were spent.`);
}
},"preparation.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.preparationRules = preparationRules;
exports.recruitmentRepeatPenalty = recruitmentRepeatPenalty;
// Verified AFMP v1.0.0.5 total-preparation caps. Other tactics retain their
// existing allowance until their individual rules have been verified.
const VERIFIED_CAPS = {
  recruit: 0,
  fraternize: 10
};
function preparationRules(t) {
  const base = t.id === 'recruit' ? 0 : Math.max(1, Math.ceil(t.days * .25));
  const maxTotal = VERIFIED_CAPS[t.id] ?? base + 30;
  return {
    base: Math.min(base, maxTotal),
    maxTotal,
    maxExtra: Math.max(0, maxTotal - base)
  };
}
function recruitmentRepeatPenalty(s, target, day = s.day, includePending = false) {
  const completed = (s.log || []).filter(e => e.type === 'movement' && e.action?.tactic === 'recruit' && e.action.target === target && typeof e.success === 'boolean' && !/^Canceled:/.test(e.title || ''));
  const dates = completed.map(e => e.day);
  if (includePending) dates.push(...(s.actions || []).filter(a => a.tactic === 'recruit' && a.target === target && s.characters.find(c => c.id === a.coordinator)?.side === 'movement').map(a => a.end));
  const last = Math.max(-Infinity, ...dates.filter(d => d <= day));
  // Original: +2 difficulty per missing day on a d20 => -10 percentage points.
  return Math.max(0, 7 - (day - last)) * 10;
}
},"project-requirements.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.projectRequirements = projectRequirements;
exports.recordReview = recordReview;
exports.showReview = showReview;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const released = (s, r) => Number.isFinite(r.releasedDay) && r.releasedDay >= 0 && r.releasedDay <= s.day;
const quality = r => Number.isFinite(r.quality) ? r.quality : 1;
// Stable simulated reviews. Never consume the campaign RNG or reroll on reload.
function recordReview(s, r) {
  if (Number.isFinite(r.reviewScore)) return r.reviewScore;
  let q = quality(r);
  if (r.kind === 'album') {
    const tracks = (r.trackIds || []).map(id => (s.musicCatalog || []).find(t => t.id === id)).filter(Boolean);
    if (tracks.length) q = q * .3 + tracks.reduce((n, t) => n + quality(t), 0) / tracks.length * .7;
  }
  let hash = 0;
  for (const c of `${s.seed}:${r.id}`) hash = Math.imul(hash, 31) + c.charCodeAt(0) >>> 0;
  return Math.round(clamp(7 + (q - 1) * 8 + (r.reviewBonus || 0) + (hash % 7 - 3) / 10, 1, 10) * 10) / 10;
}
function showReview(r) {
  return Number.isFinite(r.rating) ? r.rating : Math.round(clamp(7 + (quality(r) - 1) * 8, 1, 10) * 10) / 10;
}
function projectRequirements(s, o) {
  const checks = [],
    catalog = (s.musicCatalog || []).filter(r => released(s, r)),
    start = Math.floor(Math.max(0, s.day - 1) / 365) * 365;
  const inYear = day => start === 0 ? day >= 0 : day > start;
  for (const rule of o.projects || []) {
    let matches = [],
      label = '';
    // Repeatable awards need live work from the current year; career honors can use any past show or tour.
    const live = rule.thisYear ?? !o.once;
    if (rule.type === 'record') {
      matches = catalog.filter(r => r.kind === rule.kind && (!rule.solo || !(r.featuredArtists || []).length) && (!rule.featured || (r.featuredArtists || []).length > 0) && (!rule.thisYear || (start === 0 ? r.releasedDay >= 0 : r.releasedDay > start)) && recordReview(s, r) >= (rule.rating || 0) && (s.music?.stats?.[r.id]?.total?.streams || 0) >= (rule.streams || 0));
      label = `${rule.kind === 'album' ? 'Released albums' : 'Released tracks'}${rule.solo ? ' without featured artists' : rule.featured ? ' with a featured artist' : ''}${rule.thisYear ? ' this year' : ''}${rule.rating ? ` rated ${rule.rating}/10+` : ''}${rule.streams ? ` with ${rule.streams.toLocaleString('en-US')}+ streams each` : ''}`;
      matches = matches.sort((a, b) => recordReview(s, b) - recordReview(s, a) || String(a.id).localeCompare(String(b.id))).map(r => ({
        id: r.id,
        name: r.name,
        kind: r.kind,
        rating: recordReview(s, r)
      }));
    } else if (rule.type === 'show') {
      matches = (s.performances || []).flatMap(t => (t.results || []).filter(r => r.day <= s.day && (!live || inYear(r.day)) && r.capacity > 0 && r.capacity >= (rule.capacity || 0) && r.attendance / r.capacity >= (rule.occupancy || 0) && showReview(r) >= (rule.rating || 0)).map(r => ({
        id: `${t.id}:${r.venue}:${r.day}`,
        name: `${t.name} — ${r.name}`,
        kind: 'show',
        rating: showReview(r)
      })));
      label = `Completed shows${live ? ' this year' : ''}${rule.rating ? ` rated ${rule.rating}/10+` : ''}${rule.capacity ? ` at ${rule.capacity.toLocaleString('en-US')}+ capacity venues` : ''}${rule.occupancy ? ` with ${Math.round(rule.occupancy * 100)}%+ attendance` : ''}`;
    } else if (rule.type === 'tour') {
      matches = (s.performances || []).filter(t => t.status === 'completed' && t.results?.length >= (rule.stops || 3) && t.results.every(r => r.day <= s.day && r.capacity >= (rule.capacity || 0)) && t.results.length === t.venues?.length && (!live || inYear(t.results.at(-1).day)) && t.results.reduce((n, r) => n + showReview(r), 0) / t.results.length >= (rule.rating || 0) && t.results.reduce((n, r) => n + r.attendance, 0) / Math.max(1, t.results.reduce((n, r) => n + r.capacity, 0)) >= (rule.occupancy || 0)).map(t => ({
        id: t.id,
        name: t.name,
        kind: 'tour'
      }));
      label = `Completed tours${live ? ' this year' : ''} (${rule.stops || 3}+ shows${rule.capacity ? `, each at ${rule.capacity.toLocaleString('en-US')}+ capacity venues` : ''}${rule.rating ? `, average ${rule.rating}/10+` : ''}${rule.occupancy ? `, ${Math.round(rule.occupancy * 100)}%+ attendance` : ''})`;
    }
    checks.push({
      label: `${label}: ${matches.length} / ${rule.count || 1}${matches.length ? ` · “${matches[0].name}”` : ''}`,
      met: matches.length >= (rule.count || 1),
      project: true,
      works: matches.slice(0, rule.count || 1),
      rule
    });
  }
  return checks;
}
},"featured-artists.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.featuredArtistOptions = featuredArtistOptions;
exports.trackCredit = trackCredit;
var _membership = require("./membership.js");
// Explicit performer eligibility; mixed groups do not make every member a recording artist.
const ARTISTS = new Set(["dara", "goran", "leila", "factory_3", "alumni_0", "alumni_1", "alumni_2", "spotify_1", "families_0", "families_2", "families_3", "nikoleta", "slobodan", "boris", "students_3", "popBoys_0", "popBoys_1", "popBoys_2", "popBoys_3", "lara", "toma", "sanja", "web_3", "regionalRap_0", "regionalRap_1", "regionalRap_2", "regionalRap_3", "rnb_0", "rnb_1", "rnb_2", "rnb_3", "indie_0", "indie_1", "indie_2", "indie_3", "rock_0", "rock_1", "rock_2", "rock_3", "country_0", "country_1", "country_2", "country_3", "latin_0", "latin_1", "latin_2", "latin_3", "afrobeats_0", "afrobeats_1", "afrobeats_2", "afrobeats_3", "kpop_0", "kpop_1", "kpop_2", "kpop_3", "edm_0", "edm_1", "edm_2", "edm_3", "apple_0", "apple_1", "apple_2", "apple_3", "producers_1", "producers_2", "producers_3", "aeg_0", "aeg_1", "aeg_3", "aeg_4", "milan", "drag_0", "drag_1", "drag_2", "drag_3", "legacy_0", "legacy_1", "royalty_1", "royalty_2", "underground_1", "underground_2", "underground_3", "taste_3", "mainstream_0", "mainstream_2", "genZ_2", "genZ_3"]);
function featuredArtistOptions(s) {
  return s.characters.filter(c => c.id !== 'ivan' && (c.recordingArtist || ARTISTS.has(c.id))).map(c => {
    const g = s.groups.find(g => (0, _membership.memberOf)(c, g.id) && g.side === 'movement') || s.groups.find(g => g.id === c.group);
    return {
      id: c.id,
      name: c.name,
      group: g?.id || c.group,
      groups: c.groups || [c.group],
      groupName: g?.name,
      fee: 6 + Math.round((c.profile || 0) / 10),
      reason: g?.side !== 'movement' ? 'Bring this group into your movement' : c.side === 'regime' ? 'Artist supports the regime' : c.status !== 'available' ? 'Artist is busy' : null
    };
  });
}
function trackCredit(s, r) {
  const lead = s.characters.find(c => c.id === 'ivan')?.name || 'You';
  return lead + (r.featuredArtists?.length ? ' feat. ' + r.featuredArtists.map(c => c.name).join(' & ') : '');
}
},"performances.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.TOUR_PRODUCTION = exports.TOUR_PRICES = exports.TOUR_MERCH = void 0;
Object.defineProperty(exports, "TOUR_VENUES", {
  enumerable: true,
  get: function () {
    return _performanceVenues.TOUR_VENUES;
  }
});
exports.activeTours = void 0;
exports.bookTour = bookTour;
exports.cancelTour = cancelTour;
exports.performanceDate = void 0;
exports.stageProduction = stageProduction;
exports.tickPerformances = tickPerformances;
exports.tourBookingBlocker = tourBookingBlocker;
exports.tourForecast = tourForecast;
exports.tourPeople = void 0;
var _premium = require("./premium.js");
var _projectBacking = require("./project-backing.js");
var _performanceVenues = require("./performance-venues.js");
var _audience = require("./audience.js");
const TOUR_PRODUCTION = exports.TOUR_PRODUCTION = {
  basic: {
    name: 'Basic',
    cost: 4,
    people: 3,
    quality: .9
  },
  polished: {
    name: 'Polished',
    cost: 10,
    people: 5,
    quality: 1
  },
  spectacular: {
    name: 'Spectacular',
    cost: 22,
    people: 8,
    quality: 1.12
  }
};
// Costs follow the actual stage pieces; colours and costumes are cosmetic.
function stageProduction(design = {}) {
  const costs = {
    platforms: [0, 3, 4],
    sides: [0, 1, 2, 2, 3, 3],
    centers: [0, 1, 1, 2, 2, 3, 3],
    rigs: [0, 1, 2],
    setIndex: [0, 2, 2, 2, 3, 4]
  };
  const names = {
    platforms: 'Stage',
    sides: 'Wings',
    centers: 'Screen',
    rigs: 'Lighting',
    setIndex: 'Scenery'
  };
  const extras = Object.entries(costs).map(([key, prices]) => ({
    name: names[key],
    cost: prices[Number.isInteger(design[key]) && design[key] >= 0 && design[key] < prices.length ? design[key] : 0]
  }));
  extras.push({
    name: 'Dancers',
    cost: Number(design.dancers) > 0 ? 2 : 0
  });
  const cost = 4 + extras.reduce((n, x) => n + x.cost, 0);
  return {
    name: 'Custom stage',
    cost,
    people: 3 + Math.ceil((cost - 4) / 4),
    quality: Math.min(1.12, .9 + (cost - 4) * .0123),
    breakdown: [{
      name: 'Base setup',
      cost: 4
    }, ...extras.filter(x => x.cost > 0)]
  };
}
const productionFor = r => r.productionSetup || (r.stageDesign ? stageProduction(r.stageDesign) : TOUR_PRODUCTION[r.production]);
const TOUR_PRICES = exports.TOUR_PRICES = {
  accessible: {
    name: 'Accessible',
    price: 35,
    demand: 1.2
  },
  standard: {
    name: 'Standard',
    price: 65,
    demand: 1
  },
  premium: {
    name: 'Premium',
    price: 110,
    demand: .65
  }
};
const TOUR_MERCH = exports.TOUR_MERCH = {
  none: {
    name: 'No merch',
    cost: 0,
    price: 0,
    unitCost: 0,
    rate: 0
  },
  essentials: {
    name: 'Tees & posters',
    cost: 3,
    price: 25,
    unitCost: 10,
    rate: .14
  },
  deluxe: {
    name: 'Hoodies & bundles',
    cost: 7,
    price: 55,
    unitCost: 27,
    rate: .09
  }
};
const activeTours = s => (s.performances || []).filter(t => t.status === 'scheduled' || t.status === 'active');
exports.activeTours = activeTours;
const tourPeople = s => activeTours(s).reduce((n, t) => n + t.people, 0);
exports.tourPeople = tourPeople;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const venue = id => _performanceVenues.TOUR_VENUES.find(v => v.id === id);
const dayLabel = d => `Y${Math.floor(Math.max(0, d - 1) / 365) + 1} · Day ${(d - 1) % 365 + 1}`;
exports.performanceDate = dayLabel;
function estimate(s, r, v, variation = 1) {
  const lead = s.characters.find(c => c.id === 'ivan'),
    c = s.characters.find(c => c.id === r.coordinator),
    p = productionFor(r),
    ticket = TOUR_PRICES[r.pricing],
    merch = TOUR_MERCH[r.merch];
  const support = (0, _audience.audienceSupport)(s),
    fans = s.groups.find(g => g.id === 'coreFans')?.movement.legitimacy || 0;
  const repeats = (s.performances || []).flatMap(t => t.results || []).filter(x => x.venue === v.id && s.day - x.day < 60).length;
  const tracks = (s.musicCatalog || []).filter(t => r.setlist.includes(t.id));
  const quality = tracks.reduce((n, t) => n + (t.quality || 1), 0) / Math.max(1, tracks.length);
  const skill = (c?.skills || []).filter(x => ['Organization', 'Public Speaking', 'Technology'].includes(x)).length;
  const demand = (300 + support * support * 5 + (lead?.profile || 0) * 40) * ticket.demand * p.quality * (.8 + quality * .2) * (1 + Math.min(3, tracks.length) * .05) * (1 + skill * .04) / (1 + repeats * .45);
  const backing = (0, _projectBacking.backingActive)(s, r.backing) ? r.backing : null;
  const attendance = Math.round(clamp(demand * variation * (backing?.effect === 'sales' ? 1 + backing.bonus : 1), 0, v.capacity));
  const tickets = Math.round(attendance * ticket.price / 5000);
  const units = Math.round(attendance * merch.rate * (.5 + fans / 100));
  const merchGross = Math.round(units * merch.price / 5000),
    merchCost = Math.round(units * merch.unitCost / 5000);
  const backingCost = r.backing ? r.backing.cost ?? 12 : 0,
    stopCount = Math.max(1, r.venues.length);
  const cost = v.cost + p.cost + merch.cost + Math.floor(backingCost / stopCount) + (r.venues.indexOf(v.id) < backingCost % stopCount ? 1 : 0);
  return {
    backingApplied: !!backing,
    attendance,
    capacity: v.capacity,
    tickets,
    merchUnits: units,
    merchGross,
    merchCost,
    cost,
    profit: tickets + merchGross - merchCost - cost,
    quality: p.quality,
    rating: Math.round(clamp(7 + (backing?.effect === 'reviews' ? backing.bonus : 0) + (p.quality - 1) * 6 + (quality - 1) * 4 + skill * .2 + (variation - 1) * 2, 1, 10) * 10) / 10
  };
}
function tourBookingBlocker(s) {
  if (activeTours(s).length) return 'Finish or cancel your current tour before booking another.';
  const lead = s.characters.find(c => c.id === 'ivan');
  if (!lead || lead.side !== 'movement') return 'Your artist is not available to perform.';
  if (lead.status !== 'available') {
    const days = Math.max(0, (lead.until || 0) - s.day);
    return lead.status === 'busy' ? `Your artist is busy${days ? ` for ${days} more day${days === 1 ? '' : 's'}` : ''}. Finish the current assignment before planning a show or tour.` : 'Your artist is unavailable. They must be available before you can plan a show or tour.';
  }
  return null;
}
function tourForecast(s, r) {
  const stops = Array.isArray(r.venues) ? r.venues.map(venue).filter(Boolean) : [],
    p = productionFor(r),
    c = s.characters.find(c => c.id === r.coordinator),
    lead = s.characters.find(c => c.id === 'ivan');
  const support = (0, _projectBacking.backingForecast)(s, r.backing, 'live');
  const validPackage = p && TOUR_PRICES[r.pricing] && TOUR_MERCH[r.merch];
  const validSet = Array.isArray(r.setlist) && r.setlist.length > 0 && r.setlist.length <= 12 && new Set(r.setlist).size === r.setlist.length && r.setlist.every(id => (s.musicCatalog || []).some(t => t.id === id && t.kind === 'track' && t.releasedDay !== null));
  const previews = validPackage && validSet ? stops.map(v => ({
    ...estimate(s, {
      ...r,
      backing: support.backing
    }, v),
    venue: v.id,
    name: v.name
  })) : [];
  const cost = previews.reduce((n, v) => n + v.cost, 0),
    profit = previews.reduce((n, v) => n + v.profit, 0);
  const end = r.startDay + (stops.length - 1) * r.spacing;
  const available = -(0, _projectBacking.brandPeople)(s) + (0, _premium.crewPeople)(s) - (s.actions || []).reduce((n, a) => n + a.people, 0) - (s.music?.pending || []).reduce((n, a) => n + a.people, 0) - (s.music?.productions || []).reduce((n, a) => n + a.people, 0) - tourPeople(s);
  const error = !s.annual ? 'Tours require an industry campaign.' : s.status !== 'active' ? 'Campaign is not active.' : !r.name?.trim() ? 'Name your show or tour.' : activeTours(s).length ? 'Finish or cancel your current tour first.' : !stops.length || stops.length > 8 || stops.length !== r.venues.length || new Set(r.venues).size !== r.venues.length ? 'Choose 1–8 different venues.' : !Number.isInteger(r.startDay) || r.startDay < s.day + 7 || r.startDay > s.day + 56 ? 'Start 7–56 days from today.' : ![3, 7].includes(r.spacing) ? 'Choose a tour pace.' : !validSet ? 'Choose 1–12 released tracks.' : !validPackage ? 'Choose your stage, tickets and merch.' : !c || c.side !== 'movement' || c.status !== 'available' ? 'Choose an available coordinator.' : !lead || lead.side !== 'movement' || lead.status !== 'available' ? 'Your artist is busy. Finish their current assignment first.' : support.error ? support.error : s.funds < cost ? 'Not enough funds.' : available < p.people + support.people ? 'Not enough available crew.' : null;
  return {
    error,
    cost,
    profit,
    people: (p?.people || 0) + support.people,
    backing: support.backing,
    end,
    stops: previews
  };
}
function note(s, title, detail, show) {
  s.log.push({
    id: s.nextId++,
    day: s.day,
    type: 'performance',
    title,
    detail,
    ...(show ? {
      show
    } : {})
  });
}
function bookTour(s, r) {
  const f = tourForecast(s, r);
  if (f.error) throw Error(f.error);
  const t = {
    ...r,
    ...(r.stageDesign ? {
      stageDesign: {
        ...r.stageDesign
      }
    } : {}),
    productionSetup: {
      ...productionFor(r)
    },
    backing: f.backing,
    name: r.name.trim().slice(0, 60),
    venues: [...r.venues],
    setlist: [...r.setlist],
    id: s.nextId++,
    status: 'scheduled',
    createdDay: s.day,
    end: f.end,
    people: f.people,
    cost: f.cost,
    results: [],
    reserved: [...new Set(['ivan', r.coordinator])]
  };
  (0, _projectBacking.reserveBacking)(s, t.backing, t.end);
  s.performances ??= [];
  s.performances.push(t);
  s.funds -= f.cost;
  for (const id of t.reserved) {
    const c = s.characters.find(c => c.id === id);
    c.status = 'busy';
    c.until = t.end;
  }
  note(s, 'Tour booked', `${t.name} · ${t.venues.length} show(s) · ${f.cost} funds prepaid.`);
  return t;
}
function release(s, t) {
  for (const id of t.reserved) {
    const c = s.characters.find(c => c.id === id);
    if (c?.status === 'busy' && c.until === t.end) {
      c.status = 'available';
      c.until = 0;
    }
  }
}
function cancelTour(s, id) {
  const t = activeTours(s).find(t => t.id === id);
  if (!t) return;
  t.status = 'cancelled';
  release(s, t);
  note(s, 'Tour cancelled', `${t.name}: remaining shows cancelled. Prepaid costs are not refunded.`);
}
function tickPerformances(s) {
  for (const t of activeTours(s)) {
    if (t.reserved.some(id => {
      const c = s.characters.find(c => c.id === id);
      return !c || c.side !== 'movement' || c.status !== 'busy' || c.until !== t.end;
    })) {
      cancelTour(s, t.id);
      continue;
    }
    for (let i = t.results.length; i < t.venues.length; i++) {
      const due = t.startDay + i * t.spacing;
      if (due > s.day) break;
      const v = venue(t.venues[i]);
      // Stable small variation: reloading never rerolls the same show.
      const variation = .9 + (s.seed + t.id * 17 + i * 31) % 21 / 100;
      const result = {
        ...estimate(s, t, v, variation),
        day: due,
        venue: v.id,
        name: v.name
      };
      t.results.push(result);
      t.status = 'active';
      s.funds += result.tickets + result.merchGross - result.merchCost;
      note(s, 'Show complete', `${t.name} at ${v.name}: ${result.attendance.toLocaleString()}/${v.capacity.toLocaleString()} · tickets +${result.tickets} · merch +${result.merchGross - result.merchCost} net · show profit ${result.profit}.`, {
        tourId: t.id,
        index: i,
        venue: v.name,
        name: t.name,
        stageDesign: t.stageDesign || null,
        attendance: result.attendance,
        capacity: v.capacity
      });
    }
    if (t.results.length === t.venues.length) {
      t.status = 'completed';
      release(s, t);
      note(s, 'Tour complete', `${t.name}: ${t.results.reduce((n, r) => n + r.profit, 0)} funds total profit.`);
    }
  }
}
},"performance-venues.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.TOUR_VENUES = void 0;
// Selected from Essential Pop Star data/venues.json. Costs scaled to campaign funds.
const TOUR_VENUES = exports.TOUR_VENUES = [{
  "id": "na_124",
  "name": "The Fillmore",
  "capacity": 1200,
  "region": "North America",
  "cost": 5
}, {
  "id": "na_125",
  "name": "9:30 Club",
  "capacity": 1200,
  "region": "North America",
  "cost": 5
}, {
  "id": "na_126",
  "name": "First Avenue",
  "capacity": 1500,
  "region": "North America",
  "cost": 5
}, {
  "id": "na_131",
  "name": "House of Blues Boston",
  "capacity": 2500,
  "region": "North America",
  "cost": 5
}, {
  "id": "na_1",
  "name": "Madison Square Garden",
  "capacity": 20789,
  "region": "North America",
  "cost": 37
}, {
  "id": "na_2",
  "name": "Crypto.com Arena",
  "capacity": 19500,
  "region": "North America",
  "cost": 34
}, {
  "id": "na_16",
  "name": "Beaver Stadium",
  "capacity": 106572,
  "region": "North America",
  "cost": 349
}, {
  "id": "na_17",
  "name": "Ohio Stadium",
  "capacity": 102780,
  "region": "North America",
  "cost": 321
}, {
  "id": "uk_33",
  "name": "The Brudenell Social Club",
  "capacity": 400,
  "region": "UK",
  "cost": 5
}, {
  "id": "uk_34",
  "name": "The Fleece",
  "capacity": 350,
  "region": "UK",
  "cost": 5
}, {
  "id": "uk_8",
  "name": "Brighton Centre",
  "capacity": 5100,
  "region": "UK",
  "cost": 6
}, {
  "id": "uk_11",
  "name": "Royal Albert Hall",
  "capacity": 5272,
  "region": "UK",
  "cost": 6
}, {
  "id": "uk_1",
  "name": "The O2 Arena",
  "capacity": 20000,
  "region": "UK",
  "cost": 38
}, {
  "id": "uk_2",
  "name": "Manchester Arena",
  "capacity": 21000,
  "region": "UK",
  "cost": 42
}, {
  "id": "uk_9",
  "name": "Wembley Stadium",
  "capacity": 90000,
  "region": "UK",
  "cost": 248
}, {
  "id": "uk_16",
  "name": "Twickenham Stadium",
  "capacity": 82000,
  "region": "UK",
  "cost": 182
}, {
  "id": "eu_79",
  "name": "The Jazz Cafe",
  "capacity": 400,
  "region": "Europe",
  "cost": 5
}, {
  "id": "eu_80",
  "name": "The Garage",
  "capacity": 600,
  "region": "Europe",
  "cost": 5
}, {
  "id": "eu_11",
  "name": "Ahoy Rotterdam",
  "capacity": 8000,
  "region": "Europe",
  "cost": 10
}, {
  "id": "eu_93",
  "name": "The O2 Forum Kentish Town",
  "capacity": 2300,
  "region": "Europe",
  "cost": 5
}, {
  "id": "eu_1",
  "name": "O2 World Berlin",
  "capacity": 14075,
  "region": "Europe",
  "cost": 20
}, {
  "id": "eu_2",
  "name": "AccorHotels Arena",
  "capacity": 20748,
  "region": "Europe",
  "cost": 41
}, {
  "id": "eu_12",
  "name": "Estadio Santiago Bernab\u00e9u",
  "capacity": 81044,
  "region": "Europe",
  "cost": 174
}, {
  "id": "eu_16",
  "name": "Camp Nou",
  "capacity": 99354,
  "region": "Europe",
  "cost": 325
}, {
  "id": "as_7",
  "name": "Bangkok Convention Centre",
  "capacity": 8000,
  "region": "Asia",
  "cost": 10
}, {
  "id": "as_10",
  "name": "Taipei Nangang Exhibition Center",
  "capacity": 6000,
  "region": "Asia",
  "cost": 6
}, {
  "id": "as_2",
  "name": "Makuhari Messe",
  "capacity": 30000,
  "region": "Asia",
  "cost": 60
}, {
  "id": "as_3",
  "name": "Osaka-Jo Hall",
  "capacity": 16000,
  "region": "Asia",
  "cost": 23
}, {
  "id": "as_1",
  "name": "Tokyo Dome",
  "capacity": 55000,
  "region": "Asia",
  "cost": 108
}, {
  "id": "as_14",
  "name": "Pechino National Stadium",
  "capacity": 91000,
  "region": "Asia",
  "cost": 232
}, {
  "id": "sa_3",
  "name": "Estadio Luna Park",
  "capacity": 9987,
  "region": "South America",
  "cost": 12
}, {
  "id": "sa_4",
  "name": "Estadio Hip\u00f3dromo Argentino",
  "capacity": 5500,
  "region": "South America",
  "cost": 6
}, {
  "id": "sa_2",
  "name": "Gin\u00e1sio do Ibirapuera",
  "capacity": 12000,
  "region": "South America",
  "cost": 16
}, {
  "id": "sa_1",
  "name": "Est\u00e1dio do Morumbi",
  "capacity": 72788,
  "region": "South America",
  "cost": 138
}, {
  "id": "sa_6",
  "name": "Estadio Monumental",
  "capacity": 75000,
  "region": "South America",
  "cost": 142
}, {
  "id": "au_13",
  "name": "Canberra Theatre",
  "capacity": 1200,
  "region": "Australia",
  "cost": 5
}, {
  "id": "au_1",
  "name": "Sydney Opera House",
  "capacity": 2700,
  "region": "Australia",
  "cost": 5
}, {
  "id": "au_3",
  "name": "Brisbane Convention Centre",
  "capacity": 8000,
  "region": "Australia",
  "cost": 10
}, {
  "id": "au_2",
  "name": "Melbourne Rod Laver Arena",
  "capacity": 14820,
  "region": "Australia",
  "cost": 20
}, {
  "id": "au_5",
  "name": "Adelaide Entertainment Centre",
  "capacity": 10000,
  "region": "Australia",
  "cost": 12
}, {
  "id": "au_16",
  "name": "Melbourne Cricket Ground",
  "capacity": 100024,
  "region": "Australia",
  "cost": 300
}, {
  "id": "au_17",
  "name": "Stadium Australia",
  "capacity": 82500,
  "region": "Australia",
  "cost": 169
}, {
  "id": "af_1",
  "name": "FNB Stadium",
  "capacity": 94736,
  "region": "Africa",
  "cost": 260
}, {
  "id": "af_2",
  "name": "Cairo International Stadium",
  "capacity": 75000,
  "region": "Africa",
  "cost": 142
}, {
  "id": "me_1",
  "name": "King Fahd International Stadium",
  "capacity": 58398,
  "region": "Middle East",
  "cost": 114
}, {
  "id": "me_2",
  "name": "King Abdullah Sports City",
  "capacity": 65000,
  "region": "Middle East",
  "cost": 125
}];
},"production.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.PRODUCTION_BUDGETS = void 0;
exports.cancelProduction = cancelProduction;
exports.finishProductions = finishProductions;
exports.productionForecast = productionForecast;
exports.startProduction = startProduction;
var _projectBacking = require("./project-backing.js");
var _featuredArtists = require("./featured-artists.js");
var _performances = require("./performances.js");
var _premium = require("./premium.js");
const PRODUCTION_BUDGETS = exports.PRODUCTION_BUDGETS = {
  lean: {
    name: 'Lean',
    cost: 12,
    days: 7,
    albumDays: 30,
    people: 2,
    quality: .85
  },
  standard: {
    name: 'Standard',
    cost: 24,
    days: 5,
    albumDays: 23,
    people: 4,
    quality: 1
  },
  premium: {
    name: 'Premium',
    cost: 40,
    days: 3,
    albumDays: 16,
    people: 6,
    quality: 1.15
  }
};
function productionForecast(s, id, coordinator, budget = 'standard', features = [], backing = null) {
  const r = (s.musicCatalog || []).find(r => r.id === id),
    c = s.characters.find(c => c.id === coordinator),
    tier = PRODUCTION_BUDGETS[budget],
    support = (0, _projectBacking.backingForecast)(s, backing, 'music');
  const options = (0, _featuredArtists.featuredArtistOptions)(s),
    guests = Array.isArray(features) ? features.map(id => options.find(c => c.id === id)) : [],
    featureError = !Array.isArray(features) || features.length > 2 || new Set(features).size !== features.length ? 'Choose up to two different featured artists' : features.length && r?.kind !== 'track' ? 'Features are added to tracks only' : guests.some(c => !c || c.reason) ? 'Choose available artists from allied groups' : null;
  const featureCost = guests.reduce((n, c) => n + (c?.fee || 0), 0),
    cost = (tier?.cost || 0) + featureCost + support.cost;
  const skills = (c?.skills || []).filter(x => ['Writing', 'Organization', 'Technology'].includes(x)).length;
  const days = tier ? Math.max(r?.kind === 'album' ? 14 : 2, (r?.kind === 'album' ? tier.albumDays : tier.days) - Math.min(2, skills)) : 0;
  const people = -(0, _projectBacking.brandPeople)(s) - (0, _performances.tourPeople)(s) + (0, _premium.crewPeople)(s) - s.actions.reduce((n, a) => n + a.people, 0) - (s.music?.pending || []).reduce((n, a) => n + a.people, 0) - (s.music?.productions || []).reduce((n, a) => n + a.people, 0);
  const error = s.status !== 'active' ? 'Campaign is not active' : !r ? 'Choose a record' : r.releasedDay !== null ? 'Already released' : r.productionState === 'ready' ? 'Already produced' : s.music?.productions?.some(a => a.recordId === id) ? 'Already in production' : !tier ? 'Choose a budget' : !c || c.side !== 'movement' || c.status !== 'available' ? 'Choose an available producer' : r.kind === 'album' && r.trackIds.some(id => {
    const t = s.musicCatalog.find(t => t.id === id);
    return !t || t.releasedDay === null && t.productionState !== 'ready';
  }) ? 'Finish producing every album track first' : featureError ? featureError : support.error ? support.error : s.funds < cost ? 'Not enough funds' : people < tier.people + support.people ? 'Not enough available people' : null;
  return {
    ...tier,
    people: (tier?.people || 0) + support.people,
    backing: support.backing,
    cost,
    featureCost,
    guests,
    days,
    error
  };
}
function startProduction(s, id, coordinator, budget, features = [], backing = null) {
  const f = productionForecast(s, id, coordinator, budget, features, backing);
  if (f.error) throw Error(f.error);
  const c = s.characters.find(c => c.id === coordinator),
    r = s.musicCatalog.find(r => r.id === id),
    a = {
      id: s.nextId++,
      recordId: id,
      coordinator,
      end: s.day + f.days,
      people: f.people,
      cost: f.cost,
      quality: f.quality,
      backing: f.backing,
      features: f.guests.map(c => ({
        id: c.id,
        name: c.name,
        fee: c.fee
      })),
      reserved: [...new Set([coordinator, ...features])]
    };
  (0, _projectBacking.reserveBacking)(s, a.backing, a.end);
  s.music.productions ??= [];
  s.music.productions.push(a);
  s.funds -= f.cost;
  for (const id of a.reserved) {
    const guest = s.characters.find(c => c.id === id);
    guest.status = 'busy';
    guest.until = a.end;
  }
  r.productionState = 'producing';
  s.log.push({
    id: s.nextId++,
    day: s.day,
    type: 'music',
    title: 'Production started',
    detail: `${r.name} · ${c.name} · ${f.days} days · ${f.cost} funds.`
  });
}
function cancelProduction(s, id) {
  const a = s.music?.productions?.find(a => a.id === id);
  if (!a) return;
  const c = s.characters.find(c => c.id === a.coordinator),
    r = s.musicCatalog.find(r => r.id === a.recordId);
  for (const id of a.reserved || [a.coordinator]) {
    const guest = s.characters.find(c => c.id === id);
    if (guest?.status === 'busy' && guest.until === a.end) {
      guest.status = 'available';
      guest.until = 0;
    }
  }
  if (r) r.productionState = 'draft';
  s.music.productions = s.music.productions.filter(x => x.id !== id);
}
function finishProductions(s) {
  for (const a of (s.music.productions || []).filter(a => a.end <= s.day)) {
    const c = s.characters.find(c => c.id === a.coordinator),
      r = s.musicCatalog.find(r => r.id === a.recordId),
      ok = c?.side === 'movement' && c.status === 'busy' && c.until === a.end && (a.features || []).every(f => {
        const guest = s.characters.find(c => c.id === f.id);
        return guest && guest.side !== 'regime' && guest.status === 'busy' && guest.until === a.end;
      });
    for (const id of a.reserved || [a.coordinator]) {
      const guest = s.characters.find(c => c.id === id);
      if (guest?.status === 'busy' && guest.until === a.end) {
        guest.status = 'available';
        guest.until = 0;
      }
    }
    if (r) {
      r.productionState = ok ? 'ready' : 'draft';
      if (ok) {
        r.quality = a.quality;
        r.producedDay = s.day;
        r.featuredArtists = a.features || [];
        r.projectBacking = (0, _projectBacking.backingActive)(s, a.backing) ? a.backing : null;
        r.reviewBonus = r.projectBacking?.effect === 'reviews' ? r.projectBacking.bonus : 0;
      }
    }
    if (ok && a.backing && !r?.projectBacking) s.log.push({
      id: s.nextId++,
      day: s.day,
      type: 'music',
      title: 'Backing withdrawn',
      detail: `${a.backing.groupName} could not support “${r?.name}”. The record is complete without its ${a.backing.effect} bonus.`
    });
    s.log.push({
      id: s.nextId++,
      day: s.day,
      type: 'music',
      title: ok ? 'Production complete' : 'Production interrupted',
      detail: `${r?.name || 'Record'}${ok ? ' is ready to release.' : ' needs a new producer.'}`
    });
  }
  s.music.productions = (s.music.productions || []).filter(a => a.end > s.day);
}
},"music.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.albumUnits = exports.PROMOTION_RESOURCES = exports.MUSIC_RULES = void 0;
exports.cancelPromotion = cancelPromotion;
exports.chartPoints = void 0;
exports.initializeMusic = initializeMusic;
exports.promoteMusic = promoteMusic;
exports.promotionBoost = promotionBoost;
exports.promotionForecast = promotionForecast;
exports.promotionOptions = promotionOptions;
exports.promotionType = promotionType;
exports.rankMusic = rankMusic;
exports.rivalCredit = void 0;
exports.tickMusic = tickMusic;
var _premium = require("./premium.js");
var _chartAwards = require("./chart-awards.js");
var _artistChart = require("./artist-chart.js");
var _projectBacking = require("./project-backing.js");
var _groupOfferings = require("./group-offerings.js");
var _featuredArtists = require("./featured-artists.js");
var _performances = require("./performances.js");
var _production = require("./production.js");
var _musicReleases = require("./music-releases.js");
var _audience = require("./audience.js");
var _classicAudience = require("./classic-audience.js");
// Music-industry simulation. Game balance, not Billboard's proprietary formula.

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const hash = text => {
  let n = 2166136261;
  for (const c of String(text)) {
    n ^= c.charCodeAt(0);
    n = Math.imul(n, 16777619);
  }
  return (n >>> 0) / 4294967296;
};
const blank = () => ({
  streams: 0,
  sales: 0,
  revenue: 0
});
const MUSIC_RULES = exports.MUSIC_RULES = {
  promotionCost: 12,
  promotionDays: 7,
  cooldownDays: 14,
  maxBoost: 1.5,
  streamFunds: 1 / 100000,
  saleFunds: 1 / 500
};
const rivalCredit = exports.rivalCredit = _musicReleases.releaseIdentity;
function rival(i, week = 0) {
  const key = `rival-${week}-${i}`;
  return {
    id: key,
    name: (0, _musicReleases.songTitle)(key),
    ...rivalCredit(key),
    releasedWeek: week,
    base: 150000 + hash(key) * 8500000
  };
}
const promotionYear = day => Math.floor(Math.max(0, day - 1) / 365) + 1;
const PROMOTION_RESOURCES = exports.PROMOTION_RESOURCES = {
  lean: {
    name: 'Lean',
    people: 6,
    cost: 12,
    days: 8
  },
  standard: {
    name: 'Standard',
    people: 12,
    cost: 24,
    days: 5
  },
  intensive: {
    name: 'Intensive',
    people: 20,
    cost: 36,
    days: 3
  }
};
function resetPromotionYear(s) {
  const m = s.music,
    year = promotionYear(s.day);
  if (m.promotionYear !== year) {
    m.promotionYear = year;
    m.cooldowns = {};
    m.groupUses = {};
    m.uses = {};
  }
}
function initializeMusic(s) {
  if (!s.annual || s.scenario !== 'lovelace') return;
  if (!s.music) {
    s.music = {
      lastDay: s.day,
      startedDay: s.day,
      weekStart: s.day + 1,
      week: blank(),
      totals: blank(),
      reports: [],
      promotions: [],
      cooldowns: {},
      uses: {},
      stats: {},
      chartHistory: {},
      chart: [],
      chartDay: null,
      rivals: Array.from({
        length: 120
      }, (_, i) => rival(i))
    };
  }
  s.music.productions ??= [];
  s.music.pending ??= [];
  s.music.groupUses ??= {};
  s.music.artistChart ??= [];
  s.music.artistChartHistory ??= {};
  s.music.artistChartDay ??= null;
  s.music.albumChart ??= [];
  s.music.albumChartHistory ??= {};
  s.music.albumChartDay ??= null;
  if (!s.music.albumRivals) {
    const used = new Set();
    s.music.albumRivals = Array.from({
      length: 240
    }, (_, i) => {
      const id = `album-0-${i}`,
        name = (0, _musicReleases.songTitle)(id, used);
      used.add(name);
      const credit = rivalCredit(id);
      return {
        id,
        name,
        artist: credit.leadArtist,
        leadArtist: credit.leadArtist,
        releasedWeek: Math.floor(s.day / 7),
        base: 250 + hash(id) * 35000
      };
    });
  }
  resetPromotionYear(s);
  (0, _musicReleases.refreshReleases)(s.music);
}
function event(s, title, detail, extra = {}) {
  s.log.push({
    id: s.nextId++,
    day: s.day,
    type: 'music',
    title,
    detail,
    ...extra
  });
}
function promotionType(g) {
  if (!g || (0, _audience.isAudience)(g)) return null;
  const offer = (0, _groupOfferings.groupOffers)(g.id, 'music').find(o => o.effect === 'sales');
  return offer ? {
    name: offer.name,
    description: offer.description,
    audience: _groupOfferings.GROUP_OFFERINGS[g.id].audience,
    boost: offer.bonus * 2
  } : null;
}
function promotionOptions(s, recordId) {
  const record = (s.musicCatalog || []).find(r => r.id === recordId);
  const teamRemaining = Math.max(0, (s.music?.teamPostUntil?.[recordId] || 0) - s.day);
  const team = {
    group: 'player-team',
    groupName: 'Your team',
    name: 'Social media posts',
    description: 'Your team shares your release on social media.',
    boost: .08,
    cost: 0,
    people: 0,
    days: 0,
    cooldown: 7,
    remaining: teamRemaining,
    reason: !record || record.releasedDay === null ? 'Release this music first' : teamRemaining ? `Ready in ${teamRemaining} days` : null
  };
  return [team, ...s.groups.filter(g => promotionType(g)).map(g => {
    const sameYear = s.music?.promotionYear === promotionYear(s.day);
    const type = promotionType(g),
      remaining = Math.max(0, (sameYear ? s.music?.cooldowns[g.id] || 0 : 0) - s.day),
      cooldown = MUSIC_RULES.cooldownDays * 2 ** Math.min(20, sameYear ? s.music?.groupUses?.[g.id] || 0 : 0);
    const trust = clamp(s.groups.find(a => a.name === type.audience)?.movement.legitimacy || 0, 0, 100);
    const uses = sameYear ? s.music?.uses[`${recordId}:${g.id}`] || 0 : 0,
      boost = type.boost * (.75 + trust / 200) / Math.pow(1.5, uses);
    const pending = (0, _projectBacking.backingBusy)(s, g.id);
    const reason = pending ? 'Promotion already being prepared' : !record || record.releasedDay === null ? 'Release this music first' : g.side !== 'movement' ? 'Bring this group into your circle' : g.disruption > 0 ? 'Group is disrupted' : remaining ? `Ready in ${remaining} days` : s.funds < MUSIC_RULES.promotionCost ? 'Not enough funds' : null;
    return {
      group: g.id,
      groupName: g.name,
      ...type,
      boost,
      cost: MUSIC_RULES.promotionCost,
      remaining,
      cooldown,
      reason
    };
  })];
}
function promotionForecast(s, recordId, groupId, coordinator, resources = 'standard') {
  const option = promotionOptions(s, recordId).find(p => p.group === groupId),
    tier = PROMOTION_RESOURCES[resources],
    c = s.characters.find(c => c.id === coordinator);
  if (groupId === 'player-team') return {
    ...option,
    error: s.status !== 'active' ? 'Campaign is not active' : option.reason
  };
  const skills = (c?.skills || []).filter(x => ['Organization', 'Negotiation', 'Public Speaking'].includes(x)).length;
  const days = tier ? Math.max(2, tier.days - Math.min(2, skills)) : 0;
  const available = -(0, _projectBacking.brandPeople)(s) - (0, _performances.tourPeople)(s) + (0, _premium.crewPeople)(s) - s.actions.reduce((n, a) => n + a.people, 0) - (s.music?.pending || []).reduce((n, p) => n + p.people, 0) - (s.music?.productions || []).reduce((n, p) => n + p.people, 0);
  const error = s.status !== 'active' ? 'Campaign is not active' : option?.reason || (!option ? 'Choose a group' : !tier ? 'Choose resources' : !c || c.side !== 'movement' || c.status !== 'available' ? 'Choose an available coordinator' : s.funds < tier.cost ? 'Not enough funds' : available < tier.people ? 'Not enough available crew' : null);
  return {
    ...option,
    ...tier,
    name: option?.name,
    days,
    skills,
    error
  };
}
function promoteMusic(s, recordId, groupId, coordinator, resources = 'standard') {
  initializeMusic(s);
  if (!s.music) throw Error('Promotion is only available in the music campaign.');
  const f = promotionForecast(s, recordId, groupId, coordinator, resources);
  if (f.error) throw Error(f.error);
  if (groupId === 'player-team') {
    const a = {
      id: s.nextId++,
      recordId,
      groupId,
      people: 0,
      cost: 0,
      name: f.name,
      description: f.description,
      boost: f.boost,
      start: s.day,
      end: s.day + MUSIC_RULES.promotionDays - 1
    };
    s.music.promotions.push(a);
    s.music.teamPostUntil ??= {};
    s.music.teamPostUntil[recordId] = s.day + 7;
    event(s, 'Promotion launched', 'Your team shared your release on social media.', {
      promotion: {
        recordId,
        groupId,
        success: true
      }
    });
    return a;
  }
  const c = s.characters.find(c => c.id === coordinator),
    id = s.nextId++;
  s.music.uses[`${recordId}:${groupId}`] = (s.music.uses[`${recordId}:${groupId}`] || 0) + 1;
  s.music.groupUses[groupId] = (s.music.groupUses[groupId] || 0) + 1;
  s.music.cooldowns[groupId] = s.day + f.days + f.cooldown;
  s.funds -= f.cost;
  const a = {
    id,
    recordId,
    groupId,
    coordinator,
    people: f.people,
    cost: f.cost,
    name: f.name,
    description: f.description,
    end: s.day + f.days,
    boost: f.boost
  };
  s.music.pending.push(a);
  c.status = 'busy';
  c.until = a.end;
  event(s, 'Promotion assigned', `${c.name}: ${a.name}. ${f.days} days · ${f.people} crew · ${f.cost} funds. Group cooldown after completion: ${f.cooldown} days.`);
  return a;
}
function cancelPromotion(s, id) {
  const a = s.music?.pending.find(p => p.id === id);
  if (!a) return;
  const c = s.characters.find(c => c.id === a.coordinator);
  if (c?.status === 'busy' && c.until === a.end) {
    c.status = 'available';
    c.until = 0;
  }
  s.music.pending = s.music.pending.filter(p => p.id !== id);
  event(s, 'Promotion recalled', 'Coordinator and people return. Spent funds and this year’s usage are not refunded.');
}
function finishPromotions(s) {
  for (const a of s.music.pending.filter(p => p.end <= s.day)) {
    const c = s.characters.find(c => c.id === a.coordinator),
      g = s.groups.find(g => g.id === a.groupId);
    const success = c?.side === 'movement' && c.status === 'busy' && c.until === a.end && g?.side === 'movement' && !g.disruption;
    if (c?.status === 'busy' && c.until === a.end) {
      c.status = 'available';
      c.until = 0;
    }
    if (success) {
      s.music.promotions.push({
        ...a,
        start: s.day,
        end: s.day + MUSIC_RULES.promotionDays - 1
      });
      event(s, 'Promotion launched', `${a.name} is live for seven days. Your coordinator and crew are available again.`, {
        promotion: {
          recordId: a.recordId,
          groupId: a.groupId,
          success: true
        }
      });
    } else event(s, 'Promotion interrupted', `${a.name} could not launch because the coordinator or group is no longer available. Crew are released; spent funds are not refunded.`);
  }
  s.music.pending = s.music.pending.filter(p => p.end > s.day);
}
function promotionBoost(s, record, day = s.day) {
  const active = (s.music?.promotions || []).filter(p => p.start <= day && p.end >= day && (p.groupId === 'player-team' || s.groups.some(g => g.id === p.groupId && g.side === 'movement' && !g.disruption)) && (p.recordId === record.id || (s.musicCatalog || []).some(a => a.id === p.recordId && a.kind === 'album' && a.trackIds.includes(record.id))));
  const launch = (s.musicCatalog || []).filter(r => r.id === record.id || r.kind === 'album' && r.trackIds.includes(record.id)).reduce((n, r) => n + (r.releasedDay !== null && day >= r.releasedDay && day < r.releasedDay + 7 && r.projectBacking?.effect === 'sales' && (0, _projectBacking.backingActive)(s, r.projectBacking) ? r.projectBacking.bonus : 0), 0);
  return Math.min(MUSIC_RULES.maxBoost, launch + active.reduce((n, p) => n + p.boost, 0));
}
const chartPoints = (streams, sales) => streams / 1000 + sales * .8;
exports.chartPoints = chartPoints;
function rankMusic(m, candidates, limit = 100, score = chartPoints) {
  const previousRows = m.chart,
    previousHistory = {
      ...m.chartHistory
    };
  const previous = new Map(m.chart.map(r => [r.id, r.rank]));
  const artistCounts = new Map();
  const rows = candidates.filter(r => r.streams > 0 || r.sales > 0).sort((a, b) => score(b.streams, b.sales) - score(a.streams, a.sales) || a.id.localeCompare(b.id)).filter(r => {
    if (r.owned || !r.leadArtist) return true;
    const count = artistCounts.get(r.leadArtist) || 0;
    if (count >= 2) return false;
    artistCounts.set(r.leadArtist, count + 1);
    return true;
  }).slice(0, limit);
  m.chart = rows.map((r, i) => {
    const old = m.chartHistory[r.id],
      last = previous.get(r.id) || null,
      rank = i + 1;
    const entry = {
      ...r,
      rank,
      last,
      peak: Math.min(old?.peak || limit + 1, rank),
      weeks: (old?.weeks || 0) + 1,
      weeksAtOne: (old?.weeksAtOne ?? (last === 1 ? 1 : 0)) + (rank === 1 ? 1 : 0),
      weeksAtOneIncomplete: old?.weeksAtOneIncomplete === true || old?.weeksAtOne === undefined && old?.peak === 1,
      movement: last ? last === rank ? 'same' : last > rank ? 'up' : 'down' : old ? 'reentry' : 'new'
    };
    m.chartHistory[r.id] = {
      peak: entry.peak,
      weeks: entry.weeks,
      weeksAtOne: entry.weeksAtOne,
      weeksAtOneIncomplete: entry.weeksAtOneIncomplete
    };
    return entry;
  });
  m.chart = (0, _chartAwards.awardChart)(m.chart, previousRows, previousHistory, score === albumUnits);
  return m.chart;
}
const albumUnits = (streams, sales) => sales + streams / 1500;
exports.albumUnits = albumUnits;
function closeAlbumWeek(s) {
  const m = s.music,
    week = Math.floor(s.day / 7),
    used = new Set(m.albumRivals.map(r => r.name));
  if (week > 1) for (let i = 0; i < 3; i++) {
    const id = `album-${week}-${week * 3 + i}`,
      credit = rivalCredit(id),
      name = (0, _musicReleases.songTitle)(id, used);
    used.add(name);
    m.albumRivals.push({
      id,
      name,
      artist: credit.leadArtist,
      leadArtist: credit.leadArtist,
      releasedWeek: week,
      base: 250 + hash(id) * 35000
    });
  }
  m.albumRivals = m.albumRivals.filter(r => week - r.releasedWeek < 104);
  // Retain enough distinct artists to fill a 200-position chart after artist caps.
  for (let i = 0; m.albumRivals.length < 240; i++) {
    const id = `album-${week}-${10000 + i}`;
    if (m.albumRivals.some(r => r.id === id)) continue;
    const credit = rivalCredit(id),
      name = (0, _musicReleases.songTitle)(id, used);
    used.add(name);
    m.albumRivals.push({
      id,
      name,
      artist: credit.leadArtist,
      leadArtist: credit.leadArtist,
      releasedWeek: week,
      base: 250 + hash(id) * 35000
    });
  }
  const candidates = m.albumRivals.map(r => {
    const units = r.base * Math.max(.06, Math.exp(-(week - r.releasedWeek) / 28)) * (.85 + hash(`${s.seed}:${r.id}:${week}`) * .3),
      sales = Math.round(units * .25),
      streams = Math.round(units * .75 * 1500);
    return {
      ...r,
      owned: false,
      sales,
      streams,
      units: albumUnits(streams, sales)
    };
  });
  for (const a of (s.musicCatalog || []).filter(r => r.kind === 'album' && r.releasedDay !== null)) {
    const v = m.stats[a.id]?.week || blank();
    candidates.push({
      id: a.id,
      name: a.name,
      artist: s.characters.find(c => c.id === 'ivan')?.name || 'You',
      owned: true,
      streams: v.streams,
      sales: v.sales,
      units: albumUnits(v.streams, v.sales)
    });
  }
  const state = {
    chart: m.albumChart,
    chartHistory: m.albumChartHistory
  };
  rankMusic(state, candidates, 200, albumUnits);
  m.albumChart = state.chart;
  m.albumChartHistory = state.chartHistory;
  m.albumChartDay = s.day;
}
function closeWeek(s) {
  const m = s.music,
    week = Math.floor(s.day / 7),
    items = s.musicCatalog || [];
  if (week > 1) m.rivals.push(...Array.from({
    length: 3
  }, (_, i) => rival(i + week * 3, week)));
  m.rivals = m.rivals.filter(r => week - r.releasedWeek < 52);
  // Keep an active field even in very long campaigns.
  for (let i = 0; m.rivals.length < 120; i++) {
    const next = rival(10000 + i, week);
    if (!m.rivals.some(r => r.id === next.id)) m.rivals.push(next);
  }
  (0, _musicReleases.refreshReleases)(m);
  const candidates = m.rivals.map(r => {
    const age = Math.max(0, week - r.releasedWeek),
      wave = .8 + hash(`${s.seed}:${r.id}:${week}`) * .4,
      streams = Math.round(r.base * Math.max(.08, Math.exp(-age / 18)) * wave);
    return {
      id: r.id,
      name: r.name,
      ...rivalCredit(r.id),
      owned: false,
      streams,
      sales: Math.round(streams / 1100)
    };
  });
  const tracks = items.filter(r => r.kind === 'track' && r.releasedDay !== null);
  for (const t of tracks) {
    const v = m.stats[t.id]?.week || blank();
    candidates.push({
      id: t.id,
      name: t.name,
      artist: (0, _featuredArtists.trackCredit)(s, t),
      owned: true,
      streams: v.streams,
      sales: v.sales
    });
  }
  rankMusic(m, candidates);
  m.chartDay = s.day;
  closeAlbumWeek(s);
  (0, _artistChart.closeArtistWeek)(s);
  const entries = items.filter(r => r.releasedDay !== null).map(r => ({
    id: r.id,
    name: r.name,
    kind: r.kind,
    ...(m.stats[r.id]?.week || blank()),
    rank: (r.kind === 'album' ? m.albumChart : m.chart).find(c => c.id === r.id)?.rank || null,
    last: (r.kind === 'album' ? m.albumChart : m.chart).find(c => c.id === r.id)?.last || null
  }));
  const earned = m.week.revenue + (m.carry || 0),
    payout = Math.floor(earned);
  m.carry = earned - payout;
  s.funds += payout;
  m.reports.push({
    day: s.day,
    start: m.weekStart,
    ...m.week,
    payout,
    entries
  });
  m.reports = m.reports.slice(-52);
  event(s, 'Weekly music report', `${m.week.streams.toLocaleString('en-US')} streams · ${m.week.sales.toLocaleString('en-US')} sales · +${payout} funds. Hot 100, Billboard 200 and Artist 100 updated.`);
  m.week = blank();
  m.weekStart = s.day + 1;
  for (const v of Object.values(m.stats)) v.week = blank();
}
function tickMusic(s) {
  const m = s.music;
  if (!m || s.day <= m.lastDay) return;
  resetPromotionYear(s);
  finishPromotions(s);
  (0, _production.finishProductions)(s);
  const items = s.musicCatalog || [],
    tracks = items.filter(r => r.kind === 'track' && r.releasedDay !== null && r.releasedDay < s.day),
    albums = items.filter(r => r.kind === 'album' && r.releasedDay !== null && r.releasedDay < s.day);
  // Classic mode has no industry groups: its own fans and buzz fill both roles.
  const classic = (0, _classicAudience.isClassic)(s),
    support = clamp(classic ? (0, _classicAudience.classicAudience)(s) : (0, _audience.audienceSupport)(s), 0, 100),
    fans = clamp(classic ? (0, _classicAudience.classicAudience)(s) : s.groups.find(g => g.id === 'coreFans')?.movement.legitimacy || 0, 0, 100);
  // Finite attention pool: releasing many tracks divides listeners, not unlimited free income.
  const pool = 20000 + support * support * 90,
    attention = tracks.reduce((n, t) => n + Math.max(.03, Math.exp(-(s.day - t.releasedDay) / 80)), 0);
  function add(r, streams, sales, revenue) {
    const v = m.stats[r.id] ??= {
      total: blank(),
      week: blank(),
      today: blank()
    };
    v.today = {
      streams,
      sales,
      revenue
    };
    for (const key of ['streams', 'sales', 'revenue']) {
      v.total[key] += v.today[key];
      v.week[key] += v.today[key];
    }
  }
  let streamsToday = 0,
    salesToday = 0,
    revenueToday = 0;
  for (const t of tracks) {
    const weight = Math.max(.03, Math.exp(-(s.day - t.releasedDay) / 80)),
      age = s.day - t.releasedDay,
      launch = age <= 7 ? 1.3 : 1;
    const streams = Math.round(pool * weight / Math.max(1, attention) * (t.quality || 1) * launch * (1 + promotionBoost(s, t)) * (.92 + hash(`${s.seed}:${t.id}:${s.day}`) * .16));
    const sales = Math.round(streams * (.00012 + fans * .000003));
    const revenue = streams * MUSIC_RULES.streamFunds + sales * MUSIC_RULES.saleFunds;
    add(t, streams, sales, revenue);
    streamsToday += streams;
    salesToday += sales;
    revenueToday += revenue;
  }
  for (const a of albums) {
    const albumStreams = a.trackIds.reduce((n, id) => n + (m.stats[id]?.today.streams || 0) / Math.max(1, albums.filter(other => other.trackIds.includes(id)).length), 0),
      sales = Math.round((5 + fans * 1.5) * Math.exp(-(s.day - a.releasedDay) / 100) * (1 + promotionBoost(s, a)) / Math.max(1, albums.length)),
      revenue = sales * .02;
    add(a, Math.floor(albumStreams), sales, revenue);
    salesToday += sales;
    revenueToday += revenue; // Album streams are a roll-up, never paid or totalled twice.
  }
  const daily = {
    streams: streamsToday,
    sales: salesToday,
    revenue: revenueToday
  };
  for (const key of Object.keys(daily)) {
    m.totals[key] += daily[key];
    m.week[key] += daily[key];
  }
  m.lastDay = s.day;
  m.promotions = m.promotions.filter(p => p.end >= s.day);
  if (s.day % 7 === 0) closeWeek(s);
}
},"chart-awards.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.awardChart = awardChart;
// Computed once per issue from the previous published issue, never on screen open.
function awardChart(rows, previous, history, album = false) {
  const old = new Map(previous.map(r => [r.id, r]));
  const awards = new Map(rows.map(r => [r.id, []]));
  const debut = rows.find(r => !history[r.id]);
  if (debut) awards.get(debut.id).push('debut');
  const metrics = album ? [['units', 'units-gainer'], ['percent', 'pacesetter']] : [['streams', 'streaming-gainer'], ['sales', 'sales-gainer']];
  for (const [metric, badge] of metrics) {
    let winner = null,
      best = 0;
    for (const r of rows) {
      const p = old.get(r.id);
      if (!p) continue;
      const before = metric === 'percent' ? p.units : p[metric],
        after = metric === 'percent' ? r.units : r[metric];
      if (!Number.isFinite(before) || !Number.isFinite(after) || metric === 'percent' && before <= 0) continue;
      const gain = metric === 'percent' ? (after - before) / before : after - before;
      if (gain > best) {
        best = gain;
        winner = r;
      }
    }
    if (winner) awards.get(winner.id).push(badge);
  }
  return rows.map(r => ({
    ...r,
    awards: awards.get(r.id)
  }));
}
},"classic-audience.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.classicAudience = classicAudience;
exports.classicFame = classicFame;
exports.isClassic = void 0;
// Classic mode: listeners come from the player's own fans and buzz,
// never from industry allegiance or supporter counts.
const isClassic = s => s?.mode === 'classic';
exports.isClassic = isClassic;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
// 0 fans → 0, 10K → about 26, 100K → 50, 1M → 75, 10M → 100.
function classicFame(fans) {
  return clamp(Math.log10(1 + Math.max(0, Number(fans) || 0) / 1000) / 4 * 100, 0, 100);
}
function classicAudience(s) {
  const c = s?.classic || {};
  return clamp(classicFame(c.fans) + clamp(Number(c.hype) || 0, 0, 100) * .25, 0, 100);
}
},"industry-roster.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.industryScenario = exports.industryGroups = exports.industryCharacters = exports.INDUSTRY_ROSTER_VERSION = void 0;
var _industryCircles = require("./industry-circles.js");
var _industryAudiences = require("./industry-audiences.js");
const INDUSTRY_ROSTER_VERSION = exports.INDUSTRY_ROSTER_VERSION = 3;
const industryScenario = exports.industryScenario = {
  title: 'Entertainment circles',
  movement: 'Your Movement',
  regime: 'The Establishment',
  summary: 'Build support across entertainment circles and five distinct audiences. Pursue any annual milestone independently.',
  briefing: 'Choose a goal for this year. Win the circles and audience segments it needs before its deadline.',
  source: ''
};
const regime = new Set(['police', 'council', 'court', 'retail', 'agency', 'radio', 'spotify', 'luxury', 'mainstream', 'royalty']);
const industryGroups = exports.industryGroups = _industryCircles.circles.map((circle, i) => {
  const side = ['students', 'web'].includes(circle.id) ? 'movement' : regime.has(circle.id) ? 'regime' : 'neutral';
  const ms = side === 'movement' ? 78 : side === 'neutral' ? 38 : 22,
    rs = side === 'regime' ? 78 : side === 'neutral' ? 45 : 15;
  const fiction = circle.members.every(c => c.fictional),
    section = circle.powerBase || 'Social circles';
  return {
    sourceId: circle.sourceId || null,
    properName: !!circle.sourceId,
    id: circle.id,
    name: circle.name,
    short: circle.short,
    powerBase: section,
    audience: false,
    category: circle.id === 'factory' ? 'Labor' : circle.id === 'radio' ? 'Media, Independent' : 'Business',
    district: ['university', 'oldtown', 'riverside', 'civic'][i % 4],
    side,
    people: circle.id === 'students' ? 60 : circle.id === 'web' ? 25 : 20,
    income: circle.id === 'students' ? 10 : circle.id === 'web' ? 8 : 4,
    base: 10,
    leader: (circle.members.find(c => c.name === circle.leaderName) || circle.members[0]).id,
    description: fiction ? 'A close-knit circle with connections across the industry.' : 'An entertainment circle whose members have connections across the industry.',
    movement: {
      ideology: ms,
      legitimacy: ms,
      financial: Math.max(8, ms - 20)
    },
    regime: {
      ideology: rs,
      legitimacy: rs,
      financial: rs
    },
    fear: side === 'movement' ? 24 : 35,
    enthusiasm: side === 'movement' ? 72 : 55,
    x: 90 + i % 12 % 4 * 200,
    y: 100 + Math.floor(i % 12 / 4) * 165,
    icon: section === 'Music' ? '♫' : section === 'Screen & stage' ? '★' : '◆'
  };
});
const memberMap = new Map();
for (const g of _industryCircles.circles) for (const [i, c] of g.members.entries()) {
  const existing = memberMap.get(c.id);
  if (existing) {
    existing.groups.push(g.id);
    if (g.sourceId) Object.assign(existing, {
      bodyType: c.bodyType,
      skinTone: c.skinTone,
      recordingArtist: !!(c.recordingArtist || existing.recordingArtist)
    });
  } else memberMap.set(c.id, {
    ...c,
    group: g.id,
    groups: [g.id],
    memberIndex: i
  });
}
const memberDefs = [...memberMap.values()];
memberDefs.push({
  id: 'ivan',
  name: 'The Player',
  group: 'students',
  bodyType: 0,
  skinTone: 0,
  fictional: true,
  memberIndex: 4
});
const industryCharacters = exports.industryCharacters = memberDefs.map((c, i) => {
  const g = industryGroups.find(g => g.id === c.group),
    side = c.id === 'ivan' || ['aleks', 'mirna'].includes(c.id) ? 'movement' : g.side === 'movement' ? c.memberIndex < 2 ? 'movement' : c.memberIndex === 2 ? 'neutral' : 'regime' : c.memberIndex === 0 ? g.side : c.memberIndex === 1 ? 'regime' : 'neutral';
  return {
    ...c,
    side,
    role: c.id === 'ivan' ? 'Artist & organizer' : c.fictional ? 'Circle member' : 'Entertainer / industry professional',
    bio: c.fictional ? `A member of ${g.name}.` : `${c.name} belongs to ${g.name}.`,
    portrait: i,
    portraitKey: 'circle_' + c.id,
    skills: c.id === 'ivan' ? ['Writing'] : [['Writing', 'Organization', 'Negotiation', 'Public Speaking', 'Fundraising', 'Technology'][i % 6]],
    qualities: [],
    profile: 40 + i % 5 * 8,
    influence: g.leader === c.id ? 70 : 45 + i % 4 * 5,
    status: 'available',
    until: 0,
    location: g.id,
    fear: 25,
    enthusiasm: 70
  };
});
industryGroups.push(...structuredClone(_industryAudiences.audienceRoster.groups));
industryCharacters.push(...structuredClone(_industryAudiences.audienceRoster.characters));
},"industry-circles.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.circles = void 0;
// Social roster imported from Connected groups and Rap circles; names and leaders are game adaptations.
const circles = exports.circles = [{
  "id": "comedy",
  "name": "Comedy crowd",
  "short": "Comedy",
  "members": [{
    "id": "comedy_0",
    "name": "Kevin Hart",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "comedy_1",
    "name": "Melissa McCarthy",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "comedy_2",
    "name": "Tiffany Haddish",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "comedy_3",
    "name": "Steve Carell",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }],
  "powerBase": "Screen & stage"
}, {
  "id": "factory",
  "name": "Broadway/theatre crowd",
  "short": "Broadway",
  "members": [{
    "id": "dara",
    "name": "Lin-Manuel Miranda",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "goran",
    "name": "Audra McDonald",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "leila",
    "name": "Idina Menzel",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "factory_3",
    "name": "Leslie Odom Jr.",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Screen & stage"
}, {
  "id": "alumni",
  "name": "Disney/Nickelodeon alumni",
  "short": "TV alumni",
  "members": [{
    "id": "alumni_0",
    "name": "Miley Cyrus",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "alumni_1",
    "name": "Selena Gomez",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "alumni_2",
    "name": "Ariana Grande",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "alumni_3",
    "name": "Kenan Thompson",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Screen & stage"
}, {
  "id": "spotify",
  "name": "Influencer celebrities",
  "short": "Influencers",
  "members": [{
    "id": "spotify_0",
    "name": "MrBeast",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "spotify_1",
    "name": "Addison Rae",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "spotify_2",
    "name": "Charli D’Amelio",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "spotify_3",
    "name": "Khaby Lame",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Digital"
}, {
  "id": "gaming",
  "name": "Streamer/gaming celebrities",
  "short": "Gaming",
  "members": [{
    "id": "gaming_0",
    "name": "Kai Cenat",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "gaming_1",
    "name": "Pokimane",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "gaming_2",
    "name": "Valkyrae",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "gaming_3",
    "name": "Ninja",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }],
  "powerBase": "Digital"
}, {
  "id": "fashion",
  "name": "Fashion crowd",
  "short": "Fashion",
  "members": [{
    "id": "fashion_0",
    "name": "Donatella Versace",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "fashion_1",
    "name": "Edward Enninful",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "fashion_2",
    "name": "Marc Jacobs",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "fashion_3",
    "name": "Law Roach",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Fashion & society"
}, {
  "id": "models",
  "name": "Supermodel circle",
  "short": "Supermodels",
  "members": [{
    "id": "models_0",
    "name": "Naomi Campbell",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "models_1",
    "name": "Gisele Bündchen",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "models_2",
    "name": "Adut Akech",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "models_3",
    "name": "Anok Yai",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Fashion & society"
}, {
  "id": "socialites",
  "name": "Old-money/socialite crowd",
  "short": "Socialites",
  "members": [{
    "id": "socialites_0",
    "name": "Celia Ashford",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": true
  }, {
    "id": "socialites_1",
    "name": "Julian Vale",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": true
  }, {
    "id": "socialites_2",
    "name": "Amara Sinclair",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": true
  }, {
    "id": "socialites_3",
    "name": "Hugo Laurent",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": true
  }],
  "powerBase": "Fashion & society"
}, {
  "id": "rock",
  "name": "Rock crowd",
  "short": "Rock",
  "members": [{
    "id": "rock_0",
    "name": "Dave Grohl",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "rock_1",
    "name": "Hayley Williams",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "rock_2",
    "name": "Joan Jett",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "rock_3",
    "name": "Lenny Kravitz",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Music"
}, {
  "id": "country",
  "name": "Country crowd",
  "short": "Country",
  "members": [{
    "id": "country_0",
    "name": "Dolly Parton",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "country_1",
    "name": "Chris Stapleton",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "country_2",
    "name": "Kacey Musgraves",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "country_3",
    "name": "Luke Combs",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }],
  "powerBase": "Music"
}, {
  "id": "latin",
  "name": "Latin music crowd",
  "short": "Latin music",
  "members": [{
    "id": "latin_0",
    "name": "Bad Bunny",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "latin_1",
    "name": "Karol G",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "latin_2",
    "name": "Shakira",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "latin_3",
    "name": "Becky G",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Music"
}, {
  "id": "afrobeats",
  "name": "Afrobeats/African pop circle",
  "short": "Afrobeats",
  "members": [{
    "id": "afrobeats_0",
    "name": "Burna Boy",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "afrobeats_1",
    "name": "Tems",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "afrobeats_2",
    "name": "Wizkid",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "afrobeats_3",
    "name": "Tiwa Savage",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Music"
}, {
  "id": "kpop",
  "name": "K-pop idol circle",
  "short": "K-pop",
  "members": [{
    "id": "kpop_0",
    "name": "Jung Kook",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "kpop_1",
    "name": "JENNIE",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "kpop_2",
    "name": "LISA",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "kpop_3",
    "name": "Jimin",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }],
  "powerBase": "Music"
}, {
  "id": "edm",
  "name": "EDM/DJ crowd",
  "short": "DJs",
  "members": [{
    "id": "edm_0",
    "name": "Calvin Harris",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "edm_1",
    "name": "David Guetta",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "edm_2",
    "name": "Peggy Gou",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "edm_3",
    "name": "Charlotte de Witte",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }],
  "powerBase": "Music"
}, {
  "id": "apple",
  "name": "Singer-songwriter crowd",
  "short": "Songwriters",
  "members": [{
    "id": "apple_0",
    "name": "Ed Sheeran",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "apple_1",
    "name": "Tracy Chapman",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "apple_2",
    "name": "Sara Bareilles",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "apple_3",
    "name": "Hozier",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }],
  "powerBase": "Music"
}, {
  "id": "producers",
  "name": "Producer/songwriter elite",
  "short": "Hitmakers",
  "members": [{
    "id": "producers_0",
    "name": "Max Martin",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "producers_1",
    "name": "Jack Antonoff",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "producers_2",
    "name": "Pharrell Williams",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "producers_3",
    "name": "Victoria Banks",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }],
  "powerBase": "Music"
}, {
  "id": "council",
  "name": "Music-industry executives",
  "short": "Executives",
  "members": [{
    "id": "mayor",
    "name": "Lucian Grainge",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "council_1",
    "name": "Monte Lipman",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "irena",
    "name": "Sylvia Rhone",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "luka",
    "name": "Jon Platt",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Industry & culture"
}, {
  "id": "nightlife",
  "name": "Nightlife/party crowd",
  "short": "Nightlife",
  "members": [{
    "id": "nightlife_0",
    "name": "Roxy Vega",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": true
  }, {
    "id": "nightlife_1",
    "name": "Nico Laurent",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": true
  }, {
    "id": "nightlife_2",
    "name": "Imani Brooks",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": true
  }, {
    "id": "nightlife_3",
    "name": "Theo Cruz",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": true
  }],
  "powerBase": "Industry & culture"
}, {
  "id": "artWorld",
  "name": "Art-world crowd",
  "short": "Art world",
  "members": [{
    "id": "artWorld_0",
    "name": "Cindy Sherman",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "artWorld_1",
    "name": "Ai Weiwei",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "artWorld_2",
    "name": "Marina Abramović",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "artWorld_3",
    "name": "Spike Jonze",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }],
  "powerBase": "Industry & culture"
}, {
  "id": "beauty",
  "name": "Beauty-industry crowd",
  "short": "Beauty",
  "members": [{
    "id": "beauty_0",
    "name": "Pat McGrath",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "beauty_1",
    "name": "Huda Kattan",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "beauty_2",
    "name": "Charlotte Tilbury",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "beauty_3",
    "name": "Jackie Aina",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Industry & culture"
}, {
  "id": "wellness",
  "name": "Wellness/lifestyle crowd",
  "short": "Wellness",
  "members": [{
    "id": "wellness_0",
    "name": "Gwyneth Paltrow",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "wellness_1",
    "name": "Joe Wicks",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "wellness_2",
    "name": "Kayla Itsines",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "wellness_3",
    "name": "Adriene Mishler",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }],
  "powerBase": "Lifestyle & community"
}, {
  "id": "athletes",
  "name": "Athlete-entertainment crossover",
  "short": "Athletes",
  "members": [{
    "id": "athletes_0",
    "name": "LeBron James",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "athletes_1",
    "name": "Serena Williams",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "athletes_2",
    "name": "Shaquille O’Neal",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "athletes_3",
    "name": "Naomi Osaka",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Lifestyle & community"
}, {
  "id": "drag",
  "name": "Drag/ballroom scene",
  "short": "Drag & ballroom",
  "members": [{
    "id": "drag_0",
    "name": "RuPaul",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "drag_1",
    "name": "Shea Couleé",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "drag_2",
    "name": "Jinkx Monsoon",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "drag_3",
    "name": "Peppermint",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Lifestyle & community"
}, {
  "id": "internetComedy",
  "name": "Internet-comedy crowd",
  "short": "Web comedy",
  "members": [{
    "id": "internetComedy_0",
    "name": "Quinta Brunson",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "internetComedy_1",
    "name": "Zach King",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "internetComedy_2",
    "name": "Julie Nolke",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "internetComedy_3",
    "name": "CalebCity",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Lifestyle & community"
}, {
  "id": "radio",
  "name": "Podcast celebrity crowd",
  "short": "Podcasts",
  "members": [{
    "id": "dragan",
    "name": "Conan O’Brien",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "radio_1",
    "name": "Alex Cooper",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "radio_2",
    "name": "Dax Shepard",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "jelena",
    "name": "Nicole Byer",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }],
  "powerBase": "Lifestyle & community"
}, {
  "id": "politics",
  "name": "Political-celebrity crowd",
  "short": "Advocacy",
  "members": [{
    "id": "politics_0",
    "name": "Maya Grant",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": true
  }, {
    "id": "politics_1",
    "name": "Evan Cole",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": true
  }, {
    "id": "politics_2",
    "name": "Nadia Pierce",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": true
  }, {
    "id": "politics_3",
    "name": "Oliver Reedley",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": true
  }],
  "powerBase": "Lifestyle & community"
}, {
  "id": "philanthropy",
  "name": "Philanthropy/activist crowd",
  "short": "Philanthropy",
  "members": [{
    "id": "philanthropy_0",
    "name": "Dolly Parkes",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": true
  }, {
    "id": "philanthropy_1",
    "name": "Malik Green",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": true
  }, {
    "id": "philanthropy_2",
    "name": "Elena Brooks",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": true
  }, {
    "id": "philanthropy_3",
    "name": "Daniel Chen",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": true
  }],
  "powerBase": "Lifestyle & community"
}, {
  "id": "spiritual",
  "name": "Spiritual/new-age celebrity crowd",
  "short": "Spirituality",
  "members": [{
    "id": "spiritual_0",
    "name": "Luna Sage",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": true
  }, {
    "id": "spiritual_1",
    "name": "Amir Wells",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": true
  }, {
    "id": "spiritual_2",
    "name": "Nina Sol",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": true
  }, {
    "id": "spiritual_3",
    "name": "Finn Rivers",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": true
  }],
  "powerBase": "Culture & connections"
}, {
  "id": "agency",
  "name": "Industry insiders’ circle",
  "short": "Insiders",
  "members": [{
    "id": "agency_0",
    "name": "Bryan Lourd",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "agency_1",
    "name": "Desiree Perez",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false
  }, {
    "id": "aleks",
    "name": "Ari Emanuel",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false
  }, {
    "id": "agency_3",
    "name": "Karla Welch",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false
  }],
  "powerBase": "Culture & connections"
}, {
  "id": "reality",
  "name": "The K-Suite",
  "short": "The K-Suite",
  "sourceId": "G01-A01",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_kyliejenner",
    "name": "Kylie Jenner",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_kendalljenner",
    "name": "Kendall Jenner",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_haileybieber",
    "name": "Hailey Bieber",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "reality_0",
    "name": "Kim Kardashian",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_khlokardashian",
    "name": "Khloé Kardashian",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Kendall Jenner"
}, {
  "id": "royalty",
  "name": "The Guest List",
  "short": "The Guest List",
  "sourceId": "G01-B03",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_kylerichards",
    "name": "Kyle Richards",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "reality_2",
    "name": "Kris Jenner",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_parishilton",
    "name": "Paris Hilton",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "royalty_0",
    "name": "Oprah Winfrey",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_gayleking",
    "name": "Gayle King",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Kris Jenner"
}, {
  "id": "modelsBirthday",
  "name": "Runway Reservations",
  "short": "Runway Reservations",
  "sourceId": "G01-A11",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_rosala",
    "name": "Rosalía",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_kendalljenner",
    "name": "Kendall Jenner",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_kyliejenner",
    "name": "Kylie Jenner",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_gigihadid",
    "name": "Gigi Hadid",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_hunterschafer",
    "name": "Hunter Schafer",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Kendall Jenner"
}, {
  "id": "tabloid",
  "name": "Table for Trouble",
  "short": "Table for Trouble",
  "sourceId": "G01-E",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_kanyewest",
    "name": "Kanye West",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "reality_0",
    "name": "Kim Kardashian",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_petedavidson",
    "name": "Pete Davidson",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_timothechalamet",
    "name": "Timothée Chalamet",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Kanye West"
}, {
  "id": "prestigeActors",
  "name": "Big Little Cliques",
  "short": "Big Little Cliques",
  "sourceId": "G02-A",
  "powerBase": "Social circles",
  "members": [{
    "id": "retail_3",
    "name": "Reese Witherspoon",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_nicolekidman",
    "name": "Nicole Kidman",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_mariskahargitay",
    "name": "Mariska Hargitay",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_islafisher",
    "name": "Isla Fisher",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Reese Witherspoon"
}, {
  "id": "aeg",
  "name": "After Hours",
  "short": "After Hours",
  "sourceId": "G01-A09",
  "powerBase": "Social circles",
  "members": [{
    "id": "aeg_4",
    "name": "Charli xcx",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_billieeilish",
    "name": "Billie Eilish",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_lorde",
    "name": "Lorde",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "spotify_1",
    "name": "Addison Rae",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Billie Eilish"
}, {
  "id": "retail",
  "name": "That’s the Guest List",
  "short": "That’s the Guest List",
  "sourceId": "G01-B05",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_parishilton",
    "name": "Paris Hilton",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "nenad",
    "name": "Jessica Alba",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_sofavergara",
    "name": "Sofía Vergara",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_snoopdogg",
    "name": "Snoop Dogg",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_anyataylorjoy",
    "name": "Anya Taylor-Joy",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Jessica Alba"
}, {
  "id": "mainstream",
  "name": "Friends & Favours",
  "short": "Friends & Favours",
  "sourceId": "G03",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_amyschumer",
    "name": "Amy Schumer",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_courteneycox",
    "name": "Courteney Cox",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "mainstream_1",
    "name": "Jennifer Aniston",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_jimmyfallon",
    "name": "Jimmy Fallon",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_jimmykimmel",
    "name": "Jimmy Kimmel",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_seanhayes",
    "name": "Sean Hayes",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Jennifer Aniston"
}, {
  "id": "police",
  "name": "Posh Company",
  "short": "Posh Company",
  "sourceId": "G04",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_davidbeckham",
    "name": "David Beckham",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_melb",
    "name": "Mel B",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_penlopecruz",
    "name": "Penélope Cruz",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_salmahayek",
    "name": "Salma Hayek",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "petrov",
    "name": "Tom Cruise",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_victoriabeckham",
    "name": "Victoria Beckham",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_zoesaldaa",
    "name": "Zoe Saldaña",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Salma Hayek"
}, {
  "id": "wellnessFriends",
  "name": "Off the Record",
  "short": "Off the Record",
  "sourceId": "G02-B",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_adele",
    "name": "Adele",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_jenniferlawrence",
    "name": "Jennifer Lawrence",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_nicolerichie",
    "name": "Nicole Richie",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_camerondiaz",
    "name": "Cameron Diaz",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_drewbarrymore",
    "name": "Drew Barrymore",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "wellness_0",
    "name": "Gwyneth Paltrow",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Cameron Diaz"
}, {
  "id": "legacy",
  "name": "Destiny’s Boardroom",
  "short": "Destiny’s Boardroom",
  "sourceId": "G20",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_beyonc",
    "name": "Beyoncé",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_kellyrowland",
    "name": "Kelly Rowland",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_michellewilliams",
    "name": "Michelle Williams",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Beyoncé"
}, {
  "id": "hollywood",
  "name": "The Yacht Club",
  "short": "The Yacht Club",
  "sourceId": "G23",
  "powerBase": "Social circles",
  "members": [{
    "id": "hollywood_0",
    "name": "Leonardo DiCaprio",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_tobeymaguire",
    "name": "Tobey Maguire",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_vittoriaceretti",
    "name": "Vittoria Ceretti",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Leonardo DiCaprio"
}, {
  "id": "encoreGuests",
  "name": "Encore Guests",
  "short": "Encore Guests",
  "sourceId": "G01-A10",
  "powerBase": "Social circles",
  "members": [{
    "id": "aeg_4",
    "name": "Charli xcx",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_rosala",
    "name": "Rosalía",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_anyataylorjoy",
    "name": "Anya Taylor-Joy",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_glenpowell",
    "name": "Glen Powell",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Glen Powell"
}, {
  "id": "families",
  "name": "Holiday Privilege",
  "short": "Holiday Privilege",
  "sourceId": "G01-B01",
  "powerBase": "Social circles",
  "members": [{
    "id": "families_1",
    "name": "Dakota Johnson",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_katehudson",
    "name": "Kate Hudson",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_sofavergara",
    "name": "Sofía Vergara",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_tombrady",
    "name": "Tom Brady",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_demimoore",
    "name": "Demi Moore",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Kate Hudson"
}, {
  "id": "students",
  "name": "The Friendship Department",
  "short": "The Friendship Department",
  "sourceId": "G01-C",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_ashleyavignone",
    "name": "Ashley Avignone",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_gigihadid",
    "name": "Gigi Hadid",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "boris",
    "name": "Sabrina Carpenter",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "alumni_1",
    "name": "Selena Gomez",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "nikoleta",
    "name": "Taylor Swift",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Taylor Swift"
}, {
  "id": "taste",
  "name": "Everybody’s Favourite",
  "short": "Everybody’s Favourite",
  "sourceId": "G01-D",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_bradleycooper",
    "name": "Bradley Cooper",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_christianhogue",
    "name": "Christian Hogue",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_gigihadid",
    "name": "Gigi Hadid",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_pedropascal",
    "name": "Pedro Pascal",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_sarahpaulson",
    "name": "Sarah Paulson",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Pedro Pascal"
}, {
  "id": "genZ",
  "name": "Growing Pains",
  "short": "Growing Pains",
  "sourceId": "G01-A07",
  "powerBase": "Social circles",
  "members": [{
    "id": "students_3",
    "name": "Olivia Rodrigo",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_tatemcrae",
    "name": "Tate McRae",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_thekidlaroi",
    "name": "The Kid LAROI",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_glenpowell",
    "name": "Glen Powell",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Glen Powell"
}, {
  "id": "masquerade",
  "name": "Face Card Club",
  "short": "Face Card Club",
  "sourceId": "G01-A14",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_dojacat",
    "name": "Doja Cat",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_haileybieber",
    "name": "Hailey Bieber",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_normani",
    "name": "Normani",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_winnieharlow",
    "name": "Winnie Harlow",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Hailey Bieber"
}, {
  "id": "couples",
  "name": "Maximum Publicity",
  "short": "Maximum Publicity",
  "sourceId": "G21",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_blakelively",
    "name": "Blake Lively",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "mainstream_2",
    "name": "Hugh Jackman",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "mila",
    "name": "Ryan Reynolds",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Hugh Jackman"
}, {
  "id": "birthdayBardi",
  "name": "Birthday Business",
  "short": "Birthday Business",
  "sourceId": "G01-A16",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_cardib",
    "name": "Cardi B",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_offset",
    "name": "Offset",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_quavo",
    "name": "Quavo",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_snoopdogg",
    "name": "Snoop Dogg",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_lizzo",
    "name": "Lizzo",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Lizzo"
}, {
  "id": "popBoys",
  "name": "Bieber & Beyond",
  "short": "Bieber & Beyond",
  "sourceId": "G01-A02",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_kendalljenner",
    "name": "Kendall Jenner",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_haileybieber",
    "name": "Hailey Bieber",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "popBoys_1",
    "name": "Justin Bieber",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_justineskye",
    "name": "Justine Skye",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_loriharvey",
    "name": "Lori Harvey",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Kendall Jenner"
}, {
  "id": "youngHollywood",
  "name": "Leading Lads",
  "short": "Leading Lads",
  "sourceId": "G05",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_andrewgarfield",
    "name": "Andrew Garfield",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_charliecox",
    "name": "Charlie Cox",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_eddieredmayne",
    "name": "Eddie Redmayne",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_jamiedornan",
    "name": "Jamie Dornan",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "luxury_2",
    "name": "Robert Pattinson",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Robert Pattinson"
}, {
  "id": "parents",
  "name": "Double Date",
  "short": "Double Date",
  "sourceId": "G09",
  "powerBase": "Social circles",
  "members": [{
    "id": "viktor",
    "name": "Chris Hemsworth",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_elsapataky",
    "name": "Elsa Pataky",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_emilyblunt",
    "name": "Emily Blunt",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_johnkrasinski",
    "name": "John Krasinski",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_mattdamon",
    "name": "Matt Damon",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Matt Damon"
}, {
  "id": "rosaliaGuests",
  "name": "The Motomamis",
  "short": "The Motomamis",
  "sourceId": "G01-A12",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_rosala",
    "name": "Rosalía",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_anyataylorjoy",
    "name": "Anya Taylor-Joy",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_camilacabello",
    "name": "Camila Cabello",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_willowsmith",
    "name": "Willow Smith",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_irinashayk",
    "name": "Irina Shayk",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Rosalía"
}, {
  "id": "hotGirlGuests",
  "name": "Plus-One Energy",
  "short": "Plus-One Energy",
  "sourceId": "G01-A18",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_cardib",
    "name": "Cardi B",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_megantheestallion",
    "name": "Megan Thee Stallion",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_normani",
    "name": "Normani",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_winnieharlow",
    "name": "Winnie Harlow",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_ellamai",
    "name": "Ella Mai",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Megan Thee Stallion"
}, {
  "id": "royalGuests",
  "name": "Royal Adjacent",
  "short": "Royal Adjacent",
  "sourceId": "G01-B02",
  "powerBase": "Social circles",
  "members": [{
    "id": "nenad",
    "name": "Jessica Alba",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "latin_3",
    "name": "Becky G",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_meghanmarkle",
    "name": "Meghan Markle",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_abigailspencer",
    "name": "Abigail Spencer",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Jessica Alba"
}, {
  "id": "vacationFriends",
  "name": "Booked & Beachy",
  "short": "Booked & Beachy",
  "sourceId": "G01-A06",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_ninadobrev",
    "name": "Nina Dobrev",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_zacefron",
    "name": "Zac Efron",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_glenpowell",
    "name": "Glen Powell",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_alixearle",
    "name": "Alix Earle",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Glen Powell"
}, {
  "id": "lgbtq",
  "name": "Hot Girl Committee",
  "short": "Hot Girl Committee",
  "sourceId": "G01-A13",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_megantheestallion",
    "name": "Megan Thee Stallion",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_janellemone",
    "name": "Janelle Monáe",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_glorilla",
    "name": "GloRilla",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_johnboyega",
    "name": "John Boyega",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Megan Thee Stallion"
}, {
  "id": "court",
  "name": "Family Business",
  "short": "Family Business",
  "sourceId": "G24",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_sidrasmith",
    "name": "Sidra Smith",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_tarajiphenson",
    "name": "Taraji P. Henson",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_tashasmith",
    "name": "Tasha Smith",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_tylerperry",
    "name": "Tyler Perry",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Taraji P. Henson"
}, {
  "id": "underground",
  "name": "Brat Pack",
  "short": "Brat Pack",
  "sourceId": "G01-A04",
  "powerBase": "Social circles",
  "members": [{
    "id": "aeg_4",
    "name": "Charli xcx",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_georgedaniel",
    "name": "George Daniel",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_troyesivan",
    "name": "Troye Sivan",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_alexconsani",
    "name": "Alex Consani",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Charli xcx"
}, {
  "id": "badCompany",
  "name": "Bad Company",
  "short": "Bad Company",
  "sourceId": "G01-A03",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_billieeilish",
    "name": "Billie Eilish",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_quenlinblackwell",
    "name": "Quenlin Blackwell",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_odessaazion",
    "name": "Odessa A’zion",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "spotify_1",
    "name": "Addison Rae",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_lilnasx",
    "name": "Lil Nas X",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Billie Eilish"
}, {
  "id": "rnb",
  "name": "Good as Guests",
  "short": "Good as Guests",
  "sourceId": "G01-A08",
  "powerBase": "Social circles",
  "members": [{
    "id": "rnb_0",
    "name": "SZA",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_lizzo",
    "name": "Lizzo",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_kaytranada",
    "name": "KAYTRANADA",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_justineskye",
    "name": "Justine Skye",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_kehlani",
    "name": "Kehlani",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Lizzo"
}, {
  "id": "sadBoys",
  "name": "Soft Launch",
  "short": "Soft Launch",
  "sourceId": "G06",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_andrewscott",
    "name": "Andrew Scott",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_daisyedgarjones",
    "name": "Daisy Edgar-Jones",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_jessiebuckley",
    "name": "Jessie Buckley",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_joshoconnor",
    "name": "Josh O’Connor",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_paulmescal",
    "name": "Paul Mescal",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Andrew Scott"
}, {
  "id": "indie",
  "name": "The Feeling Department",
  "short": "The Feeling Department",
  "sourceId": "G12",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_chappellroan",
    "name": "Chappell Roan",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_julienbaker",
    "name": "Julien Baker",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_katiegavin",
    "name": "Katie Gavin",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_lucydacus",
    "name": "Lucy Dacus",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "indie_0",
    "name": "Phoebe Bridgers",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Lucy Dacus"
}, {
  "id": "comedyFriends",
  "name": "Best Men",
  "short": "Best Men",
  "sourceId": "G17",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_benstiller",
    "name": "Ben Stiller",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_justintheroux",
    "name": "Justin Theroux",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_nicolebrydonbloom",
    "name": "Nicole Brydon Bloom",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_paulrudd",
    "name": "Paul Rudd",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Ben Stiller"
}, {
  "id": "luxury",
  "name": "Front Row Behaviour",
  "short": "Front Row Behaviour",
  "sourceId": "G01-A05",
  "powerBase": "Social circles",
  "members": [{
    "id": "aeg_4",
    "name": "Charli xcx",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_juliafox",
    "name": "Julia Fox",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_emilyratajkowski",
    "name": "Emily Ratajkowski",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_ameliadimoldenberg",
    "name": "Amelia Dimoldenberg",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Charli xcx"
}, {
  "id": "closeFriends",
  "name": "Close Friends Only",
  "short": "Close Friends Only",
  "sourceId": "G01-A15",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_loriharvey",
    "name": "Lori Harvey",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_normani",
    "name": "Normani",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_jordynwoods",
    "name": "Jordyn Woods",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_winnieharlow",
    "name": "Winnie Harlow",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Normani"
}, {
  "id": "bardiFriends",
  "name": "Bardi of Directors",
  "short": "Bardi of Directors",
  "sourceId": "G01-A17",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_cardib",
    "name": "Cardi B",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_teyanataylor",
    "name": "Teyana Taylor",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_karruechetran",
    "name": "Karrueche Tran",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_latto",
    "name": "Latto",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_sevynstreeter",
    "name": "Sevyn Streeter",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Cardi B"
}, {
  "id": "duaFriends",
  "name": "Out of Office",
  "short": "Out of Office",
  "sourceId": "G07",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_callumturner",
    "name": "Callum Turner",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "slobodan",
    "name": "Dua Lipa",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_rinalipa",
    "name": "Rina Lipa",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_simonportejacquemus",
    "name": "Simon Porte Jacquemus",
    "bodyType": 0,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Dua Lipa"
}, {
  "id": "screenFriends",
  "name": "Pretty Little Circle",
  "short": "Pretty Little Circle",
  "sourceId": "G10",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_ashleybenson",
    "name": "Ashley Benson",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_emmaroberts",
    "name": "Emma Roberts",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_kristenstewart",
    "name": "Kristen Stewart",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_shaymitchell",
    "name": "Shay Mitchell",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_troianbellisario",
    "name": "Troian Bellisario",
    "bodyType": 1,
    "skinTone": 0,
    "fictional": false,
    "recordingArtist": false
  }],
  "leaderName": "Ashley Benson"
}, {
  "id": "girlsNight",
  "name": "Girls’ Night In",
  "short": "Girls’ Night In",
  "sourceId": "G08",
  "powerBase": "Social circles",
  "members": [{
    "id": "social_chlebailey",
    "name": "Chlöe Bailey",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_jt",
    "name": "JT",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_leomieanderson",
    "name": "Leomie Anderson",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": false
  }, {
    "id": "social_saweetie",
    "name": "Saweetie",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_yungmiami",
    "name": "Yung Miami",
    "bodyType": 1,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Chlöe Bailey"
}, {
  "id": "rapCollaborators",
  "name": "Certified Plus-Ones",
  "short": "Certified Plus-Ones",
  "sourceId": "R01",
  "powerBase": "Rap circles",
  "members": [{
    "id": "social_drake",
    "name": "Drake",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_travisscott",
    "name": "Travis Scott",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_21savage",
    "name": "21 Savage",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_dontoliver",
    "name": "Don Toliver",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_future",
    "name": "Future",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_youngthug",
    "name": "Young Thug",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_lilbaby",
    "name": "Lil Baby",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Drake"
}, {
  "id": "web",
  "name": "The Other Side",
  "short": "The Other Side",
  "sourceId": "R03",
  "powerBase": "Rap circles",
  "members": [{
    "id": "toma",
    "name": "Kendrick Lamar",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_schoolboyq",
    "name": "ScHoolboy Q",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_absoul",
    "name": "Ab-Soul",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_babykeem",
    "name": "Baby Keem",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Kendrick Lamar"
}, {
  "id": "otf",
  "name": "Family Plan",
  "short": "Family Plan",
  "sourceId": "R06",
  "powerBase": "Rap circles",
  "members": [{
    "id": "social_lildurk",
    "name": "Lil Durk",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_doodielo",
    "name": "Doodie Lo",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_booka600",
    "name": "Booka600",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_chiefwuk",
    "name": "Chief Wuk",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Lil Durk"
}, {
  "id": "regionalRap",
  "name": "Dream On",
  "short": "Dream On",
  "sourceId": "R08",
  "powerBase": "Rap circles",
  "members": [{
    "id": "social_jcole",
    "name": "J. Cole",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "regionalRap_0",
    "name": "JID",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_bas",
    "name": "Bas",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_cozz",
    "name": "Cozz",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_lute",
    "name": "Lute",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_omen",
    "name": "Omen",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "J. Cole"
}, {
  "id": "opium",
  "name": "Vampire Office Hours",
  "short": "Vampire Office Hours",
  "sourceId": "R10",
  "powerBase": "Rap circles",
  "members": [{
    "id": "social_playboicarti",
    "name": "Playboi Carti",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_kencarson",
    "name": "Ken Carson",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }, {
    "id": "social_destroylonely",
    "name": "Destroy Lonely",
    "bodyType": 0,
    "skinTone": 1,
    "fictional": false,
    "recordingArtist": true
  }],
  "leaderName": "Playboi Carti"
}];
},"industry-audiences.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.audienceRoster = void 0;
// Five legitimacy-only audiences. Stable IDs preserve campaign progress.
const audienceRoster = exports.audienceRoster = {
  "groups": [{
    "id": "public",
    "name": "International Audience",
    "short": "International",
    "powerBase": "The Audience",
    "audience": true,
    "category": "Public",
    "district": "university",
    "side": "neutral",
    "people": 0,
    "income": 0,
    "base": 0,
    "leader": null,
    "description": "Respond to universal appeal, crossover sound and global exposure.",
    "movement": {
      "ideology": 38,
      "legitimacy": 27,
      "financial": 18
    },
    "regime": {
      "ideology": 45,
      "legitimacy": 45,
      "financial": 45
    },
    "fear": 35,
    "enthusiasm": 55,
    "x": 140,
    "y": 160,
    "icon": "♥"
  }, {
    "id": "coreFans",
    "name": "Stans",
    "short": "Stans",
    "powerBase": "The Audience",
    "audience": true,
    "category": "Public",
    "district": "oldtown",
    "side": "neutral",
    "people": 0,
    "income": 0,
    "base": 0,
    "leader": null,
    "description": "Respond to artist identity, emotional attachment, lore and opportunities to defend and support their favourite artist.",
    "movement": {
      "ideology": 38,
      "legitimacy": 42,
      "financial": 18
    },
    "regime": {
      "ideology": 45,
      "legitimacy": 45,
      "financial": 45
    },
    "fear": 35,
    "enthusiasm": 55,
    "x": 390,
    "y": 160,
    "icon": "♥"
  }, {
    "id": "enthusiasts",
    "name": "Critics",
    "short": "Critics",
    "powerBase": "The Audience",
    "audience": true,
    "category": "Public",
    "district": "riverside",
    "side": "neutral",
    "people": 0,
    "income": 0,
    "base": 0,
    "leader": null,
    "description": "Respond to craft, originality, cohesion and artistic ambition.",
    "movement": {
      "ideology": 38,
      "legitimacy": 30,
      "financial": 18
    },
    "regime": {
      "ideology": 45,
      "legitimacy": 45,
      "financial": 45
    },
    "fear": 35,
    "enthusiasm": 55,
    "x": 640,
    "y": 160,
    "icon": "♥"
  }, {
    "id": "trendFollowers",
    "name": "Youth Audience",
    "short": "Youth",
    "powerBase": "The Audience",
    "audience": true,
    "category": "Public",
    "district": "civic",
    "side": "neutral",
    "people": 0,
    "income": 0,
    "base": 0,
    "leader": null,
    "description": "Respond to trends, social media presence, relatability and energy.",
    "movement": {
      "ideology": 38,
      "legitimacy": 22,
      "financial": 18
    },
    "regime": {
      "ideology": 45,
      "legitimacy": 45,
      "financial": 45
    },
    "fear": 35,
    "enthusiasm": 55,
    "x": 140,
    "y": 350,
    "icon": "♥"
  }, {
    "id": "liveAudience",
    "name": "Alternative Audience",
    "short": "Alternative",
    "powerBase": "The Audience",
    "audience": true,
    "category": "Public",
    "district": "university",
    "side": "neutral",
    "people": 0,
    "income": 0,
    "base": 0,
    "leader": null,
    "description": "Respond to uniqueness, authenticity and experimentation.",
    "movement": {
      "ideology": 38,
      "legitimacy": 32,
      "financial": 18
    },
    "regime": {
      "ideology": 45,
      "legitimacy": 45,
      "financial": 45
    },
    "fear": 35,
    "enthusiasm": 55,
    "x": 390,
    "y": 350,
    "icon": "♥"
  }],
  "characters": [{
    "id": "vera",
    "name": "Miss Worldwide",
    "group": "public",
    "side": "neutral",
    "role": "Audience voice",
    "bio": "Audience voice in International Audience.",
    "portrait": 25,
    "portraitKey": "circle_vera",
    "skills": ["Organization"],
    "qualities": [],
    "profile": 56,
    "influence": 50,
    "status": "available",
    "until": 0,
    "location": "public",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 1,
    "skinTone": 1
  }, {
    "id": "stefan",
    "name": "DJ Jet Lag",
    "group": "public",
    "side": "regime",
    "role": "Audience voice",
    "bio": "Audience voice in International Audience.",
    "portrait": 26,
    "portraitKey": "circle_stefan",
    "skills": ["Negotiation"],
    "qualities": [],
    "profile": 64,
    "influence": 55,
    "status": "available",
    "until": 0,
    "location": "public",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 0,
    "skinTone": 0
  }, {
    "id": "nadja",
    "name": "Passport Papi",
    "group": "public",
    "side": "movement",
    "role": "Audience voice",
    "bio": "Audience voice in International Audience.",
    "portrait": 27,
    "portraitKey": "circle_nadja",
    "skills": ["Public Speaking"],
    "qualities": [],
    "profile": 72,
    "influence": 60,
    "status": "available",
    "until": 0,
    "location": "public",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 1,
    "skinTone": 1
  }, {
    "id": "coreFansVoice",
    "name": "Captain Fancam",
    "group": "coreFans",
    "side": "neutral",
    "role": "Audience voice",
    "bio": "Audience voice in Stans.",
    "portrait": 12,
    "portraitKey": "circle_coreFansVoice",
    "skills": ["Fundraising"],
    "qualities": [],
    "profile": 40,
    "influence": 45,
    "status": "available",
    "until": 0,
    "location": "coreFans",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 0,
    "skinTone": 0
  }, {
    "id": "coreFansMember",
    "name": "Sir Streams-a-Lot",
    "group": "coreFans",
    "side": "regime",
    "role": "Audience voice",
    "bio": "Audience voice in Stans.",
    "portrait": 13,
    "portraitKey": "circle_coreFansMember",
    "skills": ["Technology"],
    "qualities": [],
    "profile": 48,
    "influence": 50,
    "status": "available",
    "until": 0,
    "location": "coreFans",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 0,
    "skinTone": 1
  }, {
    "id": "coreFansSupporter",
    "name": "Delulu Supreme",
    "group": "coreFans",
    "side": "movement",
    "role": "Audience voice",
    "bio": "Audience voice in Stans.",
    "portrait": 14,
    "portraitKey": "circle_coreFansSupporter",
    "skills": ["Writing"],
    "qualities": [],
    "profile": 56,
    "influence": 55,
    "status": "available",
    "until": 0,
    "location": "coreFans",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 1,
    "skinTone": 0
  }, {
    "id": "enthusiastsVoice",
    "name": "Count Nitpick",
    "group": "enthusiasts",
    "side": "neutral",
    "role": "Audience voice",
    "bio": "Audience voice in Critics.",
    "portrait": 15,
    "portraitKey": "circle_enthusiastsVoice",
    "skills": ["Organization"],
    "qualities": [],
    "profile": 64,
    "influence": 60,
    "status": "available",
    "until": 0,
    "location": "enthusiasts",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 0,
    "skinTone": 1
  }, {
    "id": "enthusiastsMember",
    "name": "Madame Side-Eye",
    "group": "enthusiasts",
    "side": "regime",
    "role": "Audience voice",
    "bio": "Audience voice in Critics.",
    "portrait": 16,
    "portraitKey": "circle_enthusiastsMember",
    "skills": ["Negotiation"],
    "qualities": [],
    "profile": 72,
    "influence": 45,
    "status": "available",
    "until": 0,
    "location": "enthusiasts",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 1,
    "skinTone": 0
  }, {
    "id": "enthusiastsSupporter",
    "name": "Professor Skip",
    "group": "enthusiasts",
    "side": "movement",
    "role": "Audience voice",
    "bio": "Audience voice in Critics.",
    "portrait": 17,
    "portraitKey": "circle_enthusiastsSupporter",
    "skills": ["Public Speaking"],
    "qualities": [],
    "profile": 40,
    "influence": 50,
    "status": "available",
    "until": 0,
    "location": "enthusiasts",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 0,
    "skinTone": 1
  }, {
    "id": "trendFollowersVoice",
    "name": "Miss Brainrot",
    "group": "trendFollowers",
    "side": "neutral",
    "role": "Audience voice",
    "bio": "Audience voice in Youth Audience.",
    "portrait": 18,
    "portraitKey": "circle_trendFollowersVoice",
    "skills": ["Fundraising"],
    "qualities": [],
    "profile": 48,
    "influence": 55,
    "status": "available",
    "until": 0,
    "location": "trendFollowers",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 1,
    "skinTone": 0
  }, {
    "id": "trendFollowersMember",
    "name": "Lord Scroll",
    "group": "trendFollowers",
    "side": "regime",
    "role": "Audience voice",
    "bio": "Audience voice in Youth Audience.",
    "portrait": 19,
    "portraitKey": "circle_trendFollowersMember",
    "skills": ["Technology"],
    "qualities": [],
    "profile": 56,
    "influence": 60,
    "status": "available",
    "until": 0,
    "location": "trendFollowers",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 0,
    "skinTone": 1
  }, {
    "id": "trendFollowersSupporter",
    "name": "Lil Chaos",
    "group": "trendFollowers",
    "side": "movement",
    "role": "Audience voice",
    "bio": "Audience voice in Youth Audience.",
    "portrait": 20,
    "portraitKey": "circle_trendFollowersSupporter",
    "skills": ["Writing"],
    "qualities": [],
    "profile": 64,
    "influence": 45,
    "status": "available",
    "until": 0,
    "location": "trendFollowers",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 1,
    "skinTone": 0
  }, {
    "id": "liveAudienceVoice",
    "name": "Vinyl Goblin",
    "group": "liveAudience",
    "side": "neutral",
    "role": "Audience voice",
    "bio": "Audience voice in Alternative Audience.",
    "portrait": 21,
    "portraitKey": "circle_liveAudienceVoice",
    "skills": ["Organization"],
    "qualities": [],
    "profile": 72,
    "influence": 50,
    "status": "available",
    "until": 0,
    "location": "liveAudience",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 0,
    "skinTone": 1
  }, {
    "id": "liveAudienceMember",
    "name": "Disco Moth",
    "group": "liveAudience",
    "side": "regime",
    "role": "Audience voice",
    "bio": "Audience voice in Alternative Audience.",
    "portrait": 22,
    "portraitKey": "circle_liveAudienceMember",
    "skills": ["Negotiation"],
    "qualities": [],
    "profile": 40,
    "influence": 55,
    "status": "available",
    "until": 0,
    "location": "liveAudience",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 1,
    "skinTone": 0
  }, {
    "id": "liveAudienceSupporter",
    "name": "DJ Obscure",
    "group": "liveAudience",
    "side": "movement",
    "role": "Audience voice",
    "bio": "Audience voice in Alternative Audience.",
    "portrait": 23,
    "portraitKey": "circle_liveAudienceSupporter",
    "skills": ["Public Speaking"],
    "qualities": [],
    "profile": 48,
    "influence": 60,
    "status": "available",
    "until": 0,
    "location": "liveAudience",
    "fear": 25,
    "enthusiasm": 70,
    "bodyType": 0,
    "skinTone": 1
  }]
};
},"balance.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.ANNUAL_BALANCE = void 0;
exports.applyAnnualBalance = applyAnnualBalance;
exports.startingSkills = startingSkills;
// Modest tuning for the annual Popstar campaign only; not original AFMP formulas.
const ANNUAL_BALANCE = exports.ANNUAL_BALANCE = {
  baseChance: 35,
  competencyBonus: 15,
  costMultiplier: 1.1,
  personnelMultiplier: .85,
  regimePersonnelShare: .25,
  regimeMaxAssignments: 3
};
function startingSkills(c, index) {
  const specialists = {
    nikoleta: ['Negotiation', 'Training'],
    lara: ['Technology'],
    aleks: ['Fundraising'],
    mirna: ['Public Speaking'],
    petrov: ['Crisis Management', 'Organization']
  };
  return specialists[c.id] || c.skills.slice(index % Math.max(1, c.skills.length), index % Math.max(1, c.skills.length) + 1);
}
function applyAnnualBalance(s, groups, characters) {
  if (!s.annual) return;
  if (!s.annualSkillBalance) {
    for (const c of s.characters) {
      const initial = characters.find(x => x.id === c.id);
      if (!initial) continue;
      const learned = [...(c.learnedCompetencies || []).map(x => x.competency), ...s.log.filter(e => e.type === 'training' && e.character === c.id).map(e => e.competency)];
      c.skills = [...new Set([...initial.skills, ...c.skills.filter(skill => learned.includes(skill))])];
    }
    s.annualSkillBalance = 1;
  }
  if (!s.annualPersonnelBalance) {
    const total = side => s.groups.filter(g => g.side === side).reduce((n, g) => n + (groups.find(x => x.id === g.id)?.people ?? g.people), 0);
    // Let existing reservations finish before shrinking their shared pool.
    if (s.actions.reduce((n, a) => n + a.people, 0) > total('movement') || (s.regimeActions || []).reduce((n, a) => n + a.people, 0) > total('regime')) return;
    for (const g of s.groups) {
      const initial = groups.find(x => x.id === g.id);
      if (initial) g.people = initial.people;
    }
    s.annualPersonnelBalance = 1;
  }
}
},"simulation.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.STYLES = exports.REGIME_ACTIONS = exports.POLICIES = exports.IDEOLOGY_TACTICS = void 0;
exports.automaticPolicy = automaticPolicy;
exports.dispatchEffects = dispatchEffects;
exports.economicWeek = economicWeek;
exports.electionEstimate = electionEstimate;
exports.extraForecast = extraForecast;
exports.initializeSystems = initializeSystems;
exports.leadershipDynamics = leadershipDynamics;
exports.legalRisk = legalRisk;
exports.note = note;
exports.persuasionDays = persuasionDays;
exports.planRegime = planRegime;
exports.policyAlignment = policyAlignment;
exports.preparePolicyRequest = preparePolicyRequest;
exports.recruitPerson = recruitPerson;
exports.resolveElection = resolveElection;
exports.resolveRegime = resolveRegime;
exports.resolveViolence = resolveViolence;
exports.setImportantPolicy = setImportantPolicy;
exports.setManifesto = setManifesto;
exports.shiftPolicy = shiftPolicy;
exports.tickSystems = tickSystems;
exports.updateIdeology = updateIdeology;
exports.violenceRisk = violenceRisk;
var _audience = require("./audience.js");
var campaign = _interopRequireWildcard(require("./campaign-systems.js"));
var _balance = require("./balance.js");
var _rules = require("./rules.js");
function _interopRequireWildcard(e, t) { if ("function" == typeof WeakMap) var r = new WeakMap(), n = new WeakMap(); return (_interopRequireWildcard = function (e, t) { if (!t && e && e.__esModule) return e; var o, i, f = { __proto__: null, default: e }; if (null === e || "object" != typeof e && "function" != typeof e) return f; if (o = t ? n : r) { if (o.has(e)) return o.get(e); o.set(e, f); } for (const t in e) "default" !== t && {}.hasOwnProperty.call(e, t) && ((i = (o = Object.defineProperty) && Object.getOwnPropertyDescriptor(e, t)) && (i.get || i.set) ? o(f, t, i) : f[t] = e[t]); return f; })(e, t); }
// Documented AFMP concepts; equations, scenario assignments and event timing are reconstructed.
const STYLES = exports.STYLES = ['Autocratic', 'Oligarchic', 'Majority Rule', 'Compromise', 'Consensus'];
const POLICIES = exports.POLICIES = [['expression', 'Freedom of Expression'], ['elections', 'Elections'], ['corruption', 'Corruption'], ['strikeRights', 'Strike Rights'], ['dueProcess', 'Due Process'], ['privacy', 'Right to Privacy'], ['judicial', 'Judicial Independence'], ['borders', 'Border Controls and Immigration'], ['social', 'Social Programs'], ['trade', 'Trade']];
const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const group = (s, id) => s.groups.find(g => g.id === id),
  person = (s, id) => s.characters.find(c => c.id === id);
const change = (e, k, v) => e[k] = clamp(e[k] + v);
function note(s, type, title, detail, extra = {}) {
  s.log.push({
    id: s.nextId++,
    day: s.day,
    type,
    title,
    detail,
    ...extra
  });
}
const category = id => ({
  students: 'Academic/Professional',
  web: 'Media, Independent',
  court: 'Judicial',
  council: 'Bureaucracy',
  police: 'Police',
  radio: 'Media, State-Controlled',
  retail: 'Business',
  factory: 'Labor',
  public: 'Public'
})[id];
const preferences = side => Object.fromEntries(POLICIES.map(([id]) => [id, side === 'movement' ? 8 : side === 'regime' ? 3 : 6]));
function initializeSystems(s) {
  if (s.annual) return campaign.initialize(s);
  const first = !s.systemsVersion;
  s.alliances ??= {
    movement: {
      leader: 'nikoleta',
      style: 'Majority Rule',
      manifesto: preferences('movement'),
      security: Math.round(s.security / 10),
      efficiency: 3,
      violenceUnwillingness: 9
    },
    regime: {
      leader: 'mayor',
      style: 'Oligarchic',
      manifesto: preferences('regime'),
      security: 5,
      efficiency: 5,
      violenceUnwillingness: 5
    }
  };
  s.statusQuo ??= preferences('regime');
  s.importantPolicies ??= ['corruption', 'expression'];
  s.regimeFunds ??= 180;
  s.regimeActions ??= [];
  s.intelligence ??= {};
  s.elections ??= [];
  s.policyRequests ??= [];
  s.lastRegimePlan ??= -7;
  s.casualties ??= 0;
  s.checkpointsUntil ??= 0;
  s.censorshipUntil ??= 0;
  s.facilities ??= s.groups.filter(g => g.id !== 'public').map(g => ({
    id: g.id,
    name: g.name + ' headquarters',
    group: g.id,
    district: g.district,
    condition: 100,
    disruptedUntil: 0,
    protectedUntil: 0
  }));
  s.foreign ??= [{
    id: 'international',
    name: s.scenario === 'lovelace' ? 'Overseas distributors' : 'International civic organizations',
    support: 35,
    aid: 0,
    sanctions: false
  }];
  for (const g of s.groups) {
    g.category ??= category(g.id);
    g.preferences ??= preferences(g.side);
    g.keyPolicies ??= ['corruption'];
    g.wellbeing ??= s.districts.find(d => d.id === g.district).wellbeing;
    g.wealth ??= g.income * 4;
    g.violenceUnwillingness ??= g.side === 'movement' ? 9 : 6;
    g.tags ??= [g.id === 'retail' || g.id === 'council' ? 'management' : g.id === 'factory' ? 'crew' : 'creative'];
    g.attitudes ??= {
      creative: 1,
      crew: 1,
      management: 0
    };
  }
  for (const [i, c] of s.characters.entries()) {
    const g = group(s, c.group);
    c.category ??= g.category;
    c.will ??= 4 + i * 3 % 6;
    c.ambition ??= 3 + i * 5 % 7;
    c.civicDuty ??= 3 + i * 2 % 7;
    c.domesticSensitivity ??= c.category === 'Police' && c.side === 'regime' ? 3 : 4 + i % 6;
    c.foreignSensitivity ??= 3 + i % 7;
    c.violenceUnwillingness ??= c.side === 'movement' ? 9 : c.category === 'Police' && c.side === 'regime' ? 4 : c.side === 'regime' ? 5 : 8;
    c.violenceIntolerance ??= 7;
    c.wealth ??= 50;
    c.preferences ??= preferences(c.side);
    c.keyPolicies ??= [POLICIES[i % POLICIES.length][0]];
    c.tags ??= [...g.tags];
    c.attitudes ??= {
      creative: 1,
      crew: 1,
      management: 0
    };
    c.movement ??= {
      ideology: 0,
      legitimacy: c.side === 'movement' ? 78 : c.side === 'neutral' ? 42 : 20,
      financial: c.side === 'movement' ? 55 : 20
    };
    c.regime ??= {
      ideology: 0,
      legitimacy: c.side === 'regime' ? 78 : c.side === 'neutral' ? 42 : 20,
      financial: c.side === 'regime' ? 70 : 20
    };
  }
  if (first) {
    s.systemsVersion = 1;
    updateIdeology(s);
  }
  return s;
}
function policyAlignment(e, manifesto) {
  let weighted = 0,
    total = 0;
  for (const [id] of POLICIES) {
    const w = e.keyPolicies.includes(id) ? 3 : 1;
    weighted += Math.abs(e.preferences[id] - manifesto[id]) * w;
    total += w;
  }
  return clamp(Math.round(80 - weighted / total * 15));
}
function updateIdeology(s) {
  if (s.annual) return;
  for (const e of [...s.groups, ...s.characters]) {
    if (e.id === 'public') continue;
    e.movement.ideology = policyAlignment(e, s.alliances.movement.manifesto);
    e.regime.ideology = policyAlignment(e, s.statusQuo);
  }
}
function setManifesto(s, id, value) {
  if (s.annual) return 'Policies have been removed from this campaign.';
  if (s.day !== 0 || s.actions.length) return 'The manifesto can only change before the campaign starts.';
  if (!POLICIES.some(p => p[0] === id) || !Number.isInteger(value) || value < 0 || value > 10) return 'Choose a policy value from 0 to 10.';
  s.alliances.movement.manifesto[id] = value;
  updateIdeology(s);
  return null;
}
function setImportantPolicy(s, id) {
  if (s.annual) return;
  if (!POLICIES.some(p => p[0] === id)) return;
  s.importantPolicies = [id, ...s.importantPolicies.filter(x => x !== id)].slice(0, 3);
}
function persuasionDays(s, c) {
  const a = s.alliances.movement,
    leader = person(s, a.leader),
    style = STYLES.indexOf(a.style);
  const gifts = (leader?.skills.includes('Negotiation') ? 1 : 0) + (leader?.qualities.includes('Charisma') ? 1 : 0) + (leader?.qualities.includes('Vision') ? 2 : 0) + (leader?.qualities.includes('Empathy') ? 1 : 0);
  return Math.max(0, 1 + style - Math.floor((s.annual ? 6 : leader?.will || 0) / 4) - gifts);
}
function legalRisk(s, id) {
  if (s.annual) return false;
  return ['protest', 'concert', 'dramatize', 'symbol', 'wear', 'press', 'newspaper', 'literature', 'picket', 'funeral'].includes(id) && s.statusQuo.expression < 4 || ['strike', 'blockade', 'occupy'].includes(id) && s.statusQuo.strikeRights < 4;
}
function extraForecast(s, c, g, t, r) {
  if (s.annual) return campaign.forecast(s, c, g, t, r);
  const d = s.districts.find(d => d.id === g.district),
    f = [];
  if (s.annual && IDEOLOGY_TACTICS.includes(t.id)) {
    const target = person(s, r.target) || g;
    if (target.id !== 'public') f.push(['Ideological agreement', Math.round((policyAlignment(target, s.alliances.movement.manifesto) - 40) / 5)]);
  }
  f.push(['Enthusiasm', Math.round((c.enthusiasm - 50) / 12)]);
  f.push(['Cultural reception', Math.round(c.tags.reduce((n, tag) => n + (g.attitudes[tag] || 0), 0) * 2)]);
  if (['community', 'charity'].includes(t.id)) f.push(['Civic duty', c.civicDuty]);
  if (['petition', 'literature', 'letter', 'newspaper'].includes(t.id)) f.push(['Literacy', Math.round((d.literacy - 75) / 5)]);
  if (t.people >= 20) f.push(['Community health', Math.round((d.health - 60) / 8)]);
  if (['press', 'newspaper', 'website', 'literature'].includes(t.id) && s.censorshipUntil > s.day) f.push(['Censorship', -15]);
  if (t.id === 'hunger') f.push(['Will', c.will]);
  if (t.id === 'infiltrate') f.push(['Inside ally', s.characters.some(x => x.group === g.id && x.side === 'movement') ? 18 : -10]);
  if (t.id === 'changeLeader') {
    const old = person(s, s.alliances.movement.leader);
    f.push(['Leadership credibility', Math.round((c.will - old.will) * 2 + (c.influence - old.influence) / 5)]);
  }
  const own = s.facilities.find(f => f.group === c.group);
  if (own?.condition < 50) f.push(['Home facility damage', -12]);
  if (r.scale === 'large') f.push(['Additional people and resources', 8]);
  return f;
}
function dispatchEffects(s, c, t) {
  const a = s.alliances.movement,
    loss = [6, 4, 2, 1, 0][STYLES.indexOf(a.style)];
  change(c, 'enthusiasm', -loss);
  if (!s.annual && c.ambition > 7 && t.risk === 0) change(c, 'enthusiasm', -1);
  if (!s.annual && c.keyPolicies.filter(id => Math.abs(c.preferences[id] - a.manifesto[id]) > 3).length > 1) change(c, 'enthusiasm', -1);
}
function recruitPerson(s, c) {
  shiftPolicy(s, c, s.annual ? null : c.keyPolicies[0], 2);
  change(c.movement, 'legitimacy', 28);
  change(c.regime, 'legitimacy', -12);
  const desired = (0, _rules.overallSupport)(c, 'movement');
  if (c.fear >= c.enthusiasm) return `${c.name} is more sympathetic, but fear prevents joining.`;
  if (desired >= 60 && desired > (0, _rules.overallSupport)(c, 'regime')) {
    c.side = 'movement';
    if (c.status === 'available' || c.status === 'sidelined') c.status = 'available';
    return `${c.name} joins personally. Their institution keeps its own allegiance.`;
  }
  return `${c.name} is more sympathetic but still has stronger ties elsewhere. Examine their support and policy preferences.`;
}
function shiftPolicy(s, e, id, amount = 2) {
  if (s.annual) return campaign.shiftBeliefs(s, e, amount);
  const wanted = s.alliances.movement.manifesto[id],
    old = e.preferences[id];
  e.preferences[id] = clamp(old + Math.sign(wanted - old) * Math.min(amount, Math.abs(wanted - old)), 0, 10);
  updateIdeology(s);
}
function electionEstimate(s) {
  if (s.annual) return [];
  return s.districts.map(d => {
    const local = s.groups.filter(g => g.district === d.id),
      avg = key => local.reduce((n, g) => n + g[key], 0) / local.length;
    const ms = local.reduce((n, g) => n + (0, _rules.overallSupport)(g, 'movement'), 0) / local.length,
      rs = local.reduce((n, g) => n + (0, _rules.overallSupport)(g, 'regime'), 0) / local.length;
    const leader = person(s, s.alliances.movement.leader);
    const culture = leader.tags.reduce((n, t) => n + (local[0]?.attitudes[t] || 0), 0);
    return {
      district: d.id,
      name: d.name,
      population: d.population,
      turnout: clamp(45 + avg('enthusiasm') * .4 - avg('fear') * .3 - d.unemployment * .2 - s.inflation + s.statusQuo.elections, 10, 95),
      share: clamp(50 + (ms - rs) * .5 + culture * 2, 5, 95)
    };
  });
}
function resolveElection(s, random) {
  if (s.annual) return;
  const rows = electionEstimate(s),
    votes = rows.reduce((n, r) => n + r.population * r.turnout / 100, 0),
    fair = s.statusQuo.elections >= 7;
  const share = rows.reduce((n, r) => n + r.population * r.turnout / 100 * r.share, 0) / votes;
  const fraud = fair ? 0 : Math.round(random() * (10 - s.statusQuo.elections) * 2),
    official = clamp(share - fraud);
  const result = {
    day: s.day,
    rows,
    share,
    official,
    fraud,
    winner: official > 50 ? 'movement' : 'regime'
  };
  s.elections.push(result);
  if (result.winner === 'movement') {
    for (const id of ['council', 'court']) {
      change(group(s, id).movement, 'legitimacy', 20);
      change(group(s, id).regime, 'legitimacy', -15);
    }
    change(group(s, 'public').movement, 'legitimacy', 12);
  } else change(group(s, 'public').regime, 'legitimacy', fair ? 12 : 3);
  if (fraud) {
    change(group(s, 'public').regime, 'legitimacy', -fraud);
    note(s, 'regime', 'Election irregularities', `Reported vote differs from estimated support by ${fraud} points.`);
  }
  note(s, 'election', s.scenario === 'lovelace' ? 'Industry council election' : 'Election result', `${result.winner} wins. Official movement share ${official.toFixed(1)}%; turnout ${Math.round(votes / s.districts.reduce((n, d) => n + d.population, 0) * 100)}%. District results are recorded.`, {
    election: result
  });
}
function violenceRisk(s, c, t) {
  if (s.annual) return Math.max(0, 10 - (c.skills.includes('Crisis Management') ? 12 : 0) - (c.skills.includes('Organization') ? 7 : 0));
  const home = group(s, c.group);
  const level = home.leader === c.id ? home.training['Nonviolent Intervention'] || 0 : 0;
  return clamp(35 - level * 9 - (c.violenceUnwillingness + home.violenceUnwillingness + s.alliances.movement.violenceUnwillingness) * .7 - (c.skills.includes('Crisis Management') ? 12 : 0) - (c.skills.includes('Organization') ? 7 : 0) + Math.max(0, c.will - 7) * 2, 0, 65);
}
function resolveViolence(s, c, g, t, success, random) {
  if (!['protest', 'concert', 'strike', 'occupy', 'overload', 'picket', 'blockade', 'funeral'].includes(t.id) || success) return '';
  if (random() * 100 >= violenceRisk(s, c, t)) return '';
  const home = group(s, c.group),
    f = s.facilities?.find(x => x.group === g.id);
  if (f) f.condition = clamp(f.condition - 18);
  change(home, 'enthusiasm', -10);
  change(home, 'fear', 8);
  (0, _audience.shiftAudience)(s, 'movement', -Math.round((s.annual ? 7 : c.violenceIntolerance) * 1.5));
  if (!s.annual) s.foreign[0].support = clamp(s.foreign[0].support - 8);
  note(s, 'violence', 'Nonviolent discipline breaks down', `${c.name}'s failed action causes property damage and costs public trust. No violent tactic was ordered by the movement.`);
  return s.annual ? ' Loss of nonviolent discipline damaged public trust.' : ' Loss of nonviolent discipline damaged a facility and public trust.';
}
function leadershipDynamics(s, random) {
  if (s.annual) return campaign.leadership(s, random);
  for (const g of s.groups) {
    if (!g.leader) continue;
    const leader = person(s, g.leader);
    if (!leader) continue;
    if (leader.side !== g.side && leader.side !== 'neutral' && g.side !== 'neutral' && !['Police', 'Bureaucracy', 'Judicial', 'Legislative'].includes(g.category)) {
      const replacement = s.characters.filter(c => c.group === g.id && c.side === g.side && c.category === g.category && !c.tags.some(tag => (g.attitudes[tag] || 0) <= -2) && c.status !== 'removed').sort((a, b) => b.ambition + b.will - a.ambition - a.will)[0];
      const disagreement = leader.keyPolicies.reduce((n, id) => n + Math.abs(leader.preferences[id] - g.preferences[id]), 0);
      if (replacement && random() < clamp((11 - leader.will + disagreement + replacement.ambition) / 100, 0, .65)) {
        g.leader = replacement.id;
        note(s, 'leadership', `${g.name} replaces its leader`, `${replacement.name} replaces ${leader.name}. Policy disagreement and weak leadership overcame the incumbent’s hold.`);
      }
    }
    for (const c of s.characters.filter(c => c.group === g.id && c.id !== g.leader)) {
      if (random() < (11 - c.will + c.ambition) / 80) {
        const id = g.keyPolicies[0];
        c.preferences[id] += Math.sign(g.preferences[id] - c.preferences[id]);
      }
    }
  }
  updateIdeology(s);
  for (const c of s.characters) {
    if (['removed', 'imprisoned', 'sidelined'].includes(c.status) || c.id === s.alliances.regime.leader) continue;
    const ms = (0, _rules.overallSupport)(c, 'movement'),
      rs = (0, _rules.overallSupport)(c, 'regime');
    if (c.fear >= c.enthusiasm) continue;
    const old = c.side;
    if (ms >= 60 && ms > rs) c.side = 'movement';else if (rs >= 50 && rs >= ms) c.side = 'regime';else if (ms < 50 && rs < 50) c.side = 'neutral';
    if (old !== c.side) note(s, 'alliance', `${c.name} changes personal allegiance`, `${old} → ${c.side}. Their employer remains independently aligned.`);
  }
}
function economicWeek(s) {
  if (s.annual) return campaign.economy(s);
  for (const d of s.districts) {
    const facilities = s.facilities.filter(f => f.district === d.id),
      damage = facilities.reduce((n, f) => n + (100 - f.condition) / 100 + (f.disruptedUntil > s.day ? .5 : 0), 0);
    d.unemployment = clamp(d.unemployment + damage * .5 - (damage ? 0 : .15), 0, 60);
    d.wellbeing = clamp(d.wellbeing - damage + (damage ? 0 : .3));
    d.health = clamp(d.health + (s.statusQuo.social - 5) * .03 - damage * .2);
  }
  for (const g of s.groups) {
    const d = s.districts.find(d => d.id === g.district),
      old = g.wellbeing;
    g.wellbeing = clamp(g.wellbeing + (d.wellbeing - g.wellbeing) * .1);
    const delta = g.wellbeing - old;
    g.wealth = Math.max(0, g.wealth + g.income * (g.disruption ? .5 : 1) - s.inflation * .5);
    if (delta < 0) change(g.regime, 'financial', delta * .8);
    for (const c of s.characters.filter(c => c.group === g.id)) {
      c.wealth = Math.max(0, c.wealth + delta);
      if (delta < 0) change(c.regime, 'financial', delta * .6);
    }
  }
  if (s.inflation > 5) for (const g of s.groups) change(g.regime, 'legitimacy', -(s.inflation - 5) * .1);
  s.regimeFunds += Math.round(s.groups.filter(g => g.side === 'regime').reduce((n, g) => n + g.income * (g.disruption ? .5 : 1), 0) * (s.foreign[0].sanctions ? .7 : 1));
  if (s.foreign[0].support >= 65) {
    s.funds += 12;
    s.foreign[0].aid += 12;
  }
}
const REGIME_ACTIONS = exports.REGIME_ACTIONS = {
  propaganda: {
    name: 'Publish Newspaper',
    days: 6,
    cost: 24,
    people: 8,
    page: 155
  },
  intimidate: {
    name: 'Intimidate',
    days: 5,
    cost: 22,
    people: 12,
    page: 107
  },
  detain: {
    name: 'Detain',
    days: 4,
    cost: 25,
    people: 10,
    page: 102
  },
  contracts: {
    name: 'Change Policy',
    days: 9,
    cost: 35,
    people: 8,
    page: 99
  },
  assembly: {
    name: 'Regime Assembly',
    days: 7,
    cost: 30,
    people: 20,
    page: 116
  },
  repair: {
    name: 'Repair',
    days: 8,
    cost: 35,
    people: 15,
    page: 118
  },
  protect: {
    name: 'Protect Building',
    days: 6,
    cost: 25,
    people: 12,
    page: 113
  },
  restrict: {
    name: 'Restrict Movement',
    days: 7,
    cost: 30,
    people: 20,
    page: 119
  },
  houseArrest: {
    name: 'House Arrest',
    days: 6,
    cost: 35,
    people: 15,
    page: 105
  },
  election: {
    name: 'Election preparation (scenario event)',
    days: 28,
    cost: 70,
    people: 25,
    page: 74
  },
  release: {
    name: 'Release Prisoner',
    days: 4,
    cost: 10,
    people: 4,
    page: 117
  },
  infiltrate: {
    name: 'Infiltrate',
    days: 12,
    cost: 30,
    people: 8,
    page: 139
  },
  trainRegime: {
    name: 'Train-Regime',
    days: 8,
    cost: 30,
    people: 12,
    page: 120
  },
  raid: {
    name: 'Raid Building',
    days: 7,
    cost: 40,
    people: 20,
    page: 115
  }
};
function planRegime(s, random) {
  if (s.annual) return campaign.plan(s, random, REGIME_ACTIONS);
  if (s.day - s.lastRegimePlan < 7) return;
  s.lastRegimePlan = s.day;
  const allies = s.groups.filter(g => g.side === 'regime'),
    available = allies.reduce((n, g) => n + g.people, 0) - s.regimeActions.reduce((n, a) => n + a.people, 0),
    pub = (0, _rules.overallSupport)(group(s, 'public'), 'movement');
  const candidates = s.characters.filter(c => c.side === 'regime' && c.status === 'available' && ((0, _rules.overallSupport)(c, 'regime') >= 60 || ['Police', 'Bureaucracy'].includes(c.category)));
  const target = s.groups.filter(g => g.id !== 'public' && g.side === 'movement').sort((a, b) => b.base - a.base)[0] || group(s, 'students'),
    threat = s.characters.filter(c => c.side === 'movement' && ['available', 'busy'].includes(c.status)).sort((a, b) => b.profile - a.profile)[0];
  const reserved = s.regimeActions.reduce((n, a) => n + a.people, 0);
  const budget = s.annual ? Math.max(0, Math.floor((available + reserved) * _balance.ANNUAL_BALANCE.regimePersonnelShare) - reserved) : available;
  let committed = 0;
  for (const c of candidates.slice(0, s.annual ? _balance.ANNUAL_BALANCE.regimeMaxAssignments : 2)) {
    const security = ['Police'].includes(c.category);
    let id = 'propaganda',
      targetId = target.id;
    const damaged = s.facilities.find(f => f.condition < 85 && allies.some(g => g.id === f.group));
    const request = s.policyRequests.find(p => !p.resolved);
    const prisoner = s.characters.find(c => c.side === 'movement' && ['detained', 'imprisoned', 'house_arrest', 'sidelined'].includes(c.status));
    if (damaged) {
      id = 'repair';
      targetId = damaged.group;
    } else if (request && (pub > 45 || allies.reduce((n, g) => n + g.base, 0) < 65)) {
      id = 'contracts';
      targetId = request.policy;
    } else if (prisoner && pub > 55 && c.domesticSensitivity >= 5) {
      id = 'release';
      targetId = prisoner.id;
    } else if (security && s.regimeIntelUntil > s.day && s.actions.some(a => a.target === target.id)) {
      id = 'raid';
      targetId = target.id;
    } else if (security && threat && pub > 35) {
      const restricted = s.actions.find(a => a.coordinator === threat.id && a.illegal);
      id = s.statusQuo.dueProcess < 4 || restricted ? 'detain' : 'houseArrest';
      targetId = threat.id;
    } else if (security) {
      id = random() < .5 ? 'protect' : 'restrict';
      targetId = (allies[0] || target).id;
    } else if (pub > 65 && !s.elections.length && !s.regimeActions.some(a => a.tactic === 'election')) id = 'election';else {
      const options = ['propaganda', 'intimidate', 'assembly', 'infiltrate', 'trainRegime'];
      id = options[Math.floor(random() * options.length)];
      if (id === 'trainRegime') targetId = c.group;
    }
    const t = REGIME_ACTIONS[id],
      cost = Math.ceil(t.cost * (s.annual ? _balance.ANNUAL_BALANCE.costMultiplier : 1));
    if (s.regimeFunds < cost || Math.min(available, budget) - committed < t.people || s.regimeActions.some(a => a.tactic === id && a.target === targetId)) continue;
    const a = {
      id: s.nextId++,
      tactic: id,
      coordinator: c.id,
      target: targetId,
      start: s.day,
      end: s.day + t.days,
      cost,
      people: t.people,
      chance: clamp(60 + c.will + (c.skills.includes('Organization') ? 8 : 0) + (security ? (group(s, c.group).repressionTraining || 0) * 4 : 0) + (s.regimeIntelUntil > s.day ? 7 : 0), 20, 95)
    };
    s.regimeFunds -= cost;
    committed += t.people;
    c.status = 'busy';
    c.until = a.end;
    s.regimeActions.push(a);
    if (s.intelligence[c.group] > s.day || id === 'election') {
      note(s, 'intelligence', `Opponent plan: ${t.name}`, `${c.name}; completes day ${a.end}. ${cost} funds and ${t.people} crew committed.`);
    }
  }
}
function resolveRegime(s, a, random) {
  if (s.annual) return campaign.resolve(s, a, random, REGIME_ACTIONS);
  const c = person(s, a.coordinator),
    t = REGIME_ACTIONS[a.tactic];
  if (!c || c.side !== 'regime' || c.status !== 'busy') {
    if (c?.status === 'busy') c.status = 'available';
    note(s, 'regime', `Canceled: ${t.name}`, 'The assigned coordinator is no longer available to the regime.');
    return;
  }
  c.status = 'available';
  c.until = 0;
  const success = random() * 100 < a.chance,
    g = group(s, a.target),
    target = person(s, a.target),
    pub = group(s, 'public');
  let detail = 'The operation fails after spending its assigned resources.';
  if (success) switch (a.tactic) {
    case 'propaganda':
      change((g || pub).regime, 'legitimacy', 7);
      change(pub.movement, 'legitimacy', -2);
      s.censorshipUntil = s.day + (s.statusQuo.expression < 4 ? 10 : 0);
      detail = 'Coverage restores legitimacy; restrictive expression policy also enables temporary censorship.';
      break;
    case 'intimidate':
      if (g) {
        const resilience = s.characters.filter(c => c.group === g.id).reduce((n, c) => n + c.civicDuty, 0) / Math.max(1, s.characters.filter(c => c.group === g.id).length);
        change(g, 'fear', Math.max(2, 10 - resilience));
        change(g, 'enthusiasm', -3);
      }
      detail = 'Threats increase fear; civic duty reduces their effect.';
      break;
    case 'detain':
    case 'houseArrest':
      if (target && ['busy', 'available'].includes(target.status)) {
        const dodge = s.alliances.movement.security * 5 + (target.qualities.includes('Street Smarts') ? 20 : 0);
        if (random() * 100 > dodge) {
          s.actions = s.actions.filter(x => x.coordinator !== target.id);
          target.status = a.tactic === 'houseArrest' ? 'house_arrest' : 'detained';
          target.until = s.day + Math.max(4, 18 - s.statusQuo.dueProcess);
          change(target, 'fear', 12);
          detail = `${target.name} is restricted until day ${target.until}; unfinished work is interrupted.`;
          if (c.domesticSensitivity < 5 && c.violenceUnwillingness < 5) {
            s.casualties++;
            change(pub.regime, 'legitimacy', -Math.round((0, _rules.overallSupport)(pub, 'movement') / 10));
            s.foreign[0].support = clamp(s.foreign[0].support + Math.round(c.foreignSensitivity));
            if (s.foreign[0].support >= 80) s.foreign[0].sanctions = true;
          }
        } else detail = `${target.name} avoids the operation through security precautions.`;
      }
      break;
    case 'contracts':
      {
        const id = a.target,
          request = s.policyRequests.find(r => r.policy === id && !r.resolved);
        if (request) {
          const old = s.statusQuo[id];
          s.statusQuo[id] += Math.sign(request.value - old) * Math.min(2, Math.abs(request.value - old));
          request.resolved = s.statusQuo[id] === request.value;
          updateIdeology(s);
          detail = `${POLICIES.find(p => p[0] === id)[1]} changes from ${old} to ${s.statusQuo[id]}. This may alienate the regime’s old supporters.`;
        }
        break;
      }
    case 'assembly':
      change(pub.regime, 'legitimacy', 6);
      detail = 'The regime mobilizes its own supporters.';
      break;
    case 'repair':
      {
        const f = s.facilities.find(f => f.group === a.target);
        if (f) {
          f.condition = clamp(f.condition + 35);
          f.disruptedUntil = s.day;
        }
        detail = 'The damaged facility is repaired; economic recovery can resume.';
        break;
      }
    case 'protect':
      {
        const f = s.facilities.find(f => f.group === a.target);
        if (f) f.protectedUntil = s.day + 28;
        detail = 'Guards protect the facility for 28 days.';
        break;
      }
    case 'restrict':
      s.checkpointsUntil = s.day + 21;
      detail = 'Movement restrictions add travel delays for 21 days.';
      break;
    case 'election':
      resolveElection(s, random);
      detail = 'District turnout and support determine the election; restrictive election policy permits fraud.';
      break;
    case 'release':
      if (target) {
        target.status = 'available';
        target.until = 0;
        change(pub.regime, 'legitimacy', 3);
      }
      detail = `${target?.name || 'Prisoner'} is released as a concession.`;
      break;
    case 'infiltrate':
      s.regimeIntelUntil = s.day + 42;
      detail = 'The regime acquires movement intelligence for 42 days.';
      break;
    case 'trainRegime':
      if (g) {
        g.repressionTraining = Math.min(3, (g.repressionTraining || 0) + 1);
      }
      detail = `Group repression readiness: ${(0, _rules.trainingLabel)(g?.repressionTraining)}.`;
      break;
    case 'raid':
      if (g) {
        s.funds = Math.max(0, s.funds - 25);
        change(g, 'fear', 8);
      }
      detail = 'A raid confiscates movement funds and intimidates members.';
      break;
  }
  if (a.tactic === 'trainRegime' && g) {
    const gains = (0, _rules.awardTrainingCompetencies)(s, g.id, true, random);
    detail += ' ' + (gains.length ? gains.map(x => x.name + ' learned ' + x.competency).join('; ') : 'No new competencies this session.');
  }
  note(s, 'regime', `${success ? 'Completed' : 'Setback'}: ${t.name}`, `${c.name}: ${detail}`, {
    opponentAction: a,
    success
  });
}
function tickSystems(s, random) {
  for (const c of s.characters) {
    if (['house_arrest', 'hiding'].includes(c.status) && c.until <= s.day) {
      c.status = 'available';
      note(s, 'movement', `${c.name} returns`, 'The restriction or period in hiding has ended.');
    }
  }
  const due = s.regimeActions.filter(a => a.end <= s.day);
  s.regimeActions = s.regimeActions.filter(a => a.end > s.day);
  for (const a of due) resolveRegime(s, a, random);
  for (const f of s.facilities || []) {
    if (f.disruptedUntil > s.day) {
      const g = group(s, f.group);
      g.disruption = Math.max(g.disruption, f.disruptedUntil - s.day);
    }
  }
  if (s.day % 28 === 0) leadershipDynamics(s, random);
}
const IDEOLOGY_TACTICS = exports.IDEOLOGY_TACTICS = ['meet', 'fraternize', 'literature', 'letter', 'picket', 'recruit'];
function automaticPolicy(s, target, petition = false) {
  if (s.annual) return undefined;
  const preferences = petition ? s.statusQuo : target?.preferences;
  if (!preferences) return POLICIES[0][0];
  return POLICIES.map(([id], index) => ({
    id,
    index,
    score: Math.abs(preferences[id] - s.alliances.movement.manifesto[id]) * (target?.keyPolicies?.includes(id) ? 3 : 1)
  })).sort((a, b) => b.score - a.score || a.index - b.index)[0].id;
}
function preparePolicyRequest(s, r) {
  if (s.annual) {
    const {
      policy,
      ...request
    } = r;
    return request;
  }
  if (!s.annual || ![...IDEOLOGY_TACTICS, 'petition'].includes(r.tactic)) return r;
  const target = person(s, r.target) || group(s, r.target);
  return {
    ...r,
    policy: automaticPolicy(s, target, r.tactic === 'petition')
  };
}
},"campaign-systems.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.REMOVED_TACTICS = void 0;
exports.economy = economy;
exports.forecast = forecast;
exports.initialize = initialize;
exports.leadership = leadership;
exports.plan = plan;
exports.resolve = resolve;
exports.shiftBeliefs = shiftBeliefs;
var _playMode = require("./play-mode.js");
var _pressureStory = require("./pressure-story.js");
var _rivalry = require("./rivalry.js");
var _membership = require("./membership.js");
var _audience = require("./audience.js");
var _balance = require("./balance.js");
var _rules = require("./rules.js");
const REMOVED_TACTICS = exports.REMOVED_TACTICS = ['poll', 'canvass', 'literature', 'newspaper', 'website', 'letter', 'overload', 'blockade', 'occupy', 'lockout', 'message', 'communications', 'reorganize', 'infiltrate', 'accuse'];
const removedRegime = ['propaganda', 'contracts', 'repair', 'protect', 'raid', 'election', 'infiltrate'];
const clamp = v => Math.max(0, Math.min(100, v)),
  add = (o, k, v) => o[k] = clamp(o[k] + v);
const group = (s, id) => s.groups.find(g => g.id === id),
  person = (s, id) => s.characters.find(c => c.id === id);
const note = (s, type, title, detail, extra = {}) => s.log.push({
  id: s.nextId++,
  day: s.day,
  type,
  title,
  detail,
  ...extra
});
function initialize(s) {
  s.alliances ??= {
    movement: {
      leader: 'nikoleta',
      style: 'Majority Rule',
      security: Math.round(s.security / 10),
      efficiency: 3,
      violenceUnwillingness: 9
    },
    regime: {
      leader: 'mayor',
      style: 'Oligarchic',
      security: 5,
      efficiency: 5,
      violenceUnwillingness: 5
    }
  };
  s.message = 0;
  s.security = 30;
  s.intelligence = {};
  delete s.regimeIntelUntil;
  for (const [side, a] of Object.entries(s.alliances)) {
    a.style = side === 'movement' ? 'Majority Rule' : 'Oligarchic';
    a.security = side === 'movement' ? 3 : 5;
    a.efficiency = side === 'movement' ? 3 : 5;
    delete a.violenceUnwillingness;
  }
  s.regimeFunds ??= 180;
  s.regimeActions ??= [];
  s.intelligence ??= {};
  s.lastRegimePlan ??= -7;
  s.casualties ??= 0;
  s.checkpointsUntil ??= 0;
  for (const g of s.groups) {
    if (!s.systemsVersion && !(0, _audience.isAudience)(g)) {
      g.movement.ideology = g.side === 'movement' ? 80 : g.side === 'neutral' ? 50 : 5;
      g.regime.ideology = g.side === 'regime' ? 80 : g.side === 'neutral' ? 35 : 5;
    }
    g.category ??= {
      students: 'Academic/Professional',
      web: 'Media, Independent',
      court: 'Judicial',
      council: 'Bureaucracy',
      police: 'Police',
      radio: 'Media, State-Controlled',
      retail: 'Business',
      factory: 'Labor',
      public: 'Public'
    }[g.id];
    g.disruption = 0;
    g.training = {
      'Support & Logistics': 0,
      'Nonviolent Intervention': 0,
      Political: 0
    };
    g.repressionTraining = 0;
  }
  for (const [i, c] of s.characters.entries()) {
    const g = group(s, c.group);
    c.category ??= g.category;
    c.movement ??= {
      ideology: c.side === 'movement' ? 80 : c.side === 'neutral' ? 50 : 5,
      legitimacy: c.side === 'movement' ? 78 : c.side === 'neutral' ? 42 : 20,
      financial: c.side === 'movement' ? 55 : 20
    };
    c.regime ??= {
      ideology: c.side === 'regime' ? 80 : c.side === 'neutral' ? 35 : 5,
      legitimacy: c.side === 'regime' ? 78 : c.side === 'neutral' ? 42 : 20,
      financial: c.side === 'regime' ? 70 : 20
    };
  }
  for (const [key, removed] of [['actions', REMOVED_TACTICS], ['regimeActions', removedRegime]]) {
    const canceled = s[key].filter(a => removed.includes(a.tactic));
    for (const a of canceled) {
      const c = person(s, a.coordinator);
      if (c?.status === 'busy') {
        c.status = a.priorStatus || 'available';
        c.until = a.priorUntil || 0;
      }
      if (key === 'actions') s.funds += a.cost || 0;else s.regimeFunds += a.cost || 0;
    }
    s[key] = s[key].filter(a => !removed.includes(a.tactic));
    if (canceled.length) note(s, 'briefing', 'Removed assignments canceled', `${canceled.length} assignments used removed mechanics. Their costs were refunded.`);
  }
  for (const key of ['facilities', 'foreign', 'statusQuo', 'importantPolicies', 'policyRequests', 'elections', 'lastSurvey', 'censorshipUntil', 'inflation']) delete s[key];
  for (const side of Object.values(s.alliances)) delete side.manifesto;
  for (const e of [...s.groups, ...s.characters, ...s.districts]) for (const key of ['preferences', 'keyPolicies', 'unemployment', 'wellbeing', 'health', 'foreignSensitivity', 'literacy', 'will', 'ambition', 'civicDuty', 'domesticSensitivity', 'tags', 'attitudes', 'violenceUnwillingness', 'violenceIntolerance', 'wealth']) delete e[key];
  for (const a of [...s.actions, ...s.regimeActions]) {
    delete a.policy;
    delete a.illegal;
  }
  for (const snapshot of s.history || []) for (const key of ['unemployment', 'inflation', 'security']) delete snapshot[key];
  s.systemsVersion = 1;
  s.simplifiedCampaign = 1;
  return s;
}
function shiftBeliefs(s, e, amount) {
  if ((0, _audience.isAudience)(e)) return;
  add(e.movement, 'ideology', amount);
  add(e.regime, 'ideology', -amount);
}
function forecast(s, c, g, t, r) {
  const f = [['Enthusiasm', Math.round((c.enthusiasm - 50) / 12)]];
  if (['meet', 'fraternize', 'picket', 'recruit'].includes(t.id)) {
    const target = person(s, r.target) || g;
    if (!(0, _audience.isAudience)(target)) f.push([(0, _playMode.simpleMode)(s) ? 'Support' : 'Ideological agreement', Math.round((((0, _playMode.simpleMode)(s) ? (0, _rules.overallSupport)(target, 'movement') : target.movement.ideology) - 40) / 5)]);
  }
  if (t.id === 'changeLeader') {
    const old = person(s, s.alliances.movement.leader);
    f.push(['Leadership credibility', Math.round((c.influence - old.influence) / 5)]);
  }
  if (r.scale === 'large') f.push(['Additional people and resources', 8]);
  return f;
}
function leadership(s, random) {
  for (const g of s.groups) {
    const leader = person(s, g.leader);
    if ((0, _audience.isAudience)(g) || !leader) continue;
    if (leader.side !== g.side && leader.side !== 'neutral' && g.side !== 'neutral' && !['Police', 'Bureaucracy', 'Judicial', 'Legislative'].includes(g.category)) {
      const next = s.characters.filter(c => (0, _membership.memberOf)(c, g.id) && c.side === g.side && c.category === g.category && !['removed', 'dead'].includes(c.status)).sort((a, b) => b.influence - a.influence)[0];
      if (next && random() < Math.max(.05, Math.min(.65, .12 + (next.influence - leader.influence) / 200))) {
        g.leader = next.id;
        note(s, 'leadership', `${g.name} replaces its leader`, `${next.name} replaces ${leader.name}.`);
      }
    }
  }
  for (const c of s.characters) {
    if (['removed', 'dead', 'imprisoned', 'sidelined'].includes(c.status) || c.id === s.alliances.regime.leader || c.fear >= c.enthusiasm) continue;
    const ms = (0, _rules.overallSupport)(c, 'movement'),
      rs = (0, _rules.overallSupport)(c, 'regime'),
      old = c.side;
    if ((0, _playMode.simpleMode)(s)) c.side = (0, _playMode.simpleAllegiance)(c, ms);else if (ms >= 60 && ms > rs) c.side = 'movement';else if (rs >= 50 && rs >= ms) c.side = 'regime';else if (ms < 50 && rs < 50) c.side = 'neutral';
    if (old !== c.side) note(s, 'alliance', `${c.name} changes personal allegiance`, `${old} → ${c.side}. Their group has its own allegiance.`);
  }
}
function economy(s) {
  s.regimeFunds += Math.round(s.groups.filter(g => g.side === 'regime').reduce((n, g) => n + g.income * (g.disruption ? .5 : 1), 0));
}
function plan(s, random, tactics) {
  if (s.day - s.lastRegimePlan < 7) return;
  s.lastRegimePlan = s.day;
  const total = s.groups.filter(g => g.side === 'regime').reduce((n, g) => n + g.people, 0),
    reserved = s.regimeActions.reduce((n, a) => n + a.people, 0),
    budget = Math.max(0, Math.floor(total * _balance.ANNUAL_BALANCE.regimePersonnelShare) - reserved);
  const pressure = (0, _rivalry.rivalryPressure)(s);
  let pressureUsed = false;
  const lastUsed = id => Math.max(-100, ...(s.log || []).filter(e => e.opponentAction?.coordinator === id).map(e => e.day), ...(s.regimeActions || []).filter(a => a.coordinator === id).map(a => a.start));
  const candidates = s.characters.filter(c => c.side === 'regime' && c.status === 'available' && ((0, _rules.overallSupport)(c, 'regime') >= 60 || c.id === pressure?.entry.rival || ['Police', 'Bureaucracy'].includes(c.category))).map(c => ({
    c,
    tie: random()
  })).sort((a, b) => Number(b.c.id === pressure?.entry.rival) - Number(a.c.id === pressure?.entry.rival) || lastUsed(a.c.id) - lastUsed(b.c.id) || a.tie - b.tie).map(x => x.c);
  const target = s.groups.filter(g => !(0, _audience.isAudience)(g) && g.side === 'movement').sort((a, b) => b.base - a.base)[0] || group(s, 'students'),
    pub = (0, _audience.audienceSupport)(s),
    threat = s.characters.filter(c => c.side === 'movement' && ['available', 'busy'].includes(c.status)).sort((a, b) => b.profile - a.profile)[0];
  let used = 0;
  let assigned = 0;
  for (const c of candidates) {
    if (assigned >= _balance.ANNUAL_BALANCE.regimeMaxAssignments) break;
    const security = c.category === 'Police',
      prisoner = s.characters.find(c => c.side === 'movement' && ['detained', 'imprisoned', 'house_arrest', 'sidelined'].includes(c.status));
    let id,
      targetId = target.id;
    if (prisoner && pub > 55) {
      id = 'release';
      targetId = prisoner.id;
    } else if (security && threat && pub > 35) {
      id = 'houseArrest';
      targetId = threat.id;
    } else if (security) {
      id = 'restrict';
      targetId = c.group;
    } else {
      const options = ['intimidate', 'assembly', 'trainRegime'];
      id = options[Math.floor(random() * options.length)];
      if (id === 'trainRegime') targetId = c.group;
    }
    const targeted = !!pressure && !pressureUsed && !security && id !== 'release';
    if (targeted) {
      id = 'intimidate';
      targetId = pressure.target.id;
    }
    const t = tactics[id],
      cost = Math.ceil(t.cost * _balance.ANNUAL_BALANCE.costMultiplier);
    if (s.regimeFunds < cost || budget - used < t.people || s.regimeActions.some(a => a.tactic === id && a.target === targetId)) continue;
    const a = {
      id: s.nextId++,
      tactic: id,
      coordinator: c.id,
      target: targetId,
      start: s.day,
      end: s.day + t.days,
      cost,
      people: t.people,
      chance: Math.max(20, Math.min(95, 66 + (c.skills.includes('Organization') ? 8 : 0)))
    };
    if (id === 'intimidate') a.pressureVariant = (0, _pressureStory.pressureVariant)(s, a, random);
    if (targeted) {
      a.rivalry = {
        ...pressure.entry,
        phase: 'operation'
      };
      pressure.entry.lastAttack = s.day;
      pressureUsed = true;
      note(s, 'rivalry', 'Pressure on your supporters', pressure.entry.title, {
        rivalry: {
          ...a.rivalry,
          coordinator: c.id,
          target: targetId,
          end: a.end,
          pressureVariant: a.pressureVariant,
          phase: 'threat'
        }
      });
    }
    s.regimeFunds -= cost;
    used += t.people;
    c.status = 'busy';
    c.until = a.end;
    s.regimeActions.push(a);
    assigned++;
    if (s.intelligence[c.group] > s.day) note(s, 'intelligence', `Opponent plan: ${t.name}`, `${c.name}; completes day ${a.end}. ${cost} funds and ${t.people} crew committed.`);
  }
}
function resolve(s, a, random, tactics) {
  const c = person(s, a.coordinator),
    t = tactics[a.tactic];
  if (!t || removedRegime.includes(a.tactic)) return;
  if (!c || c.side !== 'regime' || c.status !== 'busy') {
    if (c?.status === 'busy') c.status = 'available';
    return;
  }
  c.status = 'available';
  c.until = 0;
  const success = random() * 100 < a.chance,
    g = group(s, a.target),
    target = person(s, a.target),
    pub = group(s, 'public');
  let detail = 'The operation fails after spending its resources.';
  if (success) switch (a.tactic) {
    case 'propaganda':
      add((g || pub).regime, 'legitimacy', 7);
      (0, _audience.shiftAudience)(s, 'movement', -2);
      detail = 'Coverage builds regime legitimacy and reduces audience trust in the movement.';
      break;
    case 'intimidate':
      if (g) {
        add(g, 'fear', 5);
        add(g, 'enthusiasm', -3);
      }
      detail = 'Threats increase fear and reduce enthusiasm.';
      break;
    case 'detain':
    case 'houseArrest':
      if (target && ['available', 'busy'].includes(target.status)) {
        const dodge = s.alliances.movement.security * 5 + (target.qualities.includes('Street Smarts') ? 20 : 0);
        if (random() * 100 > dodge) {
          s.actions = s.actions.filter(x => x.coordinator !== target.id);
          target.status = a.tactic === 'houseArrest' ? 'house_arrest' : 'detained';
          target.until = s.day + 15;
          add(target, 'fear', 12);
          detail = `${target.name} is restricted for 15 days; their assignment is interrupted.`;
        } else detail = `${target.name} avoids the restriction.`;
      }
      break;
    case 'assembly':
      (0, _audience.shiftAudience)(s, 'regime', 6);
      detail = 'The regime mobilizes its supporters.';
      break;
    case 'restrict':
      s.checkpointsUntil = s.day + 21;
      detail = 'Movement restrictions add travel delays for 21 days.';
      break;
    case 'release':
      if (target) {
        target.status = 'available';
        target.until = 0;
        (0, _audience.shiftAudience)(s, 'regime', 3);
      }
      detail = `${target?.name || 'Character'} is released.`;
      break;
    case 'infiltrate':
      s.regimeIntelUntil = s.day + 42;
      detail = 'The regime gains intelligence for 42 days.';
      break;
    case 'trainRegime':
      detail = 'Regime skill training completes.';
      break;
  }
  if (a.tactic === 'trainRegime' && g) {
    const gains = (0, _rules.awardTrainingCompetencies)(s, g.id, true, random);
    detail += ' ' + (gains.length ? gains.map(x => x.name + ' learned ' + x.competency).join('; ') : 'No new competencies this session.');
  }
  note(s, 'regime', `${success ? 'Completed' : 'Setback'}: ${t.name}`, `${c.name}: ${detail}`, {
    opponentAction: a,
    success
  });
}
},"pressure-story.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.pressureIdentity = pressureIdentity;
exports.pressureThreats = void 0;
exports.pressureVariant = pressureVariant;
// Concrete threats are promises of retaliation, never unrecorded cancellations.
const pressureThreats = exports.pressureThreats = ['stop posting your music or lose the paid spots in Lucian’s artists’ videos', 'drop your name from their next radio interview or lose interviews with Lucian’s artists', 'refuse your next collaboration or lose the chance to feature on his artists’ records', 'stop recommending you to promoters or lose their own opening slots', 'delete their posts praising you or lose the paid posts arranged by his publicity team', 'stop introducing you to producers or lose access to the studio sessions he pays for', 'refuse to appear in your next video or lose the video work his label sends them', 'stop putting your songs on their party playlists or lose his artists’ release-party bookings', 'quit bringing you to casting introductions or stop getting calls from his casting contacts', 'stop lending you rehearsal space or lose the rehearsals his artists book there', 'stop wearing your brand in public or lose the sponsored shoots he arranges', 'stop inviting you onto their livestreams or lose guest appearances from his artists', 'turn down your next showcase invitation or lose the chance to open his label’s showcases', 'stop praising you to magazine editors or lose access to his artists for cover shoots', 'keep you out of their next songwriting session or stop receiving writing work from his label', 'refuse to introduce you to brand sponsors or lose the endorsement introductions he arranges', 'stop defending you in interviews or find themselves shut out of his next press event', 'stop sharing your releases with DJs or lose the club appearances his promoters arrange', 'refuse to bring you as their guest to premieres or lose the premiere invitations he controls', 'stop vouching for you with booking agents or lose their place on his preferred-performers list'];
function pressureIdentity(s, a) {
  const boss = s.characters.find(c => c.id === (a.rivalry?.broker || s.alliances?.regime?.leader));
  const rival = s.characters.find(c => c.id === a.rivalry?.rival);
  return {
    boss: boss?.name || 'Lucian Grange',
    rival
  };
}
function pressureVariant(s, a, random) {
  const last = s.log?.filter(e => e.opponentAction?.tactic === 'intimidate').at(-1)?.opponentAction?.pressureVariant;
  const pending = s.regimeActions?.filter(x => x.tactic === 'intimidate').at(-1)?.pressureVariant;
  const prior = pending ?? last;
  let choice = Math.floor(random() * pressureThreats.length);
  if (choice === prior) choice = (choice + 1) % pressureThreats.length;
  return choice;
}
},"rivalry.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.rivalryCast = rivalryCast;
exports.rivalryPressure = rivalryPressure;
exports.updateRivalry = updateRivalry;
// Competition follows real milestone checks; it never awards a slot to an NPC.
const active = c => c && c.side === 'regime' && !['dead', 'removed', 'imprisoned', 'detained', 'house_arrest', 'sidelined'].includes(c.status);
function rivalryCast(s) {
  const old = s.characters.find(c => c.id === s.rivalry?.broker);
  const boss = active(old) ? old : s.characters.find(c => c.id === s.alliances?.regime?.leader && active(c)) || s.characters.filter(active).sort((a, b) => b.influence - a.influence)[0];
  return boss;
}
function updateRivalry(s, objectives, requirements, log) {
  const r = s.rivalry ??= {
    entries: {},
    lastScene: -100
  };
  r.entries ??= {};
  const boss = rivalryCast(s);
  if (!boss) return;
  r.broker = boss.id;
  const year = Math.floor(Math.max(0, s.day - 1) / 365) + 1;
  // Resolve prior contests even if the player has since selected another goal.
  for (const entry of Object.values(r.entries)) {
    const result = s.annualResults?.find(x => x.id === entry.goal && x.year === entry.year);
    if (result && !entry.resolved) {
      entry.resolved = true;
      log(s, 'rivalry', result.awarded ? 'You proved them wrong' : 'Another chance next year', result.title, {
        rivalry: {
          ...entry,
          phase: result.awarded ? 'won' : 'missed',
          broker: boss.id
        }
      });
      r.lastScene = s.day;
    }
  }
  if (s.day - r.lastScene < 14) return;
  const ids = [...new Set([s.guidance?.goalId, ...(s.starredMilestones || [])].filter(Boolean))];
  for (const id of ids) {
    const o = objectives.find(x => x.id === id);
    if (!o) continue;
    const due = (year - 1) * 365 + o.deadline;
    if (due <= s.day || s.annualResults?.some(x => x.id === id && (x.year === year || o.once && x.awarded))) continue;
    const checks = requirements(s, o),
      progress = checks.length ? checks.filter(x => x.met).length / checks.length : 0;
    if (progress < .5) continue;
    const key = `${year}:${id}`;
    let entry = r.entries[key];
    if (!entry) {
      const pool = s.characters.filter(c => active(c) && c.id !== boss.id && (c.recordingArtist || (o.groups || []).includes(c.group))).sort((a, b) => Number((o.groups || []).includes(b.group)) - Number((o.groups || []).includes(a.group)) || b.profile - a.profile || a.id.localeCompare(b.id));
      // Prefer an artist connected to the opportunity, retaining that rival for the year.
      let hash = 0;
      for (const letter of id) hash = Math.imul(hash, 31) + letter.charCodeAt(0) >>> 0;
      const connected = pool.filter(c => (o.groups || []).includes(c.group));
      const shortlist = connected.length ? connected : pool.slice(0, 5),
        rival = shortlist[hash % shortlist.length];
      if (!rival) continue;
      entry = r.entries[key] = {
        goal: id,
        title: o.title,
        phrase: o.wording?.goalPhrase || `earn “${o.title}”`,
        year,
        due,
        broker: boss.id,
        rival: rival.id,
        groups: o.groups || [],
        introduced: s.day
      };
      log(s, 'rivalry', 'You have competition', o.title, {
        rivalry: {
          ...entry,
          phase: 'challenge'
        }
      });
      r.lastScene = s.day;
      break;
    }
    if (!entry.escalated && progress >= .75 && s.day - entry.introduced >= 14) {
      entry.escalated = s.day;
      log(s, 'rivalry', 'They are taking you seriously', o.title, {
        rivalry: {
          ...entry,
          phase: 'pressure'
        }
      });
      r.lastScene = s.day;
      break;
    }
  }
}
function rivalryPressure(s) {
  const entries = Object.values(s.rivalry?.entries || {}).filter(e => !e.resolved && e.due >= s.day && s.day - e.introduced >= 7 && s.day - e.introduced <= 60 && (!e.lastAttack || s.day - e.lastAttack >= 21));
  for (const e of entries) {
    if (!active(s.characters.find(c => c.id === e.broker)) || !active(s.characters.find(c => c.id === e.rival))) continue;
    const target = s.groups.filter(g => !g.audience && g.side === 'movement' && e.groups.includes(g.id)).sort((a, b) => a.enthusiasm - b.enthusiasm)[0];
    if (target) return {
      entry: e,
      target
    };
  }
  return null;
}
},"rules.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.TRAINING_TYPES = exports.SKILLS = exports.REPRESSION_TRAINING_COMPETENCIES = exports.QUALITIES = exports.MOVEMENT_TRAINING_COMPETENCIES = void 0;
exports.awardTrainingCompetencies = awardTrainingCompetencies;
exports.normalizeCharacter = normalizeCharacter;
exports.normalizeGroup = normalizeGroup;
exports.tacticTraining = exports.tacticCompetencies = exports.overallSupport = void 0;
exports.trainingContribution = trainingContribution;
exports.trainingLabel = void 0;
var _playMode = require("./play-mode.js");
var _membership = require("./membership.js");
var _audience = require("./audience.js");
// Categories and competency names: Resistopedia PDF pp. 45–47, 81, 145.
// Numerical modifiers and training scale are reconstruction choices, not recovered AFMP formulas.
const TRAINING_TYPES = exports.TRAINING_TYPES = ['Support & Logistics', 'Nonviolent Intervention', 'Political'];
const QUALITIES = exports.QUALITIES = ['Charisma', 'Empathy', 'Intelligence', 'Vision', 'Creativity', 'Street Smarts'];
const SKILLS = exports.SKILLS = ['Construction', 'Crisis Management', 'Finance Security', 'Fundraising', 'Interrogation', 'Negotiation', 'Organization', 'Public Speaking', 'Technology', 'Training', 'Weapons', 'Writing'];
function normalizeCharacter(c) {
  const aliases = {
    Logistics: 'Organization',
    Political: 'Public Speaking',
    Repression: 'Crisis Management'
  };
  const all = [...(c.skills || []), ...(c.qualities || [])].map(x => aliases[x] || x);
  c.skills = [...new Set(all.filter(x => SKILLS.includes(x)))];
  c.qualities = [...new Set(all.filter(x => QUALITIES.includes(x)))];
  delete c.training;
  return c;
}
function normalizeGroup(g) {
  if (!g.training || typeof g.training !== 'object') g.training = Object.fromEntries(TRAINING_TYPES.map(t => [t, 0]));
  return g;
}
const tacticCompetencies = exports.tacticCompetencies = {
  meet: ['Negotiation', 'Charisma', 'Vision'],
  fundraise: ['Fundraising', 'Charisma'],
  train: ['Training'],
  community: ['Construction', 'Organization', 'Empathy'],
  message: ['Writing', 'Creativity'],
  petition: ['Writing', 'Intelligence'],
  press: ['Public Speaking', 'Charisma'],
  recruit: ['Empathy', 'Charisma', 'Vision'],
  boycott: ['Organization', 'Finance Security'],
  strike: ['Organization', 'Crisis Management'],
  protest: ['Organization', 'Public Speaking', 'Creativity'],
  noncooperation: ['Organization', 'Vision'],
  communications: ['Technology'],
  rest: []
};
const tacticTraining = exports.tacticTraining = {
  meet: 'Political',
  fundraise: 'Support & Logistics',
  train: 'Support & Logistics',
  community: 'Support & Logistics',
  message: 'Political',
  petition: 'Political',
  press: 'Political',
  recruit: 'Political',
  boycott: 'Support & Logistics',
  strike: 'Nonviolent Intervention',
  protest: 'Nonviolent Intervention',
  noncooperation: 'Nonviolent Intervention',
  communications: 'Support & Logistics'
};
function trainingContribution(s, c, id, area) {
  const g = s.groups.find(g => g.leader === c.id);
  return g?.training?.[area || tacticTraining[id]] || 0;
}

// Players’ Guide printed p. 74 / PDF p. 76: independent 10% roll per target-group member.
const MOVEMENT_TRAINING_COMPETENCIES = exports.MOVEMENT_TRAINING_COMPETENCIES = ['Writing', 'Organization', 'Public Speaking', 'Training', 'Fundraising', 'Vision'];
const REPRESSION_TRAINING_COMPETENCIES = exports.REPRESSION_TRAINING_COMPETENCIES = ['Interrogation', 'Weapons', 'Crisis Management'];
const trainingLabel = value => ['Untrained', 'Basic', 'Practiced', 'Well trained'][Math.max(0, Math.min(3, Math.floor(value || 0)))];
exports.trainingLabel = trainingLabel;
function awardTrainingCompetencies(s, groupId, repression, random, learningChance = .10) {
  const pool = repression ? REPRESSION_TRAINING_COMPETENCIES : s.annual ? [...MOVEMENT_TRAINING_COMPETENCIES, 'Negotiation'] : MOVEMENT_TRAINING_COMPETENCIES,
    gains = [];
  for (const c of s.characters.filter(c => (0, _membership.memberOf)(c, groupId))) {
    const roll = random();
    if (roll >= (repression ? .10 : learningChance)) continue;
    const unlearned = pool.filter(skill => !c.skills.includes(skill) && !c.qualities.includes(skill));
    if (!unlearned.length) continue;
    const competency = unlearned[Math.min(unlearned.length - 1, Math.floor(random() * unlearned.length))];
    (QUALITIES.includes(competency) ? c.qualities : c.skills).push(competency);
    (c.learnedCompetencies ??= []).push({
      competency,
      day: s.day
    });
    gains.push({
      character: c.id,
      name: c.name,
      competency
    });
    s.log.push({
      id: s.nextId++,
      day: s.day,
      type: 'training',
      title: `${c.name} learned ${competency}`,
      detail: `Gained during ${repression ? 'Repression' : 'movement'} training. This competency now contributes to relevant tactic forecasts.`,
      character: c.id,
      competency
    });
  }
  return gains;
}

// Public opinion uses legitimacy only (Resistopedia pp. 58, 61).
const overallSupport = (entity, side) => (0, _audience.isAudience)(entity) ? entity[side].legitimacy : entity.supportMode === 'simple' ? side === 'movement' ? (0, _playMode.supportBalance)(entity) : 100 - (0, _playMode.supportBalance)(entity) : Math.max(...Object.values(entity[side]));
exports.overallSupport = overallSupport;
},"annual.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.campaignYear = exports.annualMilestones = void 0;
Object.defineProperty(exports, "careerRequirements", {
  enumerable: true,
  get: function () {
    return _recognition.careerRequirements;
  }
});
Object.defineProperty(exports, "careerWinCount", {
  enumerable: true,
  get: function () {
    return _recognition.careerWinCount;
  }
});
Object.defineProperty(exports, "milestoneBooking", {
  enumerable: true,
  get: function () {
    return _milestoneCalendar.milestoneBooking;
  }
});
Object.defineProperty(exports, "milestoneTiers", {
  enumerable: true,
  get: function () {
    return _recognition.milestoneTiers;
  }
});
exports.resolveAnnual = resolveAnnual;
Object.defineProperty(exports, "upcomingMilestones", {
  enumerable: true,
  get: function () {
    return _milestoneCalendar.upcomingMilestones;
  }
});
exports.yearDay = void 0;
var _publicProfile = require("./public-profile.js");
var _rivalry = require("./rivalry.js");
var _milestoneCalendar = require("./milestone-calendar.js");
var _recognition = require("./recognition.js");
const annualMilestones = exports.annualMilestones = _recognition.recognitionMilestones;
const campaignYear = day => Math.floor(Math.max(0, day - 1) / 365) + 1;
exports.campaignYear = campaignYear;
const yearDay = day => day === 0 ? 0 : (day - 1) % 365 + 1;
exports.yearDay = yearDay;
function resolveAnnual(s, objectives, requirements, log) {
  s.annualResults ??= [];
  (0, _publicProfile.syncPublicProfile)(s, objectives);
  const year = campaignYear(s.day);
  if (s.milestoneYear !== year) {
    s.milestoneYear = year;
    s.objectives = {};
    log(s, 'briefing', `Year ${year} begins`, 'Annual milestones reopen. Your groups, resources, relationships and ongoing assignments carry forward.');
  }
  (0, _milestoneCalendar.announceMilestones)(s, objectives, requirements, log);
  for (const o of objectives) {
    const due = (year - 1) * 365 + o.deadline;
    if (s.day !== due || s.annualResults.some(r => r.id === o.id && (r.year === year || o.once && r.awarded))) continue;
    const checks = requirements(s, o),
      awarded = checks.every(c => c.met);
    const works = awarded ? checks.filter(c => c.project).flatMap(c => c.works) : [];
    s.annualResults.push({
      id: o.id,
      title: o.title,
      year,
      day: s.day,
      awarded,
      checks,
      works
    });
    if (awarded) s.objectives[o.id] = s.day;
    const profileGain = (0, _publicProfile.syncPublicProfile)(s, objectives);
    log(s, 'objective', `${awarded ? 'Awarded' : 'Missed'}: ${o.title}`, `Year ${year}. ${awarded ? 'All requirements met on the deadline.' : 'Requirements not met: ' + checks.filter(c => !c.met).map(c => c.label).join('; ')}. ${o.once && awarded ? 'This career honor is permanently earned.' : 'This milestone returns next year.'}`, {
      works,
      profileGain,
      profile: s.characters.find(c => c.id === 'ivan')?.profile
    });
  }
  (0, _rivalry.updateRivalry)(s, objectives, requirements, log);
}
},"milestone-calendar.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.announceMilestones = announceMilestones;
exports.milestoneBooking = milestoneBooking;
exports.upcomingMilestones = upcomingMilestones;
function milestoneBooking(o) {
  const title = o.title;
  if (o.wording) return {
    kind: o.wording.kind,
    status: {
      performance: 'Performance booked',
      cover: 'Cover booked',
      commission: 'Commission lined up',
      award: 'Requirements met',
      honor: 'On the calendar'
    }[o.wording.kind],
    line: o.wording.readyLine
  };
  if (/Awards —|Prize —|Hall of Fame —|The Ivors —|Honoree|National Medal|National Order|MusiCares Person of the Year —/.test(title)) return {
    kind: 'award',
    status: 'Requirements met',
    line: `You’ve met the requirements for “${title}”. The award is still ahead of us.`
  };
  if (/Cover$/.test(title)) return {
    kind: 'cover',
    status: 'Cover booked',
    line: `Your “${title}” cover is booked. We have a date to look forward to.`
  };
  if (/Invitation|Membership|Appointment|Selection|Freshman Class/.test(title)) return {
    kind: 'invitation',
    status: 'On the calendar',
    line: `You’ve qualified for “${title}”. It’s now on your calendar.`
  };
  if (/Commission/.test(title)) return {
    kind: 'commission',
    status: 'Commission lined up',
    line: `We’ve lined up “${title}”. The commission is on your calendar.`
  };
  if (/Headline|Performance|Concert|Halftime|Telecast|Musical Guest|Residency|Live Lounge|Tiny Desk|COLORS|Unplugged|Television Episode|Opry Debut|Tribute|Legend Slot|Ceremony|Kick Off Show|Pregame Anthem|National Anthem/.test(title)) return {
    kind: 'performance',
    status: 'Performance booked',
    line: `You’ve been booked to perform: “${title}”. Let’s get ready for it.`
  };
  return {
    kind: 'honor',
    status: 'On the calendar',
    line: `You’ve met the requirements for “${title}”. We’ve put the occasion on your calendar.`
  };
}
function upcomingMilestones(s, objectives, requirements) {
  const year = Math.floor(Math.max(0, s.day - 1) / 365) + 1;
  return objectives.flatMap(o => {
    const due = (year - 1) * 365 + o.deadline;
    if (due <= s.day || s.annualResults?.some(r => r.id === o.id && (r.year === year || o.once && r.awarded))) return [];
    const checks = requirements(s, o),
      ready = checks.every(c => c.met),
      notice = s.milestoneNotices?.[`${year}:${o.id}`];
    if (!ready && !notice) return [];
    return [{
      id: o.id,
      title: o.title,
      calendarLabel: o.wording?.calendarLabel || o.title,
      year,
      due,
      daysLeft: due - s.day,
      ready,
      checks,
      ...milestoneBooking(o)
    }];
  }).sort((a, b) => a.due - b.due || a.title.localeCompare(b.title));
}
function announceMilestones(s, objectives, requirements, log) {
  s.milestoneNotices ??= {};
  for (const item of upcomingMilestones(s, objectives, requirements)) {
    const key = `${item.year}:${item.id}`,
      prior = s.milestoneNotices[key];
    if (!prior && item.ready) {
      s.milestoneNotices[key] = {
        day: s.day
      };
      log(s, 'milestone-ready', item.title, `${item.line} ${item.daysLeft} days to go. Keep the requirements met until then.`, {
        milestoneId: item.id,
        due: item.due,
        booking: item
      });
    }
  }
}
},"tactics-extra.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.EXTRA_TACTICS = void 0;
exports.completeExtra = completeExtra;
exports.extraValidation = extraValidation;
var _audience = require("./audience.js");
var _rules = require("./rules.js");
var _simulation = require("./simulation.js");
const spec = (id, name, page, family, targets, days, cost, people, desc, competencies, training = 'Political', risk = 1) => ({
  id,
  name,
  page,
  family,
  targets,
  days,
  cost,
  people,
  desc,
  effect: desc,
  competencies,
  training,
  skill: competencies.join(' / '),
  risk
});
const EXTRA_TACTICS = exports.EXTRA_TACTICS = [spec('fraternize', 'Fraternize', 137, 'Build strength', 'groups', 8, 14, 8, 'Discuss differences with an opposing group, building legitimacy and moving a selected policy toward your manifesto.', ['Empathy', 'Public Speaking']), spec('infiltrate', 'Infiltrate', 139, 'Build strength', 'opposition', 12, 30, 8, 'Gain 42 days of advance notice when members of the target institution receive regime assignments. An insider helps.', ['Street Smarts', 'Intelligence'], 'Support & Logistics'), spec('poll', 'Poll', 142, 'Build strength', 'groups', 5, 14, 6, 'Record estimated district vote shares. This measures support; it does not create it.', ['Organization'], 'Political', 0), spec('canvass', 'Canvass', 132, 'Build strength', 'groups', 5, 12, 10, 'Record district voter turnout estimates without changing support.', ['Organization'], 'Political', 0), spec('reorganize', 'Reorganize Alliance', 144, 'Build strength', 'allies', 10, 30, 12, 'Change the movement’s decision-making style. Hierarchy is quicker but costs more enthusiasm; consensus takes longer.', ['Organization', 'Vision'], 'Support & Logistics', 0), spec('changeLeader', 'Change Alliance Leader', 133, 'Build strength', 'allies', 10, 25, 10, 'The coordinator contests movement leadership. Will, enthusiasm, influence and profile matter; the loser is disappointed.', ['Vision', 'Charisma'], 'Political'), spec('charity', 'Charity', 134, 'Build strength', 'groups', 9, 35, 20, 'Improve local health and well-being, reduce fear and earn trust. Civic duty helps.', ['Organization', 'Empathy'], 'Support & Logistics', 0), spec('socialEvent', 'Organize Social Event', 141, 'Build strength', 'connected', 7, 24, 15, 'Bring supporters together at an allied group or the coordinator’s own institution. Raises enthusiasm and legitimacy.', ['Charisma', 'Organization'], 'Support & Logistics', 0), spec('concert', 'Organize Concert', 140, 'Demonstrate', 'groups', 12, 45, 45, 'Use performers and speakers to draw an audience and build public support. This gathering can lose nonviolent discipline.', ['Creativity', 'Public Speaking'], 'Nonviolent Intervention', 3), spec('dramatize', 'Dramatize', 125, 'Demonstrate', 'groups', 8, 18, 12, 'Use satire and performance to reduce fear and raise public enthusiasm.', ['Creativity', 'Charisma', 'Public Speaking']), spec('harass', 'Harass Celebrity', 126, 'Demonstrate', 'people', 6, 12, 8, 'Call out a celebrity in public and challenge their loyalty to the establishment. A successful confrontation makes them less trusting of its influence.', ['Public Speaking', 'Charisma']), spec('occupy', 'Occupy Building', 129, 'Attack', 'facilities', 16, 48, 45, 'Occupy an institution’s facility, interrupting income and operations. Inside support and preparation matter; guards and loss of discipline create risk.', ['Organization', 'Vision', 'Intelligence', 'Street Smarts'], 'Nonviolent Intervention', 3), spec('overload', 'Overload Facilities', 130, 'Attack', 'facilities', 12, 38, 35, 'Overwhelm an institution’s services with nonviolent participation, disrupting its facility.', ['Organization'], 'Support & Logistics', 3), spec('blockade', 'Blockade City', 124, 'Attack', 'groups', 21, 80, 80, 'Coordinate city-wide noncooperation. Requires at least 60 public support. Disrupts regime facilities but can harm livelihoods.', ['Organization', 'Crisis Management'], 'Nonviolent Intervention', 3), spec('symbol', 'Display Symbol', 148, 'Communicate', 'groups', 5, 12, 8, 'Display a movement symbol to reduce fear and strengthen recognition.', ['Creativity'], 'Political'), spec('literature', 'Distribute Literature', 149, 'Communicate', 'groups', 6, 16, 12, 'Explain a selected policy. Success moves the target’s preference toward the manifesto; literacy and expression rights matter.', ['Writing'], 'Political'), spec('newspaper', 'Publish Newspaper', 155, 'Communicate', 'groups', 12, 30, 15, 'Publish independent coverage to build public legitimacy. Literacy and censorship affect success.', ['Writing', 'Organization'], 'Political'), spec('website', 'Publish Website', 156, 'Communicate', 'groups', 10, 25, 8, 'Build direct public communications and reach overseas supporters. Technology and writing help.', ['Technology', 'Writing', 'Creativity'], 'Political'), spec('letter', 'Send Letter', 157, 'Communicate', 'people', 4, 6, 2, 'Write to a specific character about an important policy, changing views and raising the sender’s profile.', ['Writing', 'Intelligence'], 'Political'), spec('wear', 'Wear Symbol', 158, 'Communicate', 'groups', 5, 8, 10, 'Make supporters visible and build recognition, at a small enthusiasm cost.', ['Creativity'], 'Political'), spec('funeral', 'Funeral', 150, 'Communicate', 'groups', 7, 20, 20, 'After campaign casualties, hold a memorial that raises awareness and sympathy. It carries gathering risks.', ['Public Speaking', 'Charisma'], 'Nonviolent Intervention', 3), spec('hunger', 'Hunger Strike', 151, 'Communicate', 'groups', 10, 0, 0, 'An imprisoned or detained coordinator draws attention to confinement, at a cost to personal well-being.', ['Will'], 'Nonviolent Intervention', 2), spec('accuse', 'Accuse Infiltrator', 160, 'Defend', 'allies', 7, 18, 6, 'Attempt to disrupt enemy intelligence. Unsupported accusations damage your own legitimacy.', ['Intelligence', 'Street Smarts'], 'Support & Logistics'), spec('hide', 'Hide', 161, 'Defend', 'allies', 4, 8, 0, 'The coordinator goes into hiding for 14 days, lowering visibility but losing enthusiasm.', ['Street Smarts'], 'Support & Logistics', 0), spec('leave', 'Leave Country', 162, 'Defend', 'allies', 8, 22, 0, 'Relocate abroad. Exiled coordinators can fundraise, publish websites, send letters, or return with Travel. Border restrictions hinder departure.', ['Street Smarts'], 'Support & Logistics'), spec('travel', 'Travel', 163, 'Defend', 'groups', 3, 5, 0, 'Relocate a coordinator, including bringing an exiled character home. Facility disruption and checkpoints delay travel.', ['Organization'], 'Support & Logistics', 0), spec('lockout', 'Lockout', 166, 'Deny', 'facilities', 12, 35, 35, 'A Business-group coordinator closes a workplace, stopping work and income. Employers initiate this action, not workers.', ['Organization'], 'Support & Logistics', 2), spec('picket', 'Picket', 169, 'Deny', 'groups', 10, 22, 25, 'Maintain a visible nonviolent presence and advocate a selected policy. Initially costs enthusiasm and can provoke repression.', ['Organization', 'Public Speaking'], 'Nonviolent Intervention', 3)];
const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, n));
const add = (e, k, n) => e[k] = clamp(e[k] + n);
function extraValidation(s, r, t, c, g) {
  if (t.id === 'reorganize' && !_simulation.STYLES.includes(r.style)) return 'Choose a decision-making style.';
  if (!s.annual && ['meet', 'fraternize', 'literature', 'letter', 'picket', 'petition'].includes(t.id) && !_simulation.POLICIES.some(p => p[0] === r.policy)) return 'Choose the policy you want to address.';
  if (t.id === 'blockade' && (0, _rules.overallSupport)(s.groups.find(g => g.id === 'public'), 'movement') < 60) return 'A city blockade needs at least 60 public support.';
  if (t.id === 'funeral' && !s.casualties) return 'No campaign casualties have occurred.';
  if (t.id === 'lockout' && c.category !== 'Business') return 'Lockouts must be coordinated by an employer in the Business category.';
  if (t.id === 'changeLeader' && s.alliances.movement.leader === c.id) return 'Choose a challenger, not the current leader.';
  if (t.id === 'socialEvent' && g.side !== 'movement' && c.group !== g.id) return 'Use an allied institution or the coordinator’s own group.';
  return null;
}
function completeExtra(s, a, c, g, target) {
  const pub = s.groups.find(g => g.id === 'public'),
    f = s.facilities?.find(f => f.group === g.id);
  switch (a.tactic) {
    case 'meet':
    case 'letter':
      {
        (0, _simulation.shiftPolicy)(s, target, a.policy, s.annual ? 2 : Math.max(1, 3 - Math.floor(target.will / 5)));
        add(target.movement, 'legitimacy', 12);
        add(target.regime, 'legitimacy', -6);
        if (!s.annual) c.profile = clamp(c.profile + 2);
        if (g.leader === target.id) {
          (0, _simulation.shiftPolicy)(s, g, a.policy, 1);
          add(g.movement, 'legitimacy', 4);
        }
        return `${target.name}'s ideological support and legitimacy changed. Their group does not automatically join.`;
      }
    case 'fraternize':
      (0, _simulation.shiftPolicy)(s, g, a.policy, 1);
      add(g.movement, 'legitimacy', 12);
      add(g.regime, 'legitimacy', -5);
      return 'Group dialogue builds trust and ideological support.';
    case 'infiltrate':
      s.intelligence[g.id] = s.day + 42;
      return `An inside source will report ${g.name} assignments through day ${s.day + 42}.`;
    case 'poll':
    case 'canvass':
      {
        const result = (0, _simulation.electionEstimate)(s);
        s.lastSurvey = {
          day: s.day,
          type: a.tactic,
          rows: result
        };
        (0, _simulation.note)(s, 'intelligence', a.tactic === 'poll' ? 'Poll results' : 'Canvass results', result.map(r => `${r.name}: ${Math.round(a.tactic === 'poll' ? r.share : r.turnout)}% ${a.tactic === 'poll' ? 'movement vote' : 'turnout'}`).join('; '));
        return 'The survey measures current conditions without changing them.';
      }
    case 'reorganize':
      s.alliances.movement.style = a.style;
      return `Movement decisions now use ${a.style}.`;
    case 'changeLeader':
      {
        const old = s.characters.find(x => x.id === s.alliances.movement.leader);
        add(old, 'enthusiasm', -12);
        s.alliances.movement.leader = c.id;
        return `${c.name} replaces ${old.name} as movement leader. Group leadership is unchanged.`;
      }
    case 'charity':
      {
        if (!s.annual) {
          const d = s.districts.find(d => d.id === g.district);
          add(d, 'health', 8);
          add(d, 'wellbeing', 6);
        }
        add(g.movement, 'legitimacy', 10);
        add(g, 'fear', -6);
        return 'Practical aid reduces fear and builds trust.';
      }
    case 'socialEvent':
      add(g, 'enthusiasm', 15);
      add(g.movement, 'legitimacy', 10);
      return 'Participants gain enthusiasm and trust.';
    case 'concert':
      (0, _audience.shiftAudience)(s, 'movement', 9);
      add(g.movement, 'legitimacy', 8);
      if (!s.annual) add(c, 'profile', 6);
      return 'A concert brings new audiences to the movement.';
    case 'dramatize':
      for (const audience of (0, _audience.audienceGroups)(s)) {
        add(audience, 'fear', -8);
        add(audience, 'enthusiasm', 8);
      }
      add(g.movement, 'legitimacy', 8);
      return 'Satire makes the regime less frightening.';
    case 'harass':
      add(target.regime, 'legitimacy', -10);
      if (!s.annual) add(c, 'profile', 5);
      add(g, 'fear', -5);
      return 'The celebrity loses some trust in the establishment, and their friends feel less afraid to speak up.';
    case 'occupy':
    case 'overload':
    case 'lockout':
      if (f) f.disruptedUntil = s.day + 14;
      g.disruption = Math.max(g.disruption, 14);
      add(g.regime, 'financial', -18);
      return 'The facility is disrupted for 14 days. Income and local livelihoods are affected.';
    case 'blockade':
      for (const f of s.facilities) {
        const owner = s.groups.find(g => g.id === f.group);
        if (owner.side === 'regime') {
          f.disruptedUntil = s.day + 14;
          owner.disruption = 14;
          add(owner.regime, 'financial', -15);
        }
      }
      return 'Regime facilities across the city lose normal operations for 14 days.';
    case 'symbol':
    case 'wear':
      add(g, 'fear', -7);
      add(g.movement, 'legitimacy', 7);
      return 'Visible symbols reduce fear and build recognition.';
    case 'literature':
    case 'picket':
      (0, _simulation.shiftPolicy)(s, g, a.policy, 2);
      add(g.movement, 'legitimacy', 5);
      return 'The target gains ideological support and legitimacy toward the movement.';
    case 'newspaper':
      (0, _audience.shiftAudience)(s, 'movement', 9);
      add(g.movement, 'legitimacy', 8);
      return 'Independent coverage builds public legitimacy.';
    case 'website':
      (0, _audience.shiftAudience)(s, 'movement', 6);
      s.foreign[0].support = clamp(s.foreign[0].support + 12);
      return 'Direct publication builds support at home and abroad; supportive foreign organizations can provide aid.';
    case 'funeral':
      (0, _audience.shiftAudience)(s, 'regime', -10);
      (0, _audience.shiftAudience)(s, 'movement', 8);
      return 'A memorial draws public attention to the human cost of repression.';
    case 'hunger':
      (0, _audience.shiftAudience)(s, 'movement', 10);
      if (!s.annual) add(c, 'wealth', -10);
      if (!s.annual) s.foreign[0].support = clamp(s.foreign[0].support + 8);
      c.status = a.priorStatus;
      c.until = Math.max(c.until || 0, s.day + 7);
      return 'The character draws public attention to confinement.';
    case 'accuse':
      if (s.regimeIntelUntil > s.day) {
        s.regimeIntelUntil = s.day;
        return 'Enemy intelligence access is disrupted.';
      }
      (0, _audience.shiftAudience)(s, 'movement', -6);
      return 'The accusation found no current infiltration and damaged trust.';
    case 'hide':
      c.status = 'hiding';
      c.until = s.day + 14;
      if (!s.annual) add(c, 'profile', -35);
      add(c, 'enthusiasm', s.annual ? -5 : -c.ambition);
      return 'The organizer is unavailable while hiding for 14 days.';
    case 'leave':
      c.status = 'exiled';
      c.location = 'abroad';
      add(c, 'enthusiasm', -10);
      return 'The coordinator relocates abroad and retains access to remote tactics.';
    case 'travel':
      c.status = 'available';
      c.location = g.id;
      return `The coordinator relocates to ${g.name}.`;
  }
  return null;
}
},"data.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.statusLabel = exports.TACTICS = exports.SCENARIO = exports.REGIME_TACTICS = exports.OBJECTIVES = exports.INDUSTRY = exports.GROUPS = exports.DISTRICTS = exports.CHARACTERS = exports.ANNUAL = void 0;
exports.wording = wording;
var _industryRoster = require("./industry-roster.js");
var _campaignSystems = require("./campaign-systems.js");
var _balance = require("./balance.js");
var _annual = require("./annual.js");
var _tacticsExtra = require("./tactics-extra.js");
var _rules = require("./rules.js");
var base = _interopRequireWildcard(require("./grbac.js"));
var _cast = require("./cast.js");
var _entertainment = require("./entertainment.js");
function _interopRequireWildcard(e, t) { if ("function" == typeof WeakMap) var r = new WeakMap(), n = new WeakMap(); return (_interopRequireWildcard = function (e, t) { if (!t && e && e.__esModule) return e; var o, i, f = { __proto__: null, default: e }; if (null === e || "object" != typeof e && "function" != typeof e) return f; if (o = t ? n : r) { if (o.has(e)) return o.get(e); o.set(e, f); } for (const t in e) "default" !== t && {}.hasOwnProperty.call(e, t) && ((i = (o = Object.defineProperty) && Object.getOwnPropertyDescriptor(e, t)) && (i.get || i.set) ? o(f, t, i) : f[t] = e[t]); return f; })(e, t); }
const requested = 'lovelace';
const INDUSTRY = exports.INDUSTRY = requested === 'lovelace';
const ANNUAL = exports.ANNUAL = true;
const originalScenario = INDUSTRY ? _entertainment.entertainment.scenario : {
  ...base.SCENARIO,
  id: 'grbac',
  victory: 'The mayor has resigned.',
  briefing: 'Slobodan is in prison. Start with conversations, fundraising and training. Build an independent base before challenging the mayor.'
};
const SCENARIO = exports.SCENARIO = ANNUAL ? {
  ...originalScenario,
  ...(INDUSTRY ? _industryRoster.industryScenario : {}),
  annual: true,
  days: Number.MAX_SAFE_INTEGER,
  title: INDUSTRY ? _industryRoster.industryScenario.title : 'Open campaign',
  summary: 'Choose your tactics, build alliances, and meet independent annual deadlines. The world continues whether you earn a milestone or miss it.',
  briefing: INDUSTRY ? _industryRoster.industryScenario.briefing : 'Plan assignments, advance time and meet each independent annual deadline.'
} : originalScenario;
const GROUPS = exports.GROUPS = ANNUAL && INDUSTRY ? structuredClone(_industryRoster.industryGroups) : base.GROUPS.map(g => ({
  ...g,
  leader: _cast.leaders[g.id] || null,
  ...(INDUSTRY ? {
    name: _entertainment.entertainment.groups[g.id][0],
    short: _entertainment.entertainment.groups[g.id][1],
    description: _entertainment.entertainment.groups[g.id][2]
  } : {})
}));
GROUPS.forEach(_rules.normalizeGroup);
if (ANNUAL) GROUPS.forEach(g => {
  g.people = Math.round(g.people * _balance.ANNUAL_BALANCE.personnelMultiplier);
});
const CHARACTERS = exports.CHARACTERS = ANNUAL && INDUSTRY ? structuredClone(_industryRoster.industryCharacters) : [...base.CHARACTERS, ..._cast.additions].map(c => ({
  ...c,
  role: c.role || _cast.roles[c.id],
  ...(INDUSTRY ? {
    name: _entertainment.entertainment.people[c.id][0],
    role: _entertainment.entertainment.people[c.id][1],
    bio: _entertainment.entertainment.people[c.id][2],
    status: c.id === 'slobodan' ? ANNUAL ? 'available' : 'sidelined' : c.status
  } : {})
}));
CHARACTERS.forEach(_rules.normalizeCharacter);
// Scenario-assigned competencies; Train never grants these personal attributes.
CHARACTERS.find(c => c.id === 'nikoleta')?.skills.push('Training');
CHARACTERS.find(c => c.id === 'aleks')?.skills.push('Fundraising');
CHARACTERS.find(c => c.id === 'lara')?.skills.push('Technology');
if (ANNUAL) CHARACTERS.forEach((c, i) => {
  c.skills = (0, _balance.startingSkills)(c, i);
});
const DISTRICTS = exports.DISTRICTS = base.DISTRICTS.map((d, i) => ({
  ...d,
  ...(INDUSTRY ? {
    name: _entertainment.entertainment.districts[i]
  } : {})
}));
const TACTICS = exports.TACTICS = base.TACTICS.filter(t => !ANNUAL || !_campaignSystems.REMOVED_TACTICS.includes(t.id)).map(t => ({
  ...t,
  ...(INDUSTRY ? {
    name: _entertainment.entertainment.tactics[t.id][0],
    desc: _entertainment.entertainment.tactics[t.id][1],
    page: t.id === 'protest' ? 140 : t.page
  } : {})
}));
TACTICS.push(..._tacticsExtra.EXTRA_TACTICS.filter(t => !ANNUAL || !_campaignSystems.REMOVED_TACTICS.includes(t.id)).map(t => ({
  ...t
})));
const protest = TACTICS.find(t => t.id === 'protest');
protest.name = 'Mass Protest';
protest.page = 127;
protest.desc = 'Mobilize a nonviolent public demonstration. Preparation, group training and local support matter.';
TACTICS.find(t => t.id === 'meet').targets = 'people';
TACTICS.find(t => t.id === 'meet').desc = 'Meet a specific character to discuss a policy and change personal support. A leader may influence the group they lead.';
TACTICS.find(t => t.id === 'meet').effect = 'Moves a selected policy preference and personal legitimacy; group allegiance remains separate.';
if (ANNUAL) {
  const descriptions = {
    recruit: 'Persuade a character to join the movement. Their institution keeps its own allegiance; joining depends on personal support and fear.',
    train: 'Train group members. Each member has a 10% chance to learn a new competency per completed session.',
    hide: 'Hide for 14 days to lower public profile, at a small enthusiasm cost.',
    changeLeader: 'Challenge the movement leader. Influence and relevant competencies help.',
    meet: 'Talk to a character: build legitimacy and ideological support for the movement.',
    fraternize: 'Build group legitimacy and ideological support through dialogue.',
    petition: 'Gather support for the movement: +10 target legitimacy on success.',
    community: 'Build trust and reduce fear through practical help.',
    charity: 'Help the group: +10 movement legitimacy and −6 fear on success.',
    picket: 'Build ideological support and legitimacy through visible nonviolent advocacy.',
    hunger: 'Draw attention to confinement: +10 audience legitimacy on success.',
    leave: 'Relocate abroad. Exiled coordinators can fundraise or return with Travel.',
    travel: 'Move a coordinator to a group. Movement restrictions can delay travel.',
    boycott: 'Reduce regime financial support by 20, at a cost of 5 movement legitimacy on success.',
    strike: 'Reduce regime financial support by 26, at a cost of 5 movement legitimacy on success.',
    noncooperation: 'Reduce regime financial and ideological support by 19, at a cost of 5 movement legitimacy on success.'
  };
  // Player help describes the simplified campaign, not the original game's removed systems.
  Object.assign(descriptions, {
    concert: 'Spread awareness to build audience legitimacy, improve the target group’s trust in your circle and raise the coordinator’s public profile.',
    protest: 'Take a public stand to build audience legitimacy and reduce the target group’s trust in the establishment. Also raises the coordinator’s public profile.',
    press: 'Speak publicly to build audience legitimacy and the target group’s trust in your circle. Also raises the coordinator’s public profile.',
    fundraise: 'Ask supporters for money. A successful action raises up to $66K; repeated fundraising from the same group brings in less.',
    socialEvent: 'Bring people together at a group in your circle or the coordinator’s own group. Success raises the group’s enthusiasm and legitimacy toward your circle.',
    dramatize: 'Use satire or a performance to reduce audience fear, raise audience enthusiasm and build the target group’s legitimacy toward your circle.',
    harass: 'Call out a celebrity in public. Success weakens their trust in the establishment and makes their circle less afraid to speak up.',
    symbol: 'Display a symbol of your circle. Success reduces the target group’s fear and increases its legitimacy toward your circle.',
    wear: 'Wear a symbol of your circle. Success reduces the target group’s fear and increases its legitimacy toward your circle.',
    funeral: 'Hold a memorial after a campaign casualty. Success builds audience legitimacy toward your circle and reduces it toward the establishment.'
  });
  for (const t of TACTICS) if (t.id === 'hunger') t.competencies = [];
  for (const t of TACTICS) if (descriptions[t.id]) t.desc = t.effect = descriptions[t.id];
}
TACTICS.forEach(t => {
  t.skill = (t.competencies || _rules.tacticCompetencies[t.id] || []).join(' / ') || 'None required';
});
const OBJECTIVES = exports.OBJECTIVES = ANNUAL ? _annual.annualMilestones : INDUSTRY ? _entertainment.entertainment.objectives : base.OBJECTIVES;
const REGIME_TACTICS = exports.REGIME_TACTICS = base.REGIME_TACTICS;
const replacements = [['Government broadcasts its case', 'The empire controls the story'], ['WBRK defends the mayor.', 'M-TeeVee & Snitchify defends Lovelace.'], ['Police intimidate organizers', 'Promoters threaten bookings'], ['is detained', 'is locked out of bookings'], ['Held for 10 days.', 'Blocked from bookings for 10 days.'], ['Released from temporary detention and available again.', 'The temporary booking block ends; the organizer is available again.'], ['Organizers evade detention', 'The team avoids a booking block'], ['The police fail to isolate a movement coordinator.', 'Direct channels keep the organizer working outside the exclusive circuit.'], ['City hall offers contracts', 'The empire offers exclusive deals'], ['The mayor holds a rally', 'Lovelace stages a showcase'], ['Slobodan is released', 'The coalition survives the blacklist'], ['The court releases the imprisoned student. He can now coordinate movement actions.', 'Stagehands Guild backs the coalition. Billie Eyelash can now coordinate actions.'], ['The mayor resigns', 'Lovelace loses control'], ['The government still has supporters of its own.', 'The empire still has supporters of its own.'], ['reduce this risk.', 'reduce this risk.']];
function wording(text) {
  if (!INDUSTRY || ANNUAL) return text;
  for (const [a, b] of replacements) text = text.replaceAll(a, b);
  return text;
}
const statusLabel = status => INDUSTRY && status === 'detained' ? 'booking block' : status;

// Entertainment labels only; tactic IDs and all effects stay unchanged.
exports.statusLabel = statusLabel;
if (INDUSTRY) {
  const names = {
    concert: "Spread Awareness",
    fraternize: "Hang Out",
    meet: "Talk Privately",
    recruit: "Recruit",
    community: "Do a Favor",
    fundraise: "Raise Money",
    noncooperation: "Cut Ties",
    protest: "Take a Stand",
    train: "Practice",
    rest: "Rest"
  };
  for (const t of TACTICS) if (names[t.id]) t.name = names[t.id];
}
},"grbac.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.TACTICS = exports.SCENARIO = exports.REGIME_TACTICS = exports.OBJECTIVES = exports.GROUPS = exports.DISTRICTS = exports.CHARACTERS = void 0;
const SCENARIO = exports.SCENARIO = {
  title: 'Corruption is stealing',
  city: 'Grbac',
  movement: 'Freedom from Corruption',
  regime: 'Government of Grbac',
  days: 365,
  summary: 'A student is in prison. City contracts reward loyalty. Most institutions still back the mayor. Build a coalition strong enough to make corruption unacceptable.',
  source: 'Players’ Guide, PDF pp. 12–18 and 102–118. The scenario, named objectives and starting groups come from the guide; numeric values, geography, most supporting characters and event logic are reconstructed.'
};
const DISTRICTS = exports.DISTRICTS = [{
  id: 'university',
  name: 'University Quarter',
  population: 18000,
  unemployment: 16,
  health: 68,
  literacy: 94,
  wellbeing: 48,
  support: 55,
  x: 110,
  y: 130
}, {
  id: 'oldtown',
  name: 'Old Town',
  population: 29000,
  unemployment: 10,
  health: 74,
  literacy: 85,
  wellbeing: 63,
  support: 30,
  x: 470,
  y: 120
}, {
  id: 'riverside',
  name: 'Riverside',
  population: 35000,
  unemployment: 22,
  health: 51,
  literacy: 72,
  wellbeing: 39,
  support: 27,
  x: 330,
  y: 390
}, {
  id: 'civic',
  name: 'Civic Center',
  population: 18000,
  unemployment: 8,
  health: 78,
  literacy: 88,
  wellbeing: 69,
  support: 22,
  x: 700,
  y: 280
}];
const G = (id, name, short, district, side, ms, rs, fear, enthusiasm, people, income, base, x, y, description) => ({
  id,
  name,
  short,
  district,
  side,
  movement: {
    ideology: ms - 8,
    legitimacy: ms,
    financial: Math.max(8, ms - 20)
  },
  regime: {
    ideology: rs - 15,
    legitimacy: rs - 8,
    financial: rs
  },
  fear,
  enthusiasm,
  people,
  income,
  base,
  x,
  y,
  description,
  training: 0,
  disruption: 0
});
const GROUPS = exports.GROUPS = [G('students', 'University Student Association', 'UNIV', 'university', 'movement', 82, 15, 24, 79, 60, 10, 10, 170, 140, 'Students started the campaign after Slobodan’s arrest. Their enthusiasm exceeds their fear, but they have little money.'), G('web', 'Web Design Group', 'WEB', 'university', 'movement', 75, 22, 28, 66, 25, 18, 8, 100, 270, 'Designers provide communications and a small, reliable weekly income.'), G('court', 'Municipal Court', 'CRT', 'civic', 'regime', 24, 78, 48, 53, 35, 18, 20, 685, 145, 'Court staff defend the institution’s standing. Their leader can influence the prisoner’s release.'), G('council', 'City Council Office', 'CNCL', 'civic', 'regime', 18, 88, 25, 67, 45, 30, 30, 735, 295, 'The mayor’s core institution supplies money, staff and a large political base.'), G('police', 'City Police', 'POL', 'oldtown', 'regime', 12, 83, 26, 62, 60, 18, 28, 545, 95, 'Officers depend on city salaries. They can intimidate organizers and detain public leaders.'), G('radio', 'WBRK Radio', 'RADIO', 'oldtown', 'regime', 35, 65, 33, 57, 20, 18, 12, 425, 190, 'The station gives the government a voice, although one presenter quietly supports the movement.'), G('retail', 'Retailers Association', 'RETAIL', 'oldtown', 'regime', 29, 72, 38, 58, 40, 36, 24, 425, 320, 'Shop owners benefit from city contracts. Disruption can weaken that bond while also hurting workers.'), G('factory', 'Motorcycle Manufacturers', 'MOTO', 'riverside', 'neutral', 38, 49, 40, 55, 75, 40, 30, 255, 430, 'Unaligned factory workers and owners have different concerns. A trained organizer can bring their resources into the coalition.'), G('public', 'General Public', 'PUBLIC', 'riverside', 'neutral', 27, 48, 35, 52, 0, 0, 0, 615, 450, 'The public influences turnout and political legitimacy. It never formally joins either alliance.')];
const C = (id, name, group, side, skills, profile, influence, portrait, bio, status = 'available') => ({
  id,
  name,
  group,
  side,
  skills,
  profile,
  influence,
  portrait,
  bio,
  status,
  until: 0,
  location: group,
  training: 0,
  fear: 25,
  enthusiasm: 70
});
const CHARACTERS = exports.CHARACTERS = [C('nikoleta', 'Nikoleta Pantic', 'students', 'movement', ['Negotiation', 'Organization'], 66, 78, 0, 'Leader of the university students. A strong negotiator, but her visibility also makes her a target.'), C('ivan', 'Ivan Varomic', 'students', 'movement', ['Logistics', 'Writing'], 39, 49, 1, 'A student organizer who can prepare communications while the public leaders build alliances.'), C('slobodan', 'Slobodan Popovic', 'students', 'movement', ['Charisma', 'Writing'], 73, 72, 2, 'The imprisoned student named in the guide. Securing his release is one of the four objectives.', 'imprisoned'), C('lara', 'Lara Vukovic', 'web', 'movement', ['Writing', 'Logistics'], 31, 54, 3, 'Reconstructed character: coordinates the web designers and keeps communications running.'), C('aleks', 'Aleks Jovic', 'radio', 'movement', ['Charisma', 'Writing'], 62, 66, 4, 'Reconstructed character: a presenter whose personal allegiance differs from his employer’s.'), C('mirna', 'Mirna Kovac', 'court', 'movement', ['Negotiation', 'Political'], 38, 69, 5, 'Reconstructed character: a court employee sympathetic to the students. Careful talks are her strength.'), C('mayor', 'Mayor Gavrilovic', 'council', 'regime', ['Political', 'Charisma'], 91, 79, 6, 'The mayor named in the scenario. Protects the institutions and contracts that sustain his rule.'), C('petrov', 'Commander Petrov', 'police', 'regime', ['Repression', 'Organization'], 68, 61, 7, 'Reconstructed character: leads the police. Loyal salaries matter as much as political arguments.'), C('vesna', 'Judge Vesna Radic', 'court', 'regime', ['Political', 'Negotiation'], 56, 73, 8, 'Reconstructed character: values the court’s legitimacy but fears disorder.'), C('milan', 'Milan Savic', 'retail', 'regime', ['Negotiation', 'Logistics'], 52, 62, 9, 'Reconstructed character: represents shop owners whose contracts tie them to city hall.'), C('dragan', 'Dragan Ilic', 'radio', 'regime', ['Writing', 'Political'], 71, 59, 10, 'Reconstructed character: the station director can reinforce or question the official story.'), C('dara', 'Dara Markovic', 'factory', 'neutral', ['Organization', 'Logistics'], 43, 70, 11, 'Reconstructed character: a factory representative with access to workers and a strong local network.')];
// Durations, costs, numerical effects and difficulty are reconstruction choices, not extracted original values.
const TACTICS = exports.TACTICS = [{
  id: 'meet',
  name: 'Meet With',
  family: 'Communicate',
  days: 10,
  cost: 12,
  people: 5,
  skill: 'Negotiation',
  risk: 1,
  targets: 'groups',
  page: 152,
  desc: 'Persuade an institution through its interests and credibility. Strong at building legitimacy; does not erase financial dependence.',
  effect: 'On success: +18 movement legitimacy initially, diminishing to +6 on repeat visits; +3 ideology, −6 regime legitimacy.'
}, {
  id: 'fundraise',
  name: 'Fundraise',
  family: 'Build strength',
  days: 6,
  cost: 0,
  people: 8,
  skill: 'Charisma',
  risk: 0,
  targets: 'allies',
  page: 138,
  desc: 'Ask a supportive group for resources. Repeated requests to the same people yield less.',
  effect: 'Gain up to 66 funds. Repeated fundraising lowers the return.'
}, {
  id: 'train',
  name: 'Train (Movement)',
  family: 'Build strength',
  days: 7,
  cost: 24,
  people: 12,
  skill: 'Organization',
  risk: 0,
  targets: 'allies',
  page: 145,
  desc: 'Prepare a group for disciplined, nonviolent action. Training improves later chances and reduces exposure to repression.',
  effect: 'Improves group readiness on success. Every completed session gives each target-group member a 10% chance to learn a competency; named gains appear on their card and in the journal.'
}, {
  id: 'community',
  name: 'Community Work',
  family: 'Build strength',
  days: 8,
  cost: 18,
  people: 18,
  skill: 'Logistics',
  risk: 0,
  targets: 'groups',
  page: 135,
  desc: 'Meet local needs and build trust. Particularly useful in places with weak economic well-being.',
  effect: '+14 movement legitimacy, +10 enthusiasm, −9 fear; district well-being +4.'
}, {
  id: 'message',
  name: 'Craft Message',
  family: 'Communicate',
  days: 4,
  cost: 10,
  people: 5,
  skill: 'Writing',
  risk: 0,
  targets: 'groups',
  page: 136,
  desc: 'Prepare a focused appeal that later public actions can use. Publicity without preparation is less effective.',
  effect: '+1 message preparation, up to 3; +8 movement ideology.'
}, {
  id: 'petition',
  name: 'Petition',
  family: 'Communicate',
  days: 8,
  cost: 22,
  people: 20,
  skill: 'Writing',
  risk: 1,
  targets: 'groups',
  page: 153,
  desc: 'Build support around a concrete demand. Choose the objective before sending the petition.',
  effect: '+10 target movement legitimacy.'
}, {
  id: 'press',
  name: 'Press Conference',
  family: 'Communicate',
  days: 6,
  cost: 34,
  people: 12,
  skill: 'Charisma',
  risk: 2,
  targets: 'groups',
  page: 154,
  desc: 'Make the case publicly. Credible speakers and a prepared message help; visibility exposes the coordinator.',
  effect: 'public support +7; target legitimacy +10.'
}, {
  id: 'recruit',
  name: 'Recruit Character',
  family: 'Build strength',
  days: 6,
  cost: 18,
  people: 8,
  skill: 'Negotiation',
  risk: 1,
  targets: 'people',
  page: 143,
  desc: 'Bring an individual into the movement. A character can join even when their institution remains with the regime; sufficient personal support and manageable fear are required.',
  effect: 'Improves personal support; joining depends on support and fear.'
}, {
  id: 'boycott',
  name: 'Boycott',
  family: 'Deny',
  days: 12,
  cost: 32,
  people: 35,
  skill: 'Organization',
  risk: 2,
  targets: 'economic',
  page: 165,
  desc: 'Withhold purchases from an economic pillar. Lost business pressures the regime, but the targeted group can resent the movement.',
  effect: '12 days disruption, −20 regime financial support, −5 movement legitimacy; local unemployment rises.'
}, {
  id: 'strike',
  name: 'Strike',
  family: 'Deny',
  days: 14,
  cost: 44,
  people: 45,
  skill: 'Logistics',
  risk: 3,
  targets: 'economic',
  page: 170,
  desc: 'Coordinate a time-limited work stoppage. Needs local support; hardship makes prolonged disruption unpopular.',
  effect: '16 days disruption, −26 regime financial support; economic hardship.'
}, {
  id: 'protest',
  name: 'Mass Protest',
  family: 'Demonstrate',
  days: 10,
  cost: 40,
  people: 45,
  skill: 'Organization',
  risk: 3,
  targets: 'groups',
  page: 127,
  desc: 'Mobilize public support around a demand. Untrained or frightened groups are less effective and more vulnerable.',
  effect: '+8 public support; regime legitimacy −12.'
}, {
  id: 'noncooperation',
  name: 'Noncooperation Campaign',
  family: 'Deny',
  days: 16,
  cost: 48,
  people: 50,
  skill: 'Organization',
  risk: 2,
  targets: 'groups',
  page: 167,
  desc: 'Withdraw routine institutional cooperation. Requires a real base of support rather than a publicity campaign alone.',
  effect: '−19 regime financial and ideology support, 8 days disruption.'
}, {
  id: 'communications',
  name: 'Upgrade Communications',
  family: 'Defend',
  days: 9,
  cost: 30,
  people: 10,
  skill: 'Logistics',
  risk: 0,
  targets: 'allies',
  page: 146,
  desc: 'Improve the security and coordination of the whole movement.',
  effect: '+1 to the selected communications attribute, up to 10.'
}, {
  id: 'rest',
  name: 'Recover & Regroup (Custom)',
  family: 'Defend',
  days: 5,
  cost: 0,
  people: 0,
  skill: 'Logistics',
  risk: 0,
  targets: 'allies',
  page: 52,
  desc: 'A reconstruction-specific recovery action. Take time to restore morale and reduce fear.',
  effect: 'Coordinator −15 fear, +18 enthusiasm; target group −8 fear, +8 enthusiasm.'
}];
const OBJECTIVES = exports.OBJECTIVES = [{
  id: 'release',
  title: 'Free Slobodan',
  requires: [],
  groups: ['court'],
  public: 35,
  recruits: 0,
  hold: 0,
  description: 'Win the court to the movement and reach 35 public support. The court releases Slobodan.'
}, {
  id: 'inquiry',
  title: 'Open an investigation',
  requires: ['release'],
  groups: ['court', 'radio'],
  public: 45,
  recruits: 0,
  hold: 0,
  description: 'Free Slobodan, win the court and broadcaster, and reach 45 public support.'
}, {
  id: 'reform',
  title: 'Make corruption unacceptable',
  requires: ['inquiry'],
  groups: ['court', 'council'],
  public: 55,
  recruits: 0,
  hold: 0,
  description: 'Open the investigation, win the court and council, and reach 55 public support.'
}, {
  id: 'resign',
  title: 'Remove the mayor',
  requires: ['reform'],
  groups: ['council'],
  public: 60,
  recruits: 0,
  hold: 0,
  maxBase: 55,
  description: 'Win reform and the council, reach 60 public support and reduce regime base below 55.'
}];
const REGIME_TACTICS = exports.REGIME_TACTICS = [['Propaganda', 'WBRK broadcasts the government’s case, restoring legitimacy.', '96'], ['Intimidate', 'Pressure on active groups increases fear.', '107'], ['Detain', 'A visible coordinator is held temporarily; unfinished work can fail.', '102'], ['Concessions', 'Patronage restores financial support and reduces unemployment temporarily.', '24'], ['Release prisoner', 'The regime can release prisoners under public pressure.', '117'], ['Regime assembly', 'The mayor rallies institutions and public supporters.', '116']];
},"cast.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.roles = exports.leaders = exports.additions = void 0;
// Added characters are fictional reconstruction choices, not recovered AFMP scenario data.
const leaders = exports.leaders = {
  students: 'nikoleta',
  web: 'lara',
  court: 'vesna',
  council: 'mayor',
  police: 'petrov',
  radio: 'dragan',
  retail: 'milan',
  factory: 'dara'
};
const roles = exports.roles = {
  nikoleta: 'Association chair',
  ivan: 'Organizer',
  slobodan: 'Student campaigner',
  lara: 'Studio director',
  aleks: 'Presenter',
  mirna: 'Court clerk',
  mayor: 'Mayor',
  petrov: 'Police commander',
  vesna: 'Chief judge',
  milan: 'Association chair',
  dragan: 'Station director',
  dara: 'Factory representative'
};
const add = (id, name, group, side, role, bio, portrait) => ({
  id,
  name,
  group,
  side,
  role,
  bio,
  portrait,
  skills: role.includes('Editor') ? ['Writing', 'Political'] : ['Negotiation', 'Logistics'],
  profile: 32 + portrait % 5 * 7,
  influence: 42 + portrait % 4 * 8,
  status: 'available',
  until: 0,
  location: group,
  training: 0,
  fear: 30,
  enthusiasm: 60
});
const additions = exports.additions = [add('boris', 'Boris Stankovic', 'students', 'regime', 'Student treasurer', 'Supports the mayor because city scholarships pay for his studies, despite his association backing the movement.', 12), add('toma', 'Toma Nikolic', 'web', 'neutral', 'Developer', 'Wants the designers to stay out of politics and protect their jobs.', 13), add('sanja', 'Sanja Peric', 'web', 'regime', 'Account manager', 'The studio backs the students; she still depends on municipal clients.', 14), add('emil', 'Emil Vasic', 'court', 'neutral', 'Records officer', 'Wants a trustworthy court but is afraid of choosing sides.', 15), add('irena', 'Irena Djuric', 'council', 'regime', 'Budget director', 'Keeps the mayor’s contracts and loyal department heads funded.', 16), add('luka', 'Luka Simic', 'council', 'neutral', 'Junior administrator', 'Sees favors being traded but has not committed to the students.', 17), add('ana', 'Ana Ristic', 'police', 'neutral', 'Patrol officer', 'Worries that intimidating students is turning the public against the police.', 18), add('viktor', 'Viktor Babic', 'police', 'regime', 'Operations officer', 'Believes the commander’s promise that loyalty protects careers.', 19), add('jelena', 'Jelena Stojic', 'radio', 'neutral', 'News editor', 'Needs a credible reason to challenge her station’s official line.', 20), add('nenad', 'Nenad Petric', 'retail', 'regime', 'Contract supplier', 'Profits directly from city purchases and favors the government.', 21), add('mila', 'Mila Lazic', 'retail', 'neutral', 'Shop owner', 'Cannot afford a long boycott, but is tired of paying for political favors.', 22), add('goran', 'Goran Kovac', 'factory', 'regime', 'Sales director', 'The factory is unaligned; he backs the mayor to protect public contracts.', 23), add('leila', 'Leila Hadzic', 'factory', 'neutral', 'Shift representative', 'Wants safer work and steady pay before committing her coworkers.', 24), add('vera', 'Vera Pavic', 'public', 'neutral', 'Neighborhood voice', 'One resident’s perspective, not a leader or representative of the whole public.', 25), add('stefan', 'Stefan Milic', 'public', 'regime', 'Local resident', 'Credits the government for his family’s livelihood. Does not speak for everyone.', 26), add('nadja', 'Nadja Ilic', 'public', 'neutral', 'Local resident', 'Wants convincing results before backing either side.', 27)];
},"entertainment.js":function(require,module,exports){"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.entertainment = void 0;
const entertainment = exports.entertainment = {
  scenario: {
    id: 'lovelace',
    title: 'The House of Lovelace',
    city: 'Westhaven',
    movement: 'Open Stage',
    regime: 'Lovelace’s Empire',
    days: 730,
    summary: 'You were the next star of Lovelace’s entertainment empire. You refused to destroy another artist for him. Now his labels, touring companies, media allies and money men want you erased. Organize the people who keep his empire running and take away his power.',
    source: '',
    victory: 'Lovelace is out. The coalition has kept his allies from taking back control.',
    briefing: 'Raven: Your tour is canceled. Your album is locked. Lovelace thinks you will come crawling back. First, get the Stagehands Guild behind us and protect our communications. Their crews run every major show in this city. That is our edge. Camille can reach his insiders. Anderson can reach the stars. Choose who to send and where to apply pressure.'
  },
  groups: {
    students: ['Open Stage Coalition', 'ARTISTS', 'Musicians building a career outside Lovelace’s rules. Raven leads the coalition, but not every member wants to risk their label deal.'],
    web: ['Stan Union', 'FANS', 'Editors and fan organizers can spread independent releases. Some still rely on paid campaigns from the empire.'],
    court: ['Universalish Music & Pictures', 'LABEL', 'Labels, studios and catalog distributors control releases, film roles and artists’ income. Camille is an insider. Turning staff and artists against the machine can stop its output.'],
    council: ['House of Lovelace', 'EMPIRE', 'Lovelace’s holding company connects ownership, political favors and the Scammy Awards board. Its leaders can replace Lovelace with another loyal executive unless the coalition breaks that arrangement.'],
    police: ['Live Notion & Ticketmonster', 'LIVE', 'A powerful promoter that controls desirable bookings. Withdrawing from its circuit can open space for rival venues.'],
    radio: ['M-TeeVee & Snitchify', 'PULSE', 'Radio, playlists and entertainment coverage. Anderson’s personal support for independent artists conflicts with the network’s allegiance.'],
    retail: ['Goldman Stacks Partners', 'BRANDS', 'Banks, luxury sponsors and investors finance the empire’s expansion. They can survive bad headlines; losing paying audiences and reliable productions makes them reconsider.'],
    factory: ['Stagehands Guild', 'VENUES', 'Arena crews, film workers, drivers and touring musicians. Every premiere and world tour needs their labor. Some members still profit from exclusive empire contracts.'],
    public: ['The Audience', 'PUBLIC', 'Famous audience voices have competing loyalties. They can influence fans but none commands the entire public.']
  },
  districts: ['Studio Quarter', 'Media Row', 'Live District', 'Executive Heights'],
  people: {
    nikoleta: ['Raven', 'Coalition lead', 'Organizes performers and crews against the man who can erase their careers with one call.'],
    ivan: ['The Player', 'Artist & organizer', 'Moves between Raven, Camille and Anderson, choosing which institutions to challenge next.'],
    slobodan: ['Billie Eyelash', 'Sidelined artist', 'Refused Lovelace’s loyalty demand and lost a world tour. Securing a worker-backed foothold lets her organize with you.'],
    lara: ['Mika Stream', 'Fan-network director', 'Turns scattered fan communities into an organized audience.'],
    aleks: ['Anderson Park', 'Artist & guest presenter', 'Uses his access at Pulse to challenge the industry’s carefully managed public image.'],
    mirna: ['Camille', 'Artist-relations adviser', 'Works at Universalish Music & Pictures but supports artists keeping their rights and releasing music independently.'],
    mayor: ['Lovelace', 'Empire chairman', 'Maintains control through labels, promoters, broadcasters and sponsors.'],
    petrov: ['Damon Cross', 'Promoter chief', 'Protects the exclusive booking circuit that makes Live Notion & Ticketmonster valuable.'],
    vesna: ['Celia Voss', 'Label president', 'Puts Crown’s catalog and release control ahead of artist independence.'],
    milan: ['Miles Sterling', 'Sponsorship director', 'Keeps brands attached to the empire by promising exclusive access to stars.'],
    dragan: ['Opal Winfree', 'Network president', 'Trades favorable coverage and playlist access for industry favors.'],
    dara: ['Queen LaTeefa', 'Workers’ guild chair', 'Will back an independent circuit if artists and crews can make it work.'],
    boris: ['Drayke', 'Signed artist', 'Belongs to the independent artists’ group but still backs Lovelace because his label deal pays the bills.'],
    toma: ['Anthony Fantunno', 'Community moderator', 'Wants fans to keep their independence from both companies and celebrity factions.'],
    sanja: ['Perez Hiltop', 'Campaign manager', 'Works inside the fan network while taking paid work from Lovelace’s brands.'],
    emil: ['Frank Lotion', 'Recording artist & studio insider', 'Sees albums held back and artists kept waiting, but fears losing his position.'],
    irena: ['Iris Vale', 'Finance director', 'Keeps the empire’s subsidiaries tied together with money and ownership.'],
    luka: ['The Weekday', 'Film star & executive guest', 'Knows who depends on whom, but is not yet ready to leave the empire.'],
    ana: ['Dua Lingo', 'Touring star', 'Wants crews paid and dislikes punishing performers for playing independent venues.'],
    viktor: ['Victor Hayes', 'Booking director', 'Makes sure major dates stay inside Live Notion & Ticketmonster’s exclusive circuit.'],
    jelena: ['Tyler, the Curator', 'Artist & guest editor', 'Will cover an independent success if she can defend the story to her boss.'],
    nenad: ['Noah Price', 'Brand account lead', 'Sells sponsors exclusive access to the empire’s stars.'],
    mila: ['Maya Flores', 'Brand strategist', 'Questions whether the empire’s stars still deliver the audience brands pay for.'],
    goran: ['DJ Khaledonia', 'Festival producer', 'His association is unaligned, but he supports Lovelace to keep major touring bookings.'],
    leila: ['Missy Voltage', 'Producer & crew organizer', 'Will support a new circuit if workers get reliable pay and a say.'],
    vera: ['Arianna Venti', 'Singer & audience voice', 'Likes independent music but has not joined a campaign. One audience perspective.'],
    stefan: ['Justin Timberlakehouse', 'Actor & empire loyalist', 'Defends Lovelace’s stars and distrusts the independent campaign. One audience perspective.'],
    nadja: ['Taylor Drift', 'Stadium star & audience voice', 'Cares about affordable shows and artists treating audiences well. One audience perspective.']
  },
  objectives: [{
    "id": "release",
    "title": "Survive the blacklist",
    "requires": [],
    "groups": ["factory"],
    "public": 30,
    "recruits": 0,
    "hold": 0,
    "contact": "Raven",
    "edge": "Their labor keeps Lovelace’s arenas and film sets running.",
    "description": "Raven: Win the crews before asking them to risk their jobs. Edge: Their labor keeps Lovelace’s arenas and film sets running. Requirements: 30 audience support; Stagehands Guild aligned with the movement."
  }, {
    "id": "insiders",
    "title": "Split the inner circle",
    "requires": ["release"],
    "groups": ["court"],
    "public": 40,
    "recruits": 2,
    "hold": 0,
    "contact": "Camille",
    "edge": "His own staff know which deals hold the empire together.",
    "description": "Camille: Recruit two empire or undecided insiders and win trust inside Universalish. Edge: His own staff know which deals hold the empire together. Requirements: 40 audience support; Universalish Music & Pictures aligned with the movement; 2 recruited insiders."
  }, {
    "id": "inquiry",
    "title": "Break the public silence",
    "requires": ["insiders"],
    "groups": ["radio"],
    "public": 60,
    "recruits": 2,
    "hold": 0,
    "contact": "Anderson",
    "edge": "The Scammy Awards need the performers more than the performers need one trophy.",
    "description": "Anderson: Make stars and broadcasters stop covering for Lovelace. Edge: The Scammy Awards need the performers more than the performers need one trophy. Requirements: 60 audience support; M-TeeVee & Snitchify aligned with the movement; 2 recruited insiders."
  }, {
    "id": "finance",
    "title": "Cut the money pipeline",
    "requires": ["inquiry"],
    "groups": ["retail"],
    "public": 65,
    "recruits": 2,
    "hold": 0,
    "contact": "Raven",
    "edge": "Sponsors pay for audiences and reliable shows; coordinated refusals threaten both.",
    "description": "Raven: Make Goldman Stacks stop financing the empire. Edge: Sponsors pay for audiences and reliable shows; coordinated refusals threaten both. Requirements: 65 audience support; Goldman Stacks Partners aligned with the movement; 2 recruited insiders."
  }, {
    "id": "reform",
    "title": "Strip his protection",
    "requires": ["finance"],
    "groups": ["police", "court"],
    "public": 70,
    "recruits": 3,
    "hold": 0,
    "contact": "Camille",
    "edge": "Separate institutions can refuse his orders together. A lone defector is easy to punish.",
    "description": "Camille: Turn the touring gatekeepers and the studio machine against him. Edge: Separate institutions can refuse his orders together. A lone defector is easy to punish. Requirements: 70 audience support; Live Notion & Ticketmonster, Universalish Music & Pictures aligned with the movement; 3 recruited insiders."
  }, {
    "id": "resign",
    "title": "Remove Lovelace",
    "requires": ["reform"],
    "groups": ["council"],
    "public": 75,
    "recruits": 3,
    "hold": 0,
    "contact": "Anderson",
    "edge": "His board will abandon him when keeping him costs more than losing him.",
    "description": "Anderson: Force the holding company to remove its chairman. Empire base must fall below 30. Edge: His board will abandon him when keeping him costs more than losing him. Requirements: 75 audience support; House of Lovelace aligned with the movement; 3 recruited insiders."
  }, {
    "id": "future",
    "title": "Stop the replacement takeover",
    "requires": ["resign"],
    "groups": ["council", "factory", "retail"],
    "public": 75,
    "recruits": 3,
    "hold": 42,
    "contact": "Raven",
    "edge": "Shared control keeps another Lovelace from buying the same throne.",
    "description": "Raven: Keep the workers, board and financiers with the movement for 42 consecutive days. Empire base must stay below 30. Edge: Shared control keeps another Lovelace from buying the same throne. Requirements: 75 audience support; House of Lovelace, Stagehands Guild, Goldman Stacks Partners aligned with the movement; 3 recruited insiders."
  }],
  tactics: {
    meet: ['Meet With', 'Meet an institution’s decision-makers to build support for your movement. A successful meeting does not automatically make their group join you; allegiance changes only when its support and fear conditions are met.'],
    fundraise: ['Fundraise', 'Ask allied artists or fan organizers to fund the independent campaign.'],
    train: ['Train (Movement)', 'Prepare artists, fan organizers and crews for coordinated action.'],
    community: ['Community Work', 'Help an institution’s community with practical work and reliable support.'],
    message: ['Craft Message', 'Build a clear message around fair access, artist ownership and real alternatives.'],
    petition: ['Petition', 'Gather artists, fans or industry workers around the selected demand.'],
    press: ['Press Conference', 'Use a credible artist or spokesperson to put the demand in front of the audience.'],
    recruit: ['Recruit Character', 'Persuade a person to back the independent movement, even if their employer still backs Lovelace.'],
    boycott: ['Boycott', 'Withhold audience spending from a sponsor or an economic partner. Lost income pressures its allegiance but can hurt workers.'],
    strike: ['Strike', 'Artists and workers pause their cooperation. Local support matters; people who need the next paycheck cannot hold out forever.'],
    protest: ['Organize Concert', 'Gather a crowd to show audience support for a concrete demand. A well-prepared team is more effective.'],
    noncooperation: ['Noncooperation Campaign', 'Artists, staff or partners refuse routine cooperation with the target. The empire loses the access and revenue it depends on.'],
    communications: ['Upgrade Communications', 'Improve secure coordination and direct contact between artists, fans and crews.'],
    rest: ['Recover & Regroup (Custom)', 'Take time to recover from pressure and rebuild confidence.']
  }
};
}};const cache={};function load(id){id=id.replace(/^.\//,'');if(cache[id])return cache[id].exports;const module=cache[id]={exports:{}};modules[id](load,module,module.exports);return module.exports;}export const runtime=Object.assign({},load('engine.js'),load('data.js'),load('simulation.js'),load('annual.js'),load('rules.js'));
