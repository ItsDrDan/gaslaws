# Gas Laws checks

`node tools/check-lab.js [n]` (default n = 2000 per family)

Runs the `/*LAB-LOGIC-START*/ … /*LAB-LOGIC-END*/` block of `index.html` in Node and checks every Piston Lab question against an ideal-gas calculation written independently in the test:

- pressure and volume match PV = nRT; a free piston keeps P equal to the outside pressure and never hits a stop
- hits per second × push per hit is proportional to P; particle speed depends only on T and molar mass
- slider targets are on the slider's steps and range
- the prediction key equals the observed ratio, and its wording points the right way
- every wrong explanation has its own feedback; every question has 3 hints
- the Apply answer is recomputed from the numbers printed in its prompt, shows as 3 sig figs, and is not within 2% of a trap value
- no NaN, undefined or raw e-notation in student-facing text
- `parseValue`: decimal commas (2,5) are rejected; thousands separators (1,200) and E notation are accepted

Exit code 1 on any failure.

`NODE_PATH=/path/to/node_modules node tools/check-deeplink.js` (needs the `playwright` package)

Loads `index.html` in Chromium at a phone size (390×844, touch) and a desktop size and checks the demo deep links: `?quest=lab` opens the Piston Lab Practice Quest (Predict, then the lab inside the question), `?open=lab` opens the free-play panel and scrolls to it, both with `?course=1A` too, and the plain URL still opens the Learn Trail with the panel closed. Fails on any console error. Shared scripts load from the sibling `games`/`questionbank` clones; `track.js` is stubbed.

`node tools/check-mathfmt.js [n]` (default n = 150 per topic; v37)

Runs the page's script in Node (no browser) and generates questions in every Learn Trail topic and Practice Quest for CHEM 3A and CHEM 1A, Piston Lab included. Every student-facing text goes through the same display helpers the page uses (`mT` for prompts, options, hints, cards; `mD` for worked steps and explanations), which call the shared `games/brand/mathfmt.v1.js` (OpenStax-style italic variables, stacked fractions, centered worked lines). Fails if `ddMath.verify()` says the wording changed, if a centered equation is empty or inside a button, if a fraction has an empty part, or if a phase label, a unit after a number, a formula letter or a non-variable is italic. Needs the `games` clone next to this repo.

`node tools/check-3a-gating.js [n]` (default n = 3000 per generator; v40)

Runs the page's script in Node as a CHEM 3A student. Checks that the 3A view includes non-STP molar-mass and mystery-gas problems (about half; atm or mmHg, n = PV/RT step), the Dalton balloon (He + H₂) and rigid-tank (P₁/n₁ = P₂/n₂) problems, Ideal Gas Law solved for T, and volume-to-volume gas stoichiometry at STP, and recomputes every answer from the numbers in the prompt with its own R, +273.15, 760 mmHg/atm and molar masses.

Changelog: v42.2 (2026-12-10) Second Fable review: the STP molar-mass hint says "find moles from the volume"; "an elemental diatomic gas". v42.1 (2026-12-10) Fable live-review fixes: the STP molar-mass equation chip shows "1 mol = 22.4 L" (STP uses L ÷ 22.4); the PV = nRT units hint adds "n in mol (grams ÷ molar mass)". v42 (2026-12-09) Worked steps follow his YouTube order: non-STP molar mass / mystery gas opens with "molar mass = grams ÷ moles, so find n with n = PV/RT" (units must match R), then pressure → atm, then °C → K; Ideal gas law now picks the form of PV = nRT first ("which formula can solve for moles?", Intro to the Ideal Gas Law), then converts pressure, then volume, then temperature; gas stoichiometry converts pressure, then temperature (Dalton's Law and Gas Law Stoichiometry Part 2 videos). The non-STP molar-mass banner and hints no longer give away n = PV/RT before that step. Answers unchanged. v41 (2026-12-09) 📋 How we solve it in class: the shared method card (games/brand/methods.v1.js; gas.* cards, gas stoichiometry reuses stoich.gasSTP/gasIdeal/mass) in the worked solution, picked from the question type (methodId). v40 (2026-12-09) CHEM 3A gating (class-method alignment batch 3): the 3A items above. v37 (2026-12-08) OpenStax-style equations: worked steps on centered lines, stacked fractions (also P₁V₁/P₂ and PV/RT), italic P, V, n, T, R, M, m, d, u, χ, long setups wrap between factors on a phone. Display only.
