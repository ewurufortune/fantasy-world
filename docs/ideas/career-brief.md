# Essential Popstar 2: player career (30 chapters)
The chronology/source notes below remain useful, but the initial one-choice writing formula was rejected. Follow [the drama revision contract](career-drama-revision.md) for personal conflict, escalating stakes and repeated player involvement. Do not copy the original chapter structure merely because it passes the technical tests.
Source: /Users/mac/Downloads/celebrity-progression.xlsx. Fame, Celebrity, Star quality sheets, rows 8–14. Three independent progressions stage 0–6. Fame is recognition, celebrity interest in private/public persona, star quality attention-holding presence. Neither fame nor scandal implies good performance.

## Authoring contract
Create named export CAREER_ACT_ONE/TWO/THREE from src/story-mode/career/act-one.mjs etc. Import {mission,p,m,h,l,team,support} from '../quest-authoring.mjs'. Use mission(...) then spread metadata onto result. Each chapter stable id career-01 .. career-30, arc:'career', chapter:number, careerTime:'Year N · ...', venue: concrete venue/event name, sourceStage: textual explanation of source dimension, careerReward:{fame:20,celebrity:20,craft:20} approximate gains (vary gains per chapter, aim around 600 each across 30). careerReward includes optional negative values for setbacks. Actual stage ranges will use authored calibration. Each route may include careerDelta:{fame:...,celebrity:...,craft:...}, persisted and applied at completion. All routes progress story; success has costs, alternatives must not be cosmetic. Intro 5–9 lines, encounter 5–8, EACH route 6–10 lines + outcome reaction 4–7 lines. Chapters can add extra scene blocks if worthwhile but no busywork. Two choices, use original tactic names from TACTICS; NO reward quantities in choice labels. Some selfish rewards bonus coins/xp. Do not add UI or engine changes.
Use existing locations: office, cafe, street, bedroom, club, recording, rehearsal, musicvideo, backstage, rooftop, livingroom, podcast, talkshow, tourbus, hotel, redcarpet, awards, stage. Stage ONLY for explicit performance with cast:[], scene:{performance:true}. If performance needs other character talking put conversation backstage before/after. Nonperformance max two NPCs plus player; only one NPC in livingroom/hotel/bedroom. No standing on furniture. New generated scenery optionally scene:{scenery:'open-mic'} for club or scene:{scenery:'press-room'} for office; camera/background integration handled by parent. Most existing assets should be reused.
Existing manager is Martin Vale, already met. NEW recurring fictional roles (parent supplies appearances): booker='career-jo' (Jo Mercer, The Lantern booker), peer='career-nia' (Nia Reed, singer/writing partner), producer='career-eli' (Eli Sato, recording producer), publicist='career-cass' (Cass Bell, publicist), exec='career-vera' (Vera Cole, Meridian Records director), host='career-malik' (Malik Price, Pulse FM/interviewer), agent='career-leona' (Leona Grant, live agent), star='career-sol' (Sol Vega, established singer), critic='career-imani' (Imani Ford, critic/documentarian). Use only relevant cast keys; helper dynamic recruited group member. Introduce names and jobs naturally on FIRST appearance (recap if gap). No random A-list favors, no generic unnamed awards. Fictional institutions safe for scandal. Real innocuous landmarks/event labels only if known; fictional recurring named honors preferred, not inventing factual real-world eligibility rules.

## Continuity spine / chronology
Your first single is "Last Bus Home"; first EP "Room for One"; debut album "After the Last Bus"; later reinvention "Open Windows". Background/specialty may differ, but this is an offered music career strand; do not assume gender, race, family trauma, sexuality, earlier fame or specific age. Player uses {player}; manager {mentor}; dynamic helper {helper}.
Choices use direct request and reactions. Simple for kids/teens, plain causality. Read docs/ideas/dialogue-guide.md. No profanity, stereotype humor, repetitive fragments, artificial quips, numbered admin errands. Target emotional specificity, embarrassment, joy, resentment, ambition, loneliness, betrayal and relief. No sexual exploitation plots in this career strand. Existing side events stay separately.
Carry facts from preceding main events; avoid assuming a particular prior branch. Lines may include condition:{quest:'career-XX',choice:'id',yes:'text',no:'text'} with ordinary fallback text; parent implements condition evaluation. Routes' after lines may set distinct consequences. Minimum 6 major later callbacks to choices across 30 chapters. Use same choice ids when known or consult previous writer. Outcome effects should be reflected narratively; earned career tokens set via careerReward not fake mechanical song catalog inserts.

Ch01 Year1Jan The Lantern open mic: unknown, slot nearly lost to known regular; Jo allows choice rehearsal/short stripped set; modest 12 listeners and return slot.
02 Y1Feb first home recording Last Bus Home with Nia/Eli; credit versus cheapest shortcut; publish actual first independent single (story record).
03 Y1Mar Pulse FM local session Malik; bus-ride song introduced, live anxiety; small recognizable audience.
04 Y1Apr THREADS Westhaven pop-up look; team/fashion collaborator if recruited; memorable identity versus sponsor control.
05 Y1Jun Night Shift Sessions niche webcast: skill/connection, not instant viral.
06 Y1Sep The Lantern paid return: mic failure, earn repeat audience, confidence.
07 Y2Jan Room for One EP preview; collaborate and share billing vs hog spotlight, Nia remembers.
08 Y2Mar Turntable Notes niche review; criticism hurts; can improve work or dramatize response.
09 Y2Jun Harbor Lights festival small stage; face unfamiliar crowd; onstage moment spreads.
10 Y2Aug clip circulation edited into mockery; stop being known only for glitch; live response sets next chance.
11 Y2Nov Sol Vega support slot audition; must show why clip earned invitation and constraints.
12 Y3Feb five-city support tour; rude larger-star crowd and actual skill development.
13 Y3May Backseat with Malik podcast: personal-life interest vs chosen boundary; not fame=talent.
14 Y3Aug Meridian Records offer Vera; control/cash specific plain tradeoff.
15 Y3Nov After the Last Bus debut album launch; established small fanbase/production work; naming credit partner.
16 Y4Feb Prism Music Awards newcomer nomination (explicit fictional awards); can lose nomination outcome yet gain performance respect, no purchased win.
17 Y4May first solo 1800-capacity show at Rialto; demand miscalculation/refunds or downsize; no magic sell-out.
18 Y4Sep Sol duet on Signal Live broadcast; credit/billing choice carries tour callback.
19 Y5Jan leaked unflattering rehearsal / betrayal; specific incentive publicist; fame up while hurt.
20 Y5Apr Maison Vela fashion gala invite; persona sought, boundaries vs strategic photo; player now mainstream, not assumed billionaire.
21 Y5Aug first international Neon Harbor Tokyo show; audience doesn't know patter; cultural humility not stereotype.
22 Y6Mar cross-border duet recorded with Sol; Open Windows experiment; show earned distinctive performance.
23 Y6Oct sold-out Meridian Arena headline (fictional venue unrelated records clarify); peak then burnout.
24 Y7Feb pause & documentary with Imani; persona attraction, choose boundaries vs exposure; career reversal and recovery not immediate.
25 Y8Apr Open Windows live return at Glasshouse Theatre; no guaranteed comeback, audience reaction earned.
26 Y9Jun ownership of Lantern residency / mentor young artist; credit callback to Nia; power used not just awarded.
27 Y10Nov Prism Album of Year Open Windows live collection; loss/win nuances, sustained merit; no automatically all branches win.
28 Y12Jul new generation discovers Last Bus Home (anniversary); must bridge years, changed audiences.
29 Y14Sep founding Lantern Fund live night and archive, power to open doors with hard choice about billing; don't cheapen final peak.
30 Y15Nov Prism lifetime tribute + live last song, household familiarity earned time, distinct route ending shaped by ambition/relationships, top without every trophy. Return to bus-song origin. Epilogue scene and definite end, not cliffhanger to nonexistent31.

Review: writers do NOT score their own chapters. A separate agent will score each clarity, emotional investment, plausibility/earned progression, specificity, player agency, continuity, non-lazy staging (1–5, 5 best). Include actionable faults and revision verification. No unsupported perfect ratings.
