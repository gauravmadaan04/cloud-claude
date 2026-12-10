# Open checks

Points the research and fact-check passes could not settle, kept close to how the researchers wrote them.
Each is a good first contribution: confirm or correct it against a primary source, then edit `data/` and open a pull request.
Amounts written "Rs" mean rupees. "I" or "my" means the research pass that wrote the note; "the checker" means the
independent fact-check pass; "the brief" means the research instructions.

## Found in the final review

- Two entries (Amma canteens, urban job guarantee) take Census 2011 urban populations from a Wikipedia list that copies the census tables. Replace it with an official census or ministry table (the official sites refused automated downloads).
- Swachh Bharat Mission (Urban) 2.0: a research note said new works must finish by 31 March 2027, but it came from a garbled scan. The site now says to check the deadline. Confirm the date.
- Mo Bus: the 'heavy' rating rests on a researchers' upper bound (about ₹48,000 crore a year) that overstates the cost. A careful all-India estimate is still needed.
- Fare-free buses for women: no all-India new-money figure is given (the gross cost estimate is about ₹80,000 crore a year). A net figure after existing bus subsidies is needed.
- Odisha Mamata: the new-money figure (₹1,700 crore) covers only second-born boys, whom the central scheme leaves out. Check it against current PMMVY rules.
- SHE Teams: the national cost scales Hyderabad's ₹1 crore a year by population (about ₹23 crore). Smaller cities may need a minimum unit, so the real figure may be nearer ₹53 crore.
- Women's cash transfers: the one impact study is an EAC-PM working paper by SBI economists, not peer-reviewed. Replace or add stronger evidence when it appears.
- Kanyashree: whether West Bengal's new government (2026) keeps the scheme unchanged was not confirmed.
- Approval surveys (Haryana feeders, Jharkhand ration biometrics) are shown as 'How people rated it', not as vote evidence. Add election studies where they exist.
- Vote estimate: the research pass on votes was stopped before it set the ranges, so the editor set the rise in support for each kind of policy from the 33 studies it had collected (data/votes.json). Safety, faster services, rules and reserved seats have no direct studies and borrow cautiously from local works. A researcher should review the ranges and add Indian studies as they appear.
- Vote estimate: the 'size of the change' weights (a new benefit counts in full, a better version half, a small improvement one fifth) and the credit values (state-branded 0.9, shared 0.5, back-office 0.25) are editorial judgements based on the studies cited on the Method page. Challenge any that look wrong for a given idea.
- Vote estimate: each idea's share of voters is the share for all of India. In a given state the share can be higher or lower (more ration-card holders, fewer government schools), and some states already run a version, so their extra gain is smaller.
- Vote estimate: several reach figures rest on the research pass's own assumptions (children per household, how many families use a service, the share of people with high blood pressure who would get home delivery). Each is stated in the idea's 'How we worked this out'.
- New ideas: only 8 were researched before the research pass was stopped. Candidates not yet checked: reading glasses for adults over 40 (Telangana's Kanti Velugu eye camps are reported to have given free glasses statewide, so it may belong among state ideas instead), school eye tests with free glasses, hearing aids for older people, and paying farmers not to burn stubble (a Punjab trial).

## Money, timing and politics: agri and env

- r2_env_agri.json (Surat ETS, Gujarat audits, Mission Kakatiya, Bhavantar, Bihar APMC, Sikkim, Delhi EV) has no fact-check; its numbers were used as given and marked 'measured' only where its source measured them.
- Jyotigram: the claim that the remaining 31,119 feeders are already sanctioned under RDSS (Rs 40,509 crore) rests on search-snippet copies of a dead Rajya Sabha link (per factcheck). RDSS extension to FY2028: Power Line (Jul 2026) says 'expected'; an IMPRI note says granted. Confirm.
- Jyotigram pays_back uses Gujarat's before-after subsidy fall (US$788m to US$388m); good monsoons and wider power reforms explain part of it. Strain kept at 'light', not 'pays-for-itself', because the national saving estimate (about Rs 4,900 crore a year vs Rs 41,000 crore one-time) rests on an unverified 50% farm-share assumption.
- MSKVY rated 'pays-for-itself' on IRMA's maximum-saving estimate from measured tariffs (Rs 3 vs Rs 5.4 average purchase cost), not audited discom accounts; future grid prices may narrow the gap. PM-KUSUM's validity after March 2026 was not confirmed (PIB, 24 Mar 2026, still describes Component C assistance in the present tense).
- Odisha new_money_cr 4,150 assumes ten states each run a mission of Odisha's 2026-27 size (Rs 415 crore); the 'ten states' is my assumption, not a sourced figure.
- APFAMGS new_money_cr 1,200 is one Atal Jal-sized tranche (Rs 6,000 crore over 5 years). Whether Atal Bhujal was renewed or expanded after March 2025 is unconfirmed (a Feb 2026 news report of a Rs 8,200 crore expansion to 5 states could not be opened).
- Mission Kakatiya: 'about Rs 22 lakh per tank' is my division of CAG's Rs 2,395.35 crore by 10,792 works in 15 sampled divisions; strain 'moderate' is a judgement since national tank counts were not checked. RRR (PMKSY) funds only water bodies of 2 ha or more, so many small tanks may not qualify.
- Delhi EV rated 'heavy' by judgement (Rs 15,000 crore to March 2030 for one city); Delhi's actual 2020-24 spending was not verified. PM E-DRIVE e-2W subsidy ended 31 July 2026; e-3W runs to 31 March 2028 (Autocar Professional, citing a notification).
- Bhavantar rated 'moderate' by judgement: one state, one season cost over Rs 1,727 crore and the bill is open-ended. PM-AASHA's 15%-of-MSP central cap applies to notified oilseeds under PDPS (PIB, Sept 2024); its funding was approved to 2025-26, and the cycle after that was not checked.
- Punjab lesson: the crop residue management route rests on a GKToday report of Punjab's 2026-27 action plan (Rs 600 crore, subsidies 50%/80%); the central scheme's exact name and cost-sharing were not verified on an official page.
- AP natural farming: the 10.6 lakh farmers figure is 2022-23 (factcheck fix). The 'about Rs 18,000 per farmer' in new_money_note is a rough division of outside money by farmers reached, ignoring state spending and timing.
- Karnataka UMP: the user-fees route (existing mandi fees cover platform running cost) has no source; platform cost is unknown.
- VB-G RAM G routes rest on news reports (Upstox on the notified list of works; The Pioneer on the joint Jal Shakti-Rural Development letter), not the gazette text.
- politics.evidence left empty for all 15 entries, as the research files hold no sourced electoral evidence.

## Money, timing and politics: edu and women

- Task message said 'Goa pink autos cost ₹5.94 crore'. Per the fact-check, ₹5.94 crore (200 × ₹2.97 lakh) is Amritsar's 90%-subsidy pink e-autos, not Goa's; the Amritsar figure is used. No Goa cost was found.
- women-cash-transfers: blocks use the EAC-PM Working Paper 52/2026 (DiD on SBI account data: balances +84%, spending +46% in Maharashtra) in line with the fact-check's B grade for money outcomes. Authors are SBI economists; bank flows only, not household welfare; not peer-reviewed. Effects on work, health, nutrition remain unmeasured. The editor may want to soften the 'lesson' framing.
- fare-free-bus-travel-women: graded 'heavy' on per-state costs (Karnataka ₹5,300 crore, Andhra ₹3,095 crore, Tamil Nadu ~₹2,600 crore a year 2021-24 and ₹6,000 crore costed for 2026). An all-India total was not computed (depends on fleets); 'would likely pass ₹25,000 crore' is a judgement. Tamil Nadu's ₹6,000 crore period is not stated in the source.
- new_money_cr left null where an all-India count was not available: Kanyashree, Pudhumai Penn, Mamata, women police stations, pink vehicles, cash transfers, fare-free buses, the two lessons (MP, Haryana). The arithmetic in new_money_note uses only researcher-sourced inputs.
- Kanyashree strain 'moderate' is a judgement: West Bengal spends about ₹556 crore a year; a universal national copy at full take-up could reach about ₹29,000 crore a year (93 lakh girls × ₹31,000), so the real figure depends heavily on income limits and take-up.
- Mamata: 2.56 crore births a year comes from the precedents researcher (SRS 2024 CBR × projected population), not opened by me. PMMVY 60:40 / 90:10 sharing and amounts were confirmed on the WCD PMMVY page (entry source s5).
- Samagra Shiksha route: the ₹6,000-a-year transport support for secondary pupils and the anganwadi/ECCE training provision come from a 2021 report of the Samagra Shiksha 2.0 approval (2021-22 to 2025-26). samagra.education.gov.in did not resolve from this session, so the 2026-31 norms (and whether bicycles or volunteer stipends are allowed) need checking. The ITK and Saksham Anganwadi routes have no guideline citation (source_url null).
- Saksham Anganwadi and Poshan 2.0 route for the preschool facilitator would need a change in the central staffing norm (one worker + one helper per centre today); it is phrased as a request, not an existing entitlement.
- Pudhumai Penn 'reallocation' route (marriage-assistance scheme converted into the higher-education scheme) is sourced only to GKToday (a low-quality page that also misstates eligibility). The official Tamil Nadu press release (kygcms.tn.gov.in, pr290723) could not be opened (connection reset / 503), and myscheme.gov.in still lists a 'Marriage Assistance Scheme II'. Check before publishing.
- Nirbhaya Fund amounts (Safe City 8 cities ₹1,349.58 crore; women help desks ₹157.49 crore for 10,000 stations; UPSRTC women's safety ₹80.92 crore; BMTC training of women drivers ₹33.64 crore) are 'disbursed since inception' in a PIB annexure of July 2022; later totals will be higher.
- DMF route cites a Drishti IAS summary of the 2024 PMKKKY guidelines (70% to high-priority sectors incl. health and education); the official guideline PDF (Goa DMG copy) returned 403. Nutrition/kitchens under 'health and education' is a reasonable reading but not quoted from the guideline.
- tn-cm-breakfast-scheme: the state's reported -63% hospital admissions is deliberately NOT used as a benefit (fact-check: third-hand, unpublished SPC report, figures may predate the scheme).
- tn-anganwadi-preschool-facilitator: pays_back left null because the 13x benefit-cost and '8% tax recoup' are projections, not measured savings; they appear as 'expected' long-term benefits with the source.
- politics.evidence is [] for all 16 ids, as instructed; the research files hold no sourced election evidence. Watch-out lines avoid naming parties or leaders; the 'substandard cycles' remark is attributed only to 'West Bengal's new chief minister' (FPJ, Sept 2026, entry source s4).
- visible_months is a judgement: panchayat 30 (next panchayat poll, timing varies by state); Haryana ABAD 216 (the ₹25,000 payout came 18 years after birth); MP Shaala Gunvatta 12 (nothing visible beyond dashboards).
- Bicycle unit cost: West Bengal's 2026 Sarathi distribution (12.59 lakh bicycles worth ₹508 crore, about ₹4,000 each, FPJ) sits inside the ₹3,000-5,200 range used.
- Web searches used: 4 of 8.

## Money, timing and politics: gov

- VB-G RAM G: the PIB backgrounder (11 May 2026) gives the 2026-27 central share (₹95,692 crore), total outlay above ₹1.51 lakh crore and admin spending raised from 6% to 9%, but not the Centre:state ratio or whether admin money may pay bank agents or call centres; check the Act/guidelines before publishing those 'how' lines (AP Smartcards, Bihar e-FMS, Telangana).
- VB-G RAM G covers rural households only, so urban-employment-guarantee is funded from state budgets; this is stated in its routes.
- RDSS guidelines (Jan 2022) cover FY2021-22 to FY2025-26. Check whether RDSS was extended past March 2026 before using it as a live route (Haryana MGJG, Nagaland).
- SASCI working women's hostels (TN entry): Construction World's headline says 'Rs 500 billion' (₹50,000 crore), which looks like a conversion error; other reports say ₹5,000 crore. No amount is used in the entry; confirm the figure from the Lok Sabha reply before quoting one.
- Politics evidence: no electoral evidence was researched. Three entries carry users' approval surveys from the research files (AP Smartcards 90%/93% preferred; Jharkhand 44% vs 93% favourable; Haryana 76% reported better supply), each labelled 'not votes'. Drop them if the site wants evidence to mean elections only.
- chhattisgarh-pds-reforms: why_it_worked says the Chief Minister acknowledged a by-election loss was due to the PDS; no source for this was found in the files (not in Dreze & Khera 2015 or the Governance Now piece). Not used.
- chhattisgarh-pds-reforms: pays_back cites the state food secretary's presentation (CORE PDS pilot: issues fell 5% BPL, 40% APL). These are government figures, not an independent evaluation.
- andhra-pradesh-high-social-pensions: the ₹4,000 amount in the pitch rests on GO Ms 43 (not opened by anyone; portal unreachable). The Telangana Today source confirms 62.47 lakh pensioners and ₹33,000 crore a year but not the amount.
- delhi-doorstep-delivery-services: a search result (PTI, 4 July, year not shown, page not opened) says the scheme paused when the 1076 helpline agency's contract ended and a restart was planned. Status in 2026 still unverified; the watch_out mentions contract lapses as a risk.
- urban-employment-guarantee: Rajasthan's ₹8,823 was not used (fact-check: cumulative, not yearly). New-money figures use the fact-check's annualised ₹6,700 per job-card household (33 days x ₹203). new_money_cr left null because the national number of registrants is unknown.
- kerala-peoples-plan-decentralisation: Heller (2007) figures were not used (fact-check: unverifiable, draft marked 'do not cite'). 'About ₹15,000 crore' sidesteps the slide's ₹15,205 vs ₹15,025 crore inconsistency.
- jharkhand-aadhaar-biometric-pds: figures follow the fact-check's revised (Nov 2022) version, not the 2020 NBER paper; the typeset REStat 2025 article was not opened.
- bihar-sjy-graduation-ultra-poor: the 7-9 year 'self-financing' line is the authors' projection from a November 2026 working paper (not peer-reviewed), marked 'expected'. ₹84,000 per household is Bihar's 2018 budget figure.
- Illustrative national costs I computed from sourced unit costs (please sanity-check the assumptions): RTPS ₹250 crore (10 crore applications x ₹25); Delhi doorstep ₹200 crore (20 cities x ₹10 crore); Telangana calls ₹80 crore (10,000 officials x 4 rounds x ₹20,000); TN hostels ₹750 crore a year (1 lakh beds x ₹3.77 lakh over 5 years); SJY ₹4,200 crore a year (10 lakh households).
- mizoram-new-land-use-policy: strain 'moderate' is a judgement on cost per family (about ₹2.4 lakh vs ₹84,000 for Bihar's SJY) and poor results, not an all-India figure; the money was central (Additional Central Assistance).
- uttarakhand-van-panchayats: 'pays-for-itself' rests on 2002-03 cost data from one region (PNAS 2009) and holds only if forest-department costs actually fall. CAMPA money must follow approved working/management plans; check that council forests' plans qualify.
- Web searches used: 5 of 8.

## Money, timing and politics: health

- kerala-aardram-family-health-centres: strain 'heavy' rests on scaling Kerala's interview-reported allocations (₹599.7-962.55 crore a year, 2018-21; fact-check says these may be LSGD allocations and include one-time building costs) by population (Kerala about 3% of India). The national range ₹20,000-32,000 crore straddles 'moderate' and 'heavy'; a human may prefer 'moderate' if one-time costs are excluded. new_money_cr left null for that reason. The 3% population share comes from the palliative care survey paper (added to new_sources for this entry).
- kerala-community-palliative-care: ₹1,850 crore is our scaling of the researchers' derived ₹55.5 crore (1,110 projects × ₹5 lakh) by Kerala's ~3% population share; the source says the ₹5 lakh covers 'expenditure in connection with HC visits', so it is unclear whether nurse salaries are included.
- 16th Finance Commission (2026-31) discontinued sector-specific grants, so there is no separate health grant for local bodies as under the 15th FC; only the untied half of basic grants is usable. We did not check whether 16th FC rules bar paying salaries from untied grants, so routes name only kits, transport, buildings and equipment.
- DMF route for odisha-daman-malaria cites the 2015 PMKKKY rule (60% to high-priority areas incl. health care) from the Mines Annual Report 2020-21; search snippets say the January 2024 revision requires at least 70% in affected areas and high-priority sectors, but we could not open PIB/PRS pages (403) to confirm.
- odisha-daman-malaria: the ₹22-60 crore per full round is our arithmetic (10 lakh people × US$3-8, at the protocol's own rate of ₹10 crore = US$13,33,591, about ₹75 per dollar). It suggests the ₹10 crore budget understates the real cost, as the fact-check also noted.
- tamil-nadu-medical-services-corporation: rated 'light', not 'pays-for-itself', because no audit or study measures how much TNMSC saves the state compared with the old system; the documented items are management-fee surpluses (BMJ Open 2013), savings used for scanners (LSHTM 2011, no amount) and Rajasthan's self-reported prices. Upgrade only if a measured saving is found.
- gujarat-chiranjeevi-yojana: no source on political fallout was found or researched (per brief); the JSY route has no source in this entry (the fact-check flagged JSY as unsourced). The ₹128 crore total is our arithmetic (8 lakh × ₹1,600).
- For the politics agent: TNMSC source s4 (The Quint, 'Rajasthan elections and the politics involved in healthcare', 2018) may hold election-related claims about Rajasthan's free medicine scheme; Aardram source s1 (Public Health Action 2023) records interviewees saying local governments saw better FHC buildings as having 'political utility'. Neither is election evidence; politics.evidence was left empty for all ids.
- kerala-confidential-review-maternal-deaths and tamil-nadu-public-health-cadre: maternal death rates (Kerala 30, TN 35, India 88; SRS 2021-23) are cited to The News Minute per the fact-check; neither programme can be credited alone for them, which the benefit texts say.

## Money, timing and politics: health and edu

- Ids covered: all 7. Strain: TaRL light, Mohalla clinics light, MTM light, Innuyir Kappom light, KCR Kit moderate, Kerala KITE moderate, Meghalaya light.
- Strain for TaRL, MTM, Kerala and Meghalaya is a judgement: no budget or unit cost was found for any of them (new_money_cr null). MTM 'light' rests on NHM's NP-NCD already funding screening and free medicines; Kerala 'moderate' because equipping all government classrooms would be large even if phased.
- Mohalla new_money_cr 2,100 is an upper bound from the compiled impact (8,700 clinics × ₹23.71 lakh, 2019-20 prices). PIB (Dec 2025) shows NHM approved ₹3,051 crore for Arogya Mandirs in 2024-25 but states spent ₹1,211 crore; that underspend is why it is rated light.
- Innuyir new_money_cr set to 0 because the national scheme (PM-RAHAT) has paid since May 2025 from the Motor Vehicle Accident Fund; the size and adequacy of that fund were not checked.
- KCR Kit new_money_cr 21,000 is an upper bound (cash ₹18,000 crore + kits ₹3,000 crore); the part already covered by PMMVY and JSY was not worked out. It sits near the 'heavy' line (₹25,000 crore).
- The 16th Finance Commission (2026-31) dropped the 15th FC's sector-specific health grants (PRS summary), so the finance-commission route now means untied basic grants to local bodies only; used only for Mohalla clinics.
- Routes with source_url null (JSY, Samagra Shiksha ICT, capex loans, CSR, NHM maternal health) are standard purposes of those schemes but their guidelines were not opened.
- politics.evidence is empty for every id: the research file contains no electoral evidence. The watch_out notes for Mohalla clinics and KCR Kit mention, without naming parties, that both schemes were stopped or renamed after a change of government (sourced in the compiled entries).
- Search use: 7 WebSearch calls in total across both jobs (UDISE+ enrolment, road injuries 2023, Telangana KCR Kit status, NIPUN Bharat guidelines, CRS births, NP-NCD screening, 16th Finance Commission).

## Money, timing and politics: urban

- Heatwaves: DTE (2 Feb 2026) says the 16th Finance Commission RECOMMENDED adding heatwaves to the notified-disaster list; DTE (6 Feb 2026) says they 'have finally been added'. Check the government's explanatory memorandum before saying heat relief can use the full SDRF; the text here only relies on the 10% local-disaster window and on preparedness moving to mitigation funds.
- SBM-U 2.0: the July 2026 NARC minutes (copy on a West Bengal SUDA site, OCR-garbled in places) say works must finish by 31 March 2027 and a next phase is being planned. Routes for Indore, Ambikapur and Kerala say so; re-check before publishing, and prefer an official MoHUA link.
- 16th FC grant figures are from the PRS summary (₹2,32,125 crore basic grants to urban local bodies over 2026-31, half tied to sanitation/waste and/or water; 'about ₹23,000 crore a year' is my division and is shared with water). Grants need entry conditions (audited accounts, State Finance Commission).
- Mo Bus: the only subsidy figure found is ₹55 crore a year (OrissaPOST, Sept 2019, smaller fleet). Current CRUT subsidy and fare-box ratio are unknown. 'Heavy' rests on the researchers' national estimate (~₹48,000 crore a year), which the fact-check says is overstated; the label could fall to 'moderate' with better numbers.
- Indore: net new money left null because current city waste spending nationally is unknown; 'moderate' is a judgement. The 48 crore urban population is the researchers' derivation from CSE-CITIES bus ratios.
- Kochi: new_money_cr 2,500 is my upper-end arithmetic (18 cities × ₹800-1,300 crore over ~10 years + losses). The draft MoPSW scheme is marked 'Confidential', and the fact-check notes the 50% central support may apply only to the PPP part of capital.
- Odisha: World Bank NCRMP figures (US$255 million IDA, US$319 million total, closed 2018) come from the Bank's projects API record; the human project page did not render. Shelter construction cost per unit was not found, so new_money_cr is null.
- Kerala: the DAY-NRLM route has no source (Kudumbashree is Kerala's state rural livelihood mission); the Kollam ₹29 crore figure and the 35,500 HKS membership were deliberately not used.
- Telangana: VB-G RAM G permitted works were not checked for tree planting; the route says to check. The renaming (Vanamahotsavam, June 2024) and target cuts in watch_out come from the fact-check's Telangana Today links (not opened by me). The all-India ₹38,000 crore uses TNM's 'four crore' population.
- Heat: the NCDC 2024 heat-death counts were not used (unverifiable). No city budget for a heat action plan was found, so new_money_cr is null.
- Smog towers: '14% of all government spending' uses the brief's ₹86 lakh crore figure; running cost shown as a range (₹1.5 crore O&M to ~₹2.4 crore with power, DPCC via DTE).
- All politics.evidence arrays are empty: none of the research files carries sourced electoral evidence for these ten entries.

## Votes research

- Strength labels describe how well an item links a policy to votes. Items that only report an election result or a reach figure carry 'commentary', even when the fact itself is solid.
- No scheme-level causal study (difference-in-differences or regression discontinuity on vote shares) was found for any of the 26 priority policies. The 'strong' items are general studies (Uppal; Zimmermann; Cole, Healy and Werker; Baskaran, Min and Uppal; Min and Golden).
- Several Lokniti-CSDS numbers are cited second-hand through news or think-tank write-ups (Maharashtra 2024 via ISAS and Open; Jharkhand 2024 via BehanBox; Madhya Pradesh 2023 and Telangana 2023 via Oneindia; Andhra Pradesh 2024 via The India Forum; Tamil Nadu women's lead via Scroll). The original tables were not opened for these.
- Lokniti topline quotes are copied from PDF tables; spacing is flattened. Delhi 2020 is an election-eve (pre-poll) survey, and Tamil Nadu 2016 is a pre-poll survey, not post-poll. The Telangana 2023 file is labelled a survey with fieldwork 25 Nov-1 Dec 2023.
- Down To Earth gave Bihar 2010 turnout as women 59.6% and men 54.9%; another source seen gave lower figures (about 54.5% and 51.1%). The 2010 figures were left out; check ECI data before using them.
- Bihar ₹10,000 payment: the PMO says 75 lakh women were paid at launch (26 Sept 2025); Newslaundry says about 1.20 crore women got it by the election; an ISAS brief gave a much lower figure. Later instalments may explain the gap.
- SBI's Ladli Behna estimate is significant only at the 10% level; treat it as weak.
- The Tamil Nadu 10-point women's lead for the AIADMK is cited by Scroll (2019) from an earlier Lokniti-CSDS post-poll; the year (assumed 2016) was not confirmed from the original table.
- The Election Commission 'Leap of Faith' quote comes from a two-column PDF page; the quoted words were joined across columns and should be checked against the printed page. The Model Code text came from a district copy.
- Tamil Nadu 2026 seat counts come from Open magazine (final: TVK 108, DMK 59, AIADMK 47); a Business Today piece gave early trends (TVK 97). How the new government was formed was not checked.
- No Lokniti-CSDS post-poll tables were found for West Bengal 2026, Tamil Nadu 2026, Kerala 2026 or Bihar 2025; the 2026 lessons rest on results and news reports.
- The Deccan Herald figure that BJP women's vote in Madhya Pradesh rose from 43% to 50% was not used because its source was unclear.
- Voter group sizes for girls, youth and city residents are our own calculations from the quoted figures. Seniors is a 2021 projection (all people, not only voters). Farmers counts PM-KISAN payees, not all farm households. Mothers counts registered births in 2023 (2.52 crore), a little below the brief's 2.56 crore.
- The lesson 'Women now vote as much as men' is marked strong because turnout is measured Election Commission data; it makes no claim that schemes caused the rise.
- Only the 26 priority policies (plus Rythu Bandhu phone checks and Delhi odd-even) were researched; the other policies in the list have no by_policy entries and should be read as 'not checked', not 'no evidence'.
- Results for Gujarat 2007, Chhattisgarh 2013 and Haryana 2019 were not sourced separately and are not stated as facts.

## Funding research

- All central budget figures are from Union Budget 2026-27 documents (Expenditure Profile statements 4A, 4B, 18, 19, 4AA; Budget at a Glance): BE = budget estimate (allocation), RE = revised estimate, Actuals = spent.
- Finance Commission grants: Statement 18 shows ₹1,29,397 crore for states with legislature in 2026-27, while the Budget speech says ₹1.4 lakh crore; the gap is probably UTs (J&K, Delhi, Puducherry) and rounding. Health-sector and revenue-deficit grants end from 2026-27.
- 16th FC local body grants: 50% of the basic grant is untied, plus the whole performance grant, so about 60% of the total is untied (paras 10.107-10.108). PRS summarises this as '50% of the basic grant will be untied'.
- SASCI 2026-27: Statement 18 shows ₹1,85,000 crore for states plus capital transfers of ₹15,380 crore to Delhi, Puducherry and J&K; a news report said ₹2 lakh crore. The DoE guidelines link returned 404, so tied/untied split for 2026-27 is not verified.
- DMF unspent figure (about ₹47,000 crore, Nov 2024) is our arithmetic: ₹1,02,083 crore collected minus ₹54,892 crore spent. The CAG report on PMKKKY (Report 7 of 2026) could not be opened.
- BOCW cess figures are from November 2022 (minister's reply as reported by Business Standard); no newer national figure was found. The Ministry of Labour site was not checked directly.
- CAMPA transfers are 2019-20 to 2021-22; current balances in state CAMPA accounts were not found.
- Nirbhaya Fund: PIB says ₹7,712.85 crore allocated to 2024-25; a secondary source (IMPRI) gives ₹8,212.85 crore and says Safe City projects are 60:40. Not verified; we did not use it.
- MPLADS: ₹5 crore per MP per year is commonly cited; ₹3,952 crore ÷ about 788 MPs ≈ ₹5 crore is our arithmetic, not a quoted figure.
- Women's cash transfers in 2026-27 (about ₹1.98 lakh crore in 18 states/UTs) is our sum of the 'Women' column of PRS Table 14; PRS's own total for all UCTs is 'about four lakh crore rupees'.
- Savings figures: the DBT 'estimated gains' of ₹5,14,202 crore are a government claim; the ₹10,000 crore subsidy cut for MSKVY 2.0 is a projection in ADB event slides; the 82% median saving is for cancer drugs bought by the National Cancer Grid. A study of Tamil Nadu's drug procurement could not be opened.
- Funding shares that are older or second-hand: NHM 60:40 is from a 2017-18 budget brief (still widely cited); RKVY 60:40 from a 2021 PIB reply; SBM-U 2.0 shares from 2021; PM POSHAN and Poshan 2.0 from 2023 CPR briefs. The 16th Finance Commission period may bring new scheme guidelines, so shares should be rechecked in 2026-31 guidelines.
- Shares not verified from an opened source: DAY-NRLM (PIB only says the Centre and states 'jointly fund'), DJAY-S, PMKSY, AMRUT 2.0 by city size, Mission Shakti's Samarthya part, PMAY-U 2.0 state share, Nirbhaya projects. Parliament answer sites (eparlib, rsdebate) and wcd.nic.in were blocked from this machine.
- PMKSY figure (₹9,087 crore) adds two lines in Statement 4A: Water Resources ₹6,587 crore and the watershed component ₹2,500 crore. Micro-irrigation ('Per Drop More Crop') now sits under RKVY and is not included.
- Mining: an August 2026 amendment to the MMDR Act bars states from their own mining levies; states had budgeted ₹26,683 crore from them in 2026-27. This affects own-revenue plans in mineral states (PRS).
- Externally aided projects: Statement 18 (₹47,753 crore loans + ₹15,745 crore grants to states, BE 2026-27) is wider than Statement 19's list of major state-sector projects (₹54,410 crore BE 2026-27).
- Examples from news sources (Mo School 2022, Keonjhar ragi laddoos 2022, Kerala schools 2018, Indore user fees 2019, BOCW 2023) are older and should be checked for current status before publishing.
- The ADB MSKVY 2.0 slides carry an 'internal' footer but are posted publicly on ADB's events site.

## Seat margins

- Source for all 31 elections: Election Commission of India statistical reports (files "10 - Detailed Results", "6 - Electors Data Summary", "12 - AC Wise Voters Information"), downloaded as XLSX from the eci.gov.in backend on 2026-12-10. TCPD Lok Dhaba was not used: lokdhaba.ashoka.edu.in (and web.archive.org) could not be reached from this environment. No Wikipedia data used. No web searches were needed.
- Latest general assembly election per state as of Dec 2026. UP, Punjab, Uttarakhand, Goa, Manipur (due early 2027) and Gujarat, Himachal (due late 2027) therefore use their 2022 results. Only general-election results are used; later by-elections are excluded.
- Margin in votes = winner total votes minus runner-up total votes (EVM + postal; NOTA never counts as runner-up). Margin % = that margin divided by total votes counted in the seat (all candidates + NOTA), x 100. This denominator is the same one ECI uses for its per-candidate "% over valid votes + NOTA". votes_cast is the sum of these per-seat totals and matches the ECI state summary (valid votes + NOTA) for all 31 elections.
- margins_pct are rounded to one decimal; median_margin_pct and the lt1..lt10 counts are computed from unrounded margins, so a seat shown as 1.0 can count in lt1 (true value 0.95-0.999).
- Seats elected unopposed have no margin and are left out of the margin arrays and statistics (seats keeps the official total; seats_with_margin is the count used): Arunachal Pradesh 2024 had 10 BJP members elected unopposed (AC 3, 7, 13, 15, 17, 20, 23, 43, 45, 46); Nagaland 2023 had 1 (AC 31 Akuluto, BJP).
- Seats polled later are included where ECI publishes an "including" report: Rajasthan 2023 includes AC-03 Karanpur (polled January 2024), Meghalaya 2023 includes AC-23 Sohiong (polled May 2023), West Bengal 2026 uses the report including AC-144.
- Meghalaya 2023: the Detailed Results file has no NOTA rows except for AC-23, so NOTA per seat was added from the AC Wise Voters Information file; after this, per-seat totals match that file for all 60 seats (as they do for every seat in every other election).
- Checks: parsed seat counts equal the official totals in every election; per-seat totals equal ECI AC-wise valid votes + NOTA for every seat; known close results reproduced exactly: Bihar 2025 Sandesh 27 and Ramgarh 30 votes, Karnataka 2023 Jayanagar 16, Haryana 2024 Uchana Kalan 32, Delhi 2025 Sangam Vihar 344, Nagaland 2023 Western Angami 7, Maharashtra 2024 Malegaon Central 162; Tamil Nadu 2026 Tiruppattur was won by 1 vote.
- turnout_pct is ECI poll percentage (electors who voted incl. postal / electors incl. service voters). West Bengal 2026 (93.7%) and Tamil Nadu 2026 (86.0%) are very high, probably reflecting electoral-roll revision (SIR) before the polls; these are the official ECI figures but worth a second look before publishing.
- ruling_before / ruling_returned are from general knowledge plus the seat tallies in these files; alliance cases are explained in ruling_note. J&K 2024 is null (no elected government before the election). Tamil Nadu 2026: TVK was the largest party without a majority; ruling DMK alliance lost, government formation not verified here. Puducherry 2026: AINRC+BJP have exactly 16 of 30. Madhya Pradesh and Karnataka had mid-term changes of government before the election (see notes).
- source.year is the election year; ECI published the reports some months after counting. source.url is the ECI statistical-report page; source.file_url is the direct Detailed Results XLSX link.
- Pooled figures treat every contested seat equally, so large states dominate (UP alone is about 10% of seats).

## Voters each idea reaches: 1

- Defaults: 3.0 voters per household (97.97 crore electors ÷ about 32.5 crore households) and 4.4 people per household (NFHS-5) when only a count of people was available.
- Two Lokniti-CSDS surveys ask exactly the brief's question ('In the last five years, have you or someone from your family benefited…'): Delhi free bus rides 49.5% of voters in Feb 2020, 64.6% in 2025; West Bengal Kanyashree 34.0% in 2021. Self-reports may overstate (confusion between schemes) but are useful checks on the cohort arithmetic.
- Indore and Ambikapur overlap if both are shown: Indore is counted for all city households (entry scale, upper bound), Ambikapur for towns under 1 lakh only. Do not add them. Both use the playbook's 48 crore city-resident figure from the Indore funding note, which is not tied to a source URL.
- Assumptions to check: sibling divisors (TaRL 1.5, breakfast 2.0, Kanyashree 1.25, bicycles 4.65→4.2 crore as in the brief); doorstep services 2 bookings per user household; free bus 'half of Delhi's 2025 rate' nationally; MSKVY about 22 lakh households for 23.8 lakh pumps.
- Tamil Nadu women's hostels: reach is illustrative (the funding note's 1 lakh beds), not a scale from the impact or scaling block.
- Nulls: van panchayats (no scale), Kerala maternal death review (an audit, no direct recipients), Odisha cyclone model (no count of coastal households; storm-dependent), Tamil Nadu rainwater harvesting (benefit unmeasured and shared).
- Type choices: free bus travel is 'private-goods' (a free service to a person; no new buses), Karnataka's unified market is 'rules-reforms' (a licence and auction change that costs commission agents).
- Web searches used: 1 of 3.

## Voters each idea reaches: 2

- Four ids have null reach on purpose: Surat permit market and Telangana phone checks (audit/market, no countable recipients), Ahmedabad heat plan (alerts are not felt as a benefit; services used have no counts) and Kerala Haritha Karma Sena (no national count of homes lacking dry-waste pickup; an upper bound is in basis).
- Birth-linked schemes (Mamata, KCR Kit, Meghalaya) assume about 1 in 6 (1 in 5 for home births) of births in a five-year term are a mother's second within that term, and 5% of mothers share a household; these are our assumptions, not sourced figures.
- Mamata and KCR Kit overlap heavily with each other and with PMMVY; reach is not additive across ideas.
- Large reach figures (PDS 18.5 crore, TNMSC 14 crore, Makkalai 9.5 crore households) count households served, not households whose lives change much; the per-household gain is small for PDS (about 0.4 kg grain a person a month) and TNMSC (fewer stock-outs). The vote model should use a small effect per beneficiary for these.
- Three figures rest on documents seen only in search-engine copies: NFHS-5 source-of-care shares (Lok Sabha answer, used for Aardram and TNMSC), CEA feeder and consumer counts (Jyotigram), and Kerala HKS fee income. Check them before publishing.
- Uptake below 100% is not applied (the brief's scale is the entry's); where the entry gives uptake (Mamata 54%, Meghalaya about a quarter of home births moved) it is stated in basis.
- Delhi EV reach counts incentive recipients at today's EV sales; a Delhi-style registration ban would make about 2 crore petrol two-wheeler buyers a year losers as much as gainers.

## Voters each idea reaches: 3

- Household-per-child ratios are our assumptions, not sourced: 1.3 children per household for anganwadi ages over 7 cohorts, 1.6 for Classes 1-5 over 9 cohorts, 1.8 for all school ages over 16 cohorts, and a 10% sibling cut for college students. Smaller ratios would raise the counts.
- Several reach figures rest on a stated 'about half' assumption (SHE Teams: households with a woman passing hotspots; women's stations: share of cases filed there; groundwater: farmers who irrigate from wells and use the budget; right to services: households filing at least one application). These are the weakest numbers.
- tn-illam-thedi-kalvi uses the entry's 57.3% take-up from the post-COVID catch-up year; normal-year take-up is likely lower. The entry's own funding block plans for 3 crore children a year, which would roughly halve the reach.
- right-to-public-services-guarantee and kerala-public-education-rejuvenation-kite are gross reach: many states already have service-guarantee laws and ICT classrooms, so the extra reach from adopting these ideas is much smaller.
- kerala-community-palliative-care relies on s1's line that Kerala 'provides nearly two-thirds of India's PC services' together with the 2-4% national coverage figures; this is weak, and the five-year multiplier of 3x yearly patients is our assumption.
- haryana-mhara-gaon-jagmag-gaon counts only the four states below 20 rural hours (FY2023-24), using remembered Census 2011 rural household counts (UP ~2.55 crore, Haryana ~30 lakh, J&K ~15 lakh, Nagaland ~3 lakh). Please check these against Census tables; states at 20-23 hours would add more.
- telangana-mission-kakatiya uses about 2.5 acres (1 ha) per farm household, near the national average holding (Agriculture Census 2015-16: 1.08 ha, not opened here).
- Null reach: gujarat audit and TN public health cadre (no direct household beneficiaries), Kerala People's Plan (moves existing money, no new beneficiaries), Nagaland communitisation (no defined or counted target).
- Sites that blocked fetching here: pib.gov.in and education.gov.in (403), rsdebate.nic.in (redirect), eparlib.nic.in (not allowed). The quotes from the Rajya Sabha reply and the AISHE report came from search-result text.

## New ideas for India: a

- Dropped as a 'new' idea: food baskets for TB household contacts. The RATIONS trial (Lancet 2023, PMID 37567200) is strong (A), but the Centre's Ni-kshay Mitra guidance has included household contacts in a 'family food basket' since 1 Nov 2024 (https://communitysupport.ni-kshay.mohfw.gov.in/Recommendation_Monthly_Food_Basket.pdf). It relies on donors, so a state could still turn it into a funded guarantee; worth a later round as a state top-up, not as a new idea.
