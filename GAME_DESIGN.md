# Hogback Holdout - Game Design Document

Version: 0.1  
Date: 2026-04-29  
Project root: `I:\Codex\HogbackHoldout`

## 1. High Concept

`Hogback Holdout` is a browser-based, retro 2.5D, DOOM-style satirical FPS about a disgruntled small-town citizen trying to stop his fictional Northwest Arkansas town from being swallowed by an encroaching metropolis.

The player fights through absurd downtown street missions, helps local businesses and artists, humiliates luxury-development forces, and causes cartoonishly violent mayhem against fictional metro archetypes. Missions are selected from a Mario-style overworld map, with each street acting like a self-contained FPS level.

The game is not a realistic political simulator. It is a loud, bloody, cartoon parody about growth, class tension, local identity, trail culture, real-estate hype, and one unreliable antihero's increasingly ridiculous war against "progress."

## 2. Design Pillars

### Fast Retro FPS

- Movement should feel immediate, quick, and arcade-like.
- Combat should be readable at high speed.
- Enemy silhouettes should be exaggerated and easy to recognize.
- Levels should be short enough to replay for better scores.

### Satirical Local Chaos

- The setting should feel inspired by Northwest Arkansas without using real businesses, real public figures, or direct real-world targets.
- Every mission should mix local pride, resentment, and absurd overreaction.
- The protagonist's worldview should be funny and unreliable, not treated as objective truth.

### Help Locals, Wreck Metro Creep

- Mission success should not come only from fighting.
- Players should also complete local-support objectives: restock a shop, save a mural, protect a music stage, recover stolen tools, or clear a blocked sidewalk.
- Destructive objectives should target fictionalized luxury-development props, villainous archetypes, and absurd civic nuisances.

### Procedural Streets With Hand-Authored Flavor

- Street missions should be generated from reusable chunks, props, objectives, and enemy spawn rules.
- Districts should feel distinct through art, enemy mix, music, signs, business types, and hazards.
- Generated layouts must still support pacing: entrance, escalation, mid-mission objective cluster, finale, exit.

### Expandable To LAN Multiplayer

- The first playable milestone is single-player.
- The code and systems should avoid assumptions that block later 2-player LAN drop-in chaos.
- Future multiplayer uses a host-as-server model over LAN, Tailscale, Netbird, or another private network.

## 3. Target Platform And Tech

### First Implementation Target

- Platform: desktop browser.
- Stack: TypeScript, Vite, Three.js.
- Rendering style: retro 2.5D with pixelated textures, billboard sprites, simple geometry, chunky particles, and fast camera movement.
- Input: keyboard and mouse.
- First milestone: single-player vertical slice.

### Later Multiplayer Target

- Mode: 2-player LAN drop-in chaos.
- Hosting: one player runs the local host/server process.
- Joining: second player enters the host machine's LAN, Tailscale, or Netbird IP plus port.
- Authority: host owns mission progress, enemy AI, pickups, objective state, damage, gore events, and level completion.
- No automatic Tailscale or Netbird integration is required. Those tools only provide a reachable private IP.

## 4. Premise

The fictional town of Hogback is changing too fast.

Old storefronts are becoming boutique "experience markets." Bike paths are filling with high-speed status commuters. Empty lots are sprouting glassy condo boxes with fake rustic names. Local artists are being asked to paint murals for exposure. Family diners are being replaced by tiny plates and reservation apps. Every week another consultant arrives with a vision board and a drone shot.

The player character has had enough.

He is a disgruntled local, part crank, part folk antihero, part neighborhood problem. He wants to save the town, but his methods are reckless, theatrical, and deeply questionable. He helps the people he likes, terrorizes the people he blames, and measures success with a homemade concept called the Reclaim meter.

## 5. Player Fantasy

The player fantasy is:

- Move like a retro FPS maniac through a satirical small-town street.
- Blast, smash, and gib ridiculous enemies with cartoon violence.
- Rescue local shops and artists from absurd metro pressure.
- Sabotage luxury-development props and hype machinery.
- Watch the Reclaim meter surge as the town becomes more weird, local, and undesirable to the wrong crowd.
- Return to the overworld map and push the metro line backward one mission at a time.

The fantasy should feel cathartic and funny, not realistic or instructional. It is closer to a violent arcade cartoon than a civic plan.

## 6. Tone And Content Rules

### Tone

- Satirical.
- Loud.
- Regional.
- Cartoonishly mean.
- Fast-paced.
- Gross in an arcade way.

### Violence

Cartoon gore is allowed and expected.

Supported effects:

- Blood sprays.
- Chunky gibs.
- Splatter decals.
- Pop-off helmets.
- Tire explosions.
- Over-the-top hit reactions.
- Enemy vaporization.
- Absurd defeat barks.
- Physics-lite body launches.

The violence should be stylized, chunky, and unreal. It should not look like a realistic depiction of harm against real people.

### Targeting Boundaries

- Do not use real businesses as targets.
- Do not use real public figures as enemies.
- Do not use real private citizens as jokes.
- Do not make protected identity groups the enemy class.
- Do not present realistic harassment as a desirable real-world tactic.
- All enemy factions should be fictional archetypes or surreal parody monsters.

## 7. Setting

The setting is a fictionalized Northwest Arkansas-inspired region called the Hogback Corridor.

It should evoke:

- Fast regional growth.
- Trail-centered planning.
- Downtown redevelopment.
- Luxury mixed-use construction.
- Local art scenes.
- Food halls.
- Farmers markets.
- Bike culture.
- Old main streets.
- Hills, trees, creeks, and limestone.
- Towns starting to blur into one larger metro.

It should not copy exact real towns. Instead, use parody analogs.

## 8. Towns And Districts

### Hogback

The player's home base. Old storefronts, faded signs, a courthouse square, diners, pawn shops, music flyers, and local resentment. Early missions introduce the Reclaim meter and basic street generation.

### Bentoncube

A polished retail-and-corporate parody district. Clean streets, luxury apartments, vendor badges, gallery nights, branded wayfinding, and aggressive e-bike patrols. Enemies are organized and well-funded.

### Fayettenam

A hilly college-and-arts district with music venues, student rentals, murals, old bars, bike lanes, and chaotic nightlife. Missions focus on artists, DIY spaces, and clashes between local weirdness and boutique redevelopment.

### Sprongdale

A working-town industrial and food district. Warehouses, old rail corridors, diners, repair shops, immigrant-owned restaurants, and construction detours. Objectives lean toward protecting workers, shops, and family businesses.

### Rodgerville

A shopping corridor and event district. Traffic, pop-up markets, chain-adjacent fake-local brands, sports complexes, and hotel construction. Missions feature crowd control, parking chaos, and luxury-event sabotage.

### Bella Vistage

A wooded retirement-and-trail maze district. Curvy roads, greenways, golf paths, and strange HOA infrastructure. Later missions introduce maze-like trails and elite bike enemies.

## 9. Main Characters

### The Holdout

The player character. A furious local with a shed full of improvised weapons, a pickup full of junk, and a self-appointed mission to keep the town from becoming a glossy metro brochure.

Traits:

- Unreliable narrator.
- Funny, not wise.
- Helps local people sincerely.
- Overreacts constantly.
- Treats bike-path etiquette like holy law.
- Sees every condo rendering as a personal threat.

### Marnie At The Counter

Owner of a local diner and the overworld's first shopkeeper. She gives grounded context, sells snacks and upgrades, and calls out the player's nonsense without stopping him.

### Jules The Muralist

A local artist whose work is constantly being copied, painted over, or turned into branded backdrops. Jules gives art-related objectives and cosmetic unlocks.

### Deke From Small Engine Repair

Upgrade character. Provides improvised weapons, tool mods, and bad advice.

### The Metro Line

The abstract force pushing into the region. On the overworld, it appears as an advancing glossy route line, condo icons, leasing banners, and trail overlays.

## 10. Enemy Archetypes

Enemies should be fictional, exaggerated classes with distinct silhouettes, behaviors, sounds, and death effects.

### E-Bike Enforcer

Fast enemy that rides the bike path at unsafe speeds.

- Role: fast pressure unit.
- Movement: charges in straight lines, loops back, strafes along path lanes.
- Attack: handlebar bash or battery zap.
- Weakness: sidestep charge, hit battery pack.
- Gore gag: battery pops, rider launches into a spray of sparks, blood, and branded water bottles.

### Trail Tyrant

Elite cyclist archetype who treats every sidewalk as a time trial.

- Role: mid-tier duelist.
- Movement: circles the player.
- Attack: bell shriek, carbon-fiber slash, speed burst.
- Weakness: vulnerable after overconfident sprint.
- Gore gag: helmet spins in place after gibbing.

### Brunch Baron

Luxury socialite enemy wielding reservation tablets and mimosa grenades.

- Role: ranged nuisance.
- Movement: keeps distance near patios.
- Attack: throws glassware, calls valet reinforcements.
- Weakness: loud stun attacks.
- Gore gag: erupts into confetti, orange juice, and cartoon blood.

### Condo Cultist

Robed development hype fanatic carrying blueprints.

- Role: basic melee and ritual objective guard.
- Movement: slow group advance.
- Attack: clipboard smack, zoning chant.
- Weakness: area attacks.
- Gore gag: explodes into drywall dust, permit forms, and red mist.

### Vendor Ghoul

Corporate vendor consultant wearing a lanyard and dead-eyed smile.

- Role: support enemy.
- Movement: hides behind kiosks.
- Attack: buffs other enemies with "activation synergy."
- Weakness: low health.
- Gore gag: lanyards and swag bags burst outward.

### Leasing Wraith

Floating luxury-apartment specter made of renderings, QR codes, and scented lobby air.

- Role: supernatural ranged enemy.
- Movement: glides through half-built structures.
- Attack: fires rent spikes and application fees.
- Weakness: local-art objectives weaken shields.
- Gore gag: shreds into glossy brochure strips and ectoplasm.

### Influencer Swarm

Small, fragile enemies with ring lights and drones.

- Role: swarm distraction.
- Movement: erratic.
- Attack: flash stun, drone peck, reputation ping.
- Weakness: shotgun-style spread.
- Gore gag: phones pop like fireworks.

### Boutique Beast

A larger monster formed from reclaimed wood, Edison bulbs, and exposed brick.

- Role: mini-boss.
- Movement: heavy charge.
- Attack: ground slam, splinter volley.
- Weakness: glowing "authenticity core."
- Gore gag: collapses into blood, sawdust, and artisanal menu boards.

## 11. Weapons And Tools

Weapons should feel like improvised local tools filtered through retro FPS exaggeration.

### Starter Weapons

#### Yard Sale Six-Shooter

- Reliable pistol.
- Medium accuracy.
- Good for basic enemies and switches.
- Upgrade path: faster reload, ricochet cans, hollow-point punchline.

#### Leaf Blower Of Judgment

- Short-range push weapon.
- Knocks enemies into hazards.
- Clears flyers, brochures, and influencer drones.
- Upgrade path: mulch blast, reverse suction, debris cyclone.

#### Cast-Iron Skillet

- Melee weapon.
- Heavy impact.
- Can deflect small projectiles with timed swings.
- Upgrade path: grease fire proc, stun clang, spin throw.

### Mid-Game Weapons

#### Code Violation Shotgun

- Close-range burst.
- Strong against swarms and Trail Tyrants.
- Reloads with rolled-up inspection notices.

#### Gravel Launcher

- Lobs arcing explosive gravel clusters.
- Good against groups and construction props.
- Can damage the player at close range.

#### Chainsaw Weed Eater

- Continuous melee shredder.
- High gore output.
- Burns fuel quickly.
- Ideal for rushing Condo Cultist groups.

### Special Tools

#### Local Coupon Bomb

- Temporarily converts nearby neutral locals into cheering support.
- Distracts enemies and boosts Reclaim gains near businesses.

#### Permit Shredder

- Objective tool used to destroy luxury-development paperwork stations.
- Also damages Leasing Wraith shields.

#### Mural Restorer

- Objective tool used to repair defaced local art.
- Reveals hidden pickups and weakens metro influence in a block.

## 12. Powerups

### Ozark Overdrive

Temporary speed, fire-rate, and reload boost. Screen edges pulse with red and neon sign colors.

### Local Legend

Short invulnerability. Locals cheer, enemies panic, and the soundtrack adds a distorted fiddle riff.

### Property Slump

Doubles Reclaim gains from sabotage for a short time.

### Trail Closure

Freezes bike-based enemies and blocks new E-Bike Enforcer spawns temporarily.

### Exposure Bucks

Fake currency dropped by art-exploiting enemies. Spends like cash only at Jules' cosmetic unlock stand.

## 13. Core Loop

1. Start on the overworld map.
2. Choose an unlocked mission node.
3. Enter a generated FPS street level.
4. Fight enemies and complete objectives.
5. Fill the Reclaim meter before the Metro meter overwhelms the block.
6. Defeat or survive the finale wave.
7. Return to the overworld with rewards.
8. Unlock new routes, shops, upgrades, and districts.

## 14. Overworld Structure

The overworld is a 2D map inspired by `Super Mario World`.

### Map Presentation

- Nodes represent missions, shops, boss blocks, shortcuts, and event spaces.
- Roads, bike trails, creeks, and construction corridors connect nodes.
- The Metro Line advances visually as glossy icons and condo markers.
- Cleared missions replace some metro markers with local signs, murals, and weird roadside props.

### Node Types

#### Street Mission

Standard FPS level. Generated from district-specific street chunks.

#### Local Shop

Upgrade, ammo, and dialogue node. No combat.

#### Artist Stop

Cosmetic unlocks, mural objectives, and art-based side missions.

#### Boss Block

Hand-authored or heavily constrained mission with a major enemy.

#### Detour Node

Risk/reward mission with unusual generation rules, such as trail-only combat or construction maze.

#### Shortcut

Unlockable path that bypasses difficult nodes after completing optional objectives.

### Progression

- Each district has 4 to 7 mission nodes.
- The first district teaches basic systems.
- Later districts add enemy variants, hazards, and multi-objective pressure.
- Boss blocks gate major map progression.

## 15. FPS Mission Structure

Each street mission is a short, focused level lasting roughly 5 to 12 minutes.

### Standard Mission Flow

1. Spawn at the edge of the block.
2. Read the mission goal through signage, radio bark, or NPC line.
3. Clear first enemy group.
4. Discover 2 to 4 objectives.
5. Complete objectives while enemies escalate.
6. Trigger finale when Reclaim meter reaches threshold or all major objectives are complete.
7. Survive finale and exit through the end-of-block marker.

### Mission Objective Examples

- Save a local diner from being converted into a "concept toast lab."
- Restore a mural before it becomes a branded selfie wall.
- Destroy luxury leasing kiosks.
- Clear E-Bike Enforcers from a dangerous trail crossing.
- Recover stolen instruments from a pop-up activation stage.
- Shut down a fake-local food hall opening.
- Protect a sidewalk art market.
- Wreck a condo groundbreaking ceremony.
- Remove QR-code parking meters.
- Rescue Deke's tools from Vendor Ghouls.

### Fail Conditions

The first slice should use simple fail conditions:

- Player health reaches zero.
- Metro meter fills completely.

Later missions can add:

- Local business health reaches zero.
- Timed demolition completes.
- Artist objective is permanently defaced.
- Boss escapes into the next district.

## 16. Procedural Street Generation

Procedural generation should create replayable streets while preserving readability and pacing.

### Generation Inputs

Each mission definition provides:

- District.
- Seed.
- Street length.
- Difficulty.
- Objective pool.
- Enemy mix.
- Weapon set.
- Gore level.
- Reward.
- Unlocks.

### Street Layout

The generator should assemble a linear or semi-linear street from chunks.

Chunk categories:

- Entry block.
- Storefront row.
- Bike-path crossing.
- Alley pocket.
- Construction site.
- Patio zone.
- Mural wall.
- Parking lot.
- Trail segment.
- Finale plaza.
- Exit block.

### Chunk Rules

- Every mission must include one clear entry and one clear exit.
- Every mission must include at least one local-support objective.
- Every mission must include at least one sabotage objective.
- Bike enemies need lanes or paths where their charge behavior works.
- Large enemies need at least one open combat space.
- The finale space must support enemy waves without trapping the player unfairly.

### Prop Categories

Local props:

- Old signs.
- Hand-painted murals.
- Food trucks.
- Repair benches.
- Flyer boards.
- Buskers.
- Diner booths.
- Farmers market crates.

Metro props:

- Leasing kiosks.
- Condo render boards.
- Branded fences.
- QR signs.
- Valet cones.
- Faux-rustic planters.
- Luxury patio heaters.
- Pop-up photo walls.

Hazards:

- Wet concrete.
- Exposed wires.
- Traffic barrels.
- Rolling dumpsters.
- Open manholes.
- Trail bollards.
- Construction lifts.

### Seed Behavior

- The same mission seed must generate the same street layout.
- Difficulty can scale enemy counts and pickup density without changing the core layout.
- The vertical slice only needs deterministic generation for one mission seed.

## 17. Reclaim Meter And Scoring

The Reclaim meter is the main mission-success meter.

### Reclaim Gains

Players gain Reclaim by:

- Defeating enemies.
- Completing local-support objectives.
- Destroying metro props.
- Restoring art.
- Saving local business fixtures.
- Keeping collateral damage away from local spaces.
- Finding hidden local-history pickups.

### Metro Pressure

Metro pressure increases when:

- Time passes.
- Enemies complete rituals or activations.
- Local objectives are damaged.
- Leasing Wraiths remain alive.
- The player ignores major objectives.

### Mission Victory

The player wins when:

- Reclaim reaches the mission threshold, and
- The finale wave or finale objective is completed.

### Scoring Categories

End-of-mission screen should show:

- Reclaim score.
- Metro pressure resisted.
- Local businesses helped.
- Artists helped.
- Enemies defeated.
- Property appeal reduced.
- Secrets found.
- Time.
- Rank.

### Rank Names

- S: Local Menace.
- A: Block Captain.
- B: Porch Defender.
- C: Concerned Citizen.
- D: HOA Adjacent.
- F: Metro-Friendly.

## 18. Local Business And Artist Objectives

The game should not be only about destruction. Helping local spaces is part of the identity.

### Business Objective Types

#### Restock

Find missing supply crates and return them to a shop.

#### Defend

Keep enemies away from a storefront for a short wave.

#### Repair

Use a tool interaction to restore a sign, counter, kitchen line, or repair bench.

#### Recover

Kill or chase down an enemy carrying stolen local goods.

#### Promote

Place flyers or activate a local radio ad to draw support.

### Artist Objective Types

#### Restore Mural

Clean branded overlays off a mural.

#### Protect Stage

Defend a small music setup from Vendor Ghouls and Influencer Swarms.

#### Recover Instruments

Find instruments hidden in alleys or carried by enemies.

#### Anti-Exposure

Destroy "paid in exposure" contracts and convert them into Exposure Bucks.

## 19. Gore And Feedback Style

Violence should provide strong arcade feedback.

### Hit Feedback

- Bright hit sparks.
- Directional blood spray.
- Enemy bark.
- Brief sprite flash.
- Knockback.
- Floating damage number only if it fits the retro style.

### Death Feedback

- Different death animation by weapon type.
- Gore decals fade over time for performance.
- Gibs should be chunky, readable, and funny.
- Defeated enemies can drop absurd props as debris.

### Environmental Gore

- Blood can splatter on sidewalks, leasing signs, bike-lane paint, and construction walls.
- Local business interiors should use lighter splatter or cleanup-friendly effects so the player does not visually punish the spaces they are helping.
- Gore density should be adjustable in settings later, but the first slice can ship with one default gore level.

## 20. Audio Direction

### Music

- Fast, distorted, retro FPS energy.
- Add regional parody flavor through distorted banjo, fiddle, garage rock, metal riffs, and cheap drum-machine loops.
- Districts should have unique instrumentation.

### Enemy Sounds

- Enemies need distinct approach sounds.
- E-Bike Enforcers should be audible before they enter view.
- Vendor Ghouls should use corporate jargon barks.
- Condo Cultists should chant development slogans.

### Weapon Sounds

- Weapons should sound overpowered, dirty, and comic.
- The skillet needs a satisfying metal clang.
- The Leaf Blower Of Judgment needs a rising whine and heavy air burst.
- Gore impacts should be chunky but stylized.

## 21. Visual Direction

### Rendering

- 3D world geometry with 2D billboard characters and pickups.
- Low-resolution texture look.
- Crisp, readable silhouettes.
- Pixelated UI and weapon sprites.
- Chunky particles.

### Color Palette

Use contrast between local and metro elements.

Local:

- Faded reds.
- Sun-baked yellows.
- Weathered greens.
- Old sign blues.
- Rust.
- Asphalt gray.

Metro:

- Glossy white.
- Corporate teal.
- Luxury black.
- Millennial pink accents.
- Fake wood brown.
- Over-clean concrete.

### UI

- Health, ammo, Reclaim meter, Metro pressure, objective list.
- Reclaim meter should be central to the mission HUD.
- Overworld should use chunky map nodes, road lines, trail lines, and district icons.

## 22. Mission Data Shape

The future prototype should use simple data definitions so content can expand without hard-coding every mission.

Example mission definition:

```ts
type MissionDefinition = {
  id: string;
  district: DistrictId;
  seed: string;
  streetLength: number;
  objectives: MissionObjectiveDefinition[];
  enemyMix: EnemySpawnDefinition[];
  weaponSet: WeaponId[];
  goreLevel: "cartoon" | "heavy-cartoon";
  reward: MissionReward;
  unlocks: string[];
};
```

Example vertical-slice mission:

```ts
const missionDowntownStatic = {
  id: "hogback-01-toast-lab-takedown",
  district: "hogback",
  seed: "toast-lab-001",
  streetLength: 6,
  objectives: [
    { id: "restore-diner-sign", type: "repair", target: "marnies-diner" },
    { id: "destroy-leasing-kiosks", type: "sabotage", targetCount: 3 },
    { id: "clear-trail-crossing", type: "combat", target: "e-bike-enforcers" }
  ],
  enemyMix: [
    { enemy: "condo-cultist", weight: 5 },
    { enemy: "e-bike-enforcer", weight: 3 },
    { enemy: "vendor-ghoul", weight: 2 }
  ],
  weaponSet: ["yard-sale-six-shooter", "leaf-blower-of-judgment", "cast-iron-skillet"],
  goreLevel: "cartoon",
  reward: { cash: 125, unlockUpgrade: "leaf-blower-mulch-blast" },
  unlocks: ["hogback-02-mural-defense"]
};
```

## 23. LAN Multiplayer Expansion Plan

LAN multiplayer is not part of the first playable milestone, but the design should leave room for it.

### Mode

Drop-in chaos.

- Player 1 hosts the mission.
- Player 2 joins during overworld or mission setup.
- Player 2 can fight, collect ammo, complete objectives, and contribute to score.
- Host owns campaign progress and unlocks.

### Networking Model

- Host-as-server.
- Browser clients connect to a local Node/WebSocket server.
- Tailscale, Netbird, or normal LAN can provide network reachability.
- No matchmaking.
- No public server browser in early versions.

### Authoritative State

The host/server owns:

- Player spawn positions.
- Enemy positions and AI.
- Enemy health.
- Objective state.
- Pickup availability.
- Damage events.
- Gore events.
- Reclaim meter.
- Metro pressure.
- Mission victory/failure.
- Overworld unlocks.

Clients own:

- Local input.
- Camera rendering.
- Cosmetic-only prediction.
- Local audio playback.

### Multiplayer Constraints

- Start with max 2 players.
- Friendly fire should be off by default.
- Pickups should either be shared or duplicated per player. First LAN version should use shared health pickups and per-player ammo pickups.
- If Player 2 disconnects, the mission continues for Player 1.
- If host disconnects, session ends.

### First LAN Test Scenario

1. Host starts local server.
2. Host opens browser at local game URL.
3. Friend connects to host IP through LAN, Tailscale, or Netbird.
4. Both players appear in the same generated mission.
5. Both can damage enemies.
6. Reclaim meter changes are synchronized.
7. Mission completion returns both players to the host's overworld.

## 24. First Playable Vertical Slice

The first playable slice should prove the main game loop, not the whole game.

### Required Features

- Title screen or immediate overworld start.
- One overworld map with at least two nodes: first mission and locked next mission.
- One playable mission node.
- One deterministic generated street.
- First-person movement and mouse look.
- Collision with walls and major props.
- Three weapons: Yard Sale Six-Shooter, Leaf Blower Of Judgment, Cast-Iron Skillet.
- Three enemy types: Condo Cultist, E-Bike Enforcer, Vendor Ghoul.
- Cartoon gore effects.
- Health, ammo, Reclaim meter, and Metro pressure UI.
- At least three objectives:
  - Repair a local diner sign.
  - Destroy three leasing kiosks.
  - Clear the trail crossing of E-Bike Enforcers.
- Finale wave.
- Mission complete screen.
- Return to overworld.
- Unlock next node after victory.

### Not Required For First Slice

- LAN multiplayer.
- Full campaign.
- Save system beyond temporary local progress.
- Full settings menu.
- Boss fights.
- Procedural generation across many districts.
- Mobile controls.
- Voice acting.
- Advanced enemy pathfinding.

### First Slice Acceptance Criteria

From a fresh browser load:

1. Player reaches the overworld.
2. Player selects the first mission node.
3. Game loads the generated Hogback street.
4. Player moves, aims, attacks, and takes damage.
5. Player completes all three required objectives.
6. Player fills the Reclaim meter.
7. Player survives the finale wave.
8. Mission complete screen appears.
9. Player returns to overworld.
10. The next node is visibly unlocked.

## 25. Development Milestones

### Milestone 1: Design Lock

- Complete this document.
- Confirm project root at `I:\Codex\HogbackHoldout`.
- Define first slice content.

### Milestone 2: Technical Scaffold

- Create Vite TypeScript project.
- Add Three.js.
- Add basic app shell.
- Add input manager.
- Add game state routing: overworld, loading, mission, results.

### Milestone 3: FPS Foundation

- Add first-person movement.
- Add simple collision.
- Add weapon viewmodel placeholder.
- Add raycast or projectile attack.
- Add health and ammo UI.

### Milestone 4: Street Generation

- Build deterministic street chunk generator.
- Add storefronts, bike path, alley, leasing kiosks, diner, and finale area.
- Spawn pickups and props from mission data.

### Milestone 5: Combat And Objectives

- Add three weapons.
- Add three enemies.
- Add gore effects.
- Add objective tracking.
- Add Reclaim and Metro meters.

### Milestone 6: Overworld Loop

- Add overworld node map.
- Add mission select.
- Add victory return.
- Add next-node unlock.

### Milestone 7: Polish Pass

- Add better sprites, textures, sound placeholders, music loop, hit feedback, mission complete screen, and balance tuning.

### Milestone 8: LAN Prototype

- Add local server.
- Add 2-player connection flow.
- Synchronize player transforms, enemies, damage, objectives, Reclaim, and mission completion.

## 26. Testing Plan

### Design Doc Review

- Verify the premise, loop, setting, objectives, enemies, weapons, scoring, procedural generation, and LAN direction are specified clearly enough to implement.
- Verify fictionalization rules are followed.
- Verify first slice avoids multiplayer scope creep.

### Prototype Tests

- Movement feels responsive at target frame rate.
- Player cannot walk through major walls or leave the level.
- Weapons hit intended targets.
- Enemies can detect, chase, attack, take damage, and die.
- E-Bike Enforcer charge has clear counterplay.
- Gore effects trigger without blocking gameplay readability.
- Objectives update correctly.
- Reclaim meter reaches victory threshold.
- Metro pressure can cause failure.
- Overworld unlock appears after mission completion.

### Future LAN Tests

- Two browser clients connect to one host.
- Player positions replicate correctly.
- Both players can damage enemies.
- Objective state stays synchronized.
- Pickups behave according to shared/per-player rules.
- Disconnecting Player 2 does not break the host mission.
- Host disconnect ends the session clearly.

## 27. Open Balancing Questions For Later

These do not block the first design or prototype.

- Should the Reclaim meter decay over time in harder missions?
- Should collateral damage to local businesses reduce score?
- Should the protagonist gain wanted-level-style pressure if he overdoes destruction?
- Should the overworld Metro Line advance after failed missions?
- Should LAN Player 2 have a unique character or simply a second Holdout?
- Should gore have optional settings before public release?

## 28. Current Assumptions

- All project files belong under `I:\Codex\HogbackHoldout`.
- No generated game files should be placed under `C:\Users\Sam\Documents\Codex` for this project.
- First milestone is the design document.
- First playable prototype is single-player.
- LAN multiplayer is a later expansion.
- Max multiplayer count starts at 2.
- Mature cartoon violence is acceptable.
- Real people and real businesses are not direct targets.
- The first prototype is desktop browser only.

