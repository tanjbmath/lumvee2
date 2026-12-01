# Lumvee: Epochs — Development Rules

Repository: `tanjbmath/lumvee2`

## 1. Game Identity

- Lumvee: Epochs is a standalone 3D cooperative educational RPG, separate from the original Lumvee.
- The game combines exploration, monster hunting, resource gathering, crafting, territory development, research and cooperative quests.
- Education must be meaningfully integrated into permanent gameplay progression.
- The game should feel like an enjoyable adventure RPG rather than a conventional educational application.
- The primary audience is children.

## 2. World Development

The initial world progression shall consist of:

1. Forest Epoch
2. Medieval Epoch
3. Modern Epoch
4. Space Epoch

Every new epoch must introduce distinctive environments and terrain, buildings and settlements, monsters and bosses, natural resources, monster materials, weapons and equipment, research opportunities, skills and technologies, quests and cooperative activities.

Previous worlds must remain accessible and relevant after new worlds are unlocked. Progression should introduce new gameplay possibilities rather than merely increasing numerical difficulty.

## 3. KayKit Asset-First Development

- KayKit shall be the primary source of 3D characters, animations, environments, buildings, equipment and decorative assets.
- Inspect actual available assets before designing new monsters, characters, buildings, weapons or environments.
- Gameplay designs must correspond to assets that are genuinely available.
- Prioritise free KayKit assets for the primary visual direction and free Quaternius assets for monster diversity.
- Paid assets require explicit user approval before purchase.
- Quaternius is an approved complementary asset source for monsters and bosses across all epochs. Prefer free, appropriately licensed, rigged and animated models that fit the established KayKit-style art direction and the intended creature behaviour.
- Kenney, Poly Pizza and Gobkit shall remain candidate supplementary sources for future asset gaps. Consider them only when suitable assets are unavailable from the approved primary sources; do not import assets simply because they are free.
- Other external asset libraries may only be introduced when suitable assets are unavailable from the approved sources and the alternative maintains visual consistency.
- Check each candidate's actual free-tier contents, commercial-use and redistribution terms, attribution requirements, model scale, proportions, palette, materials, animation quality and mobile performance before import. Paid assets still require explicit user approval.
- Verify the licence of every imported asset pack.
- Maintain an asset manifest documenting its source, licence, version and modifications.
- Do not use crude geometric placeholders as replacements for finished visual assets.
- Import only required models, textures and animations.
- Verify asset scale, orientation, materials, animation compatibility, collision boundaries and rendering before integration.
- Store approved assets in the appropriate repository directories.
- Do not hotlink external asset files for essential gameplay.

## 4. Visual Quality and Performance

- Maintain a consistent, polished KayKit-style low-poly visual identity.
- Construct detailed and purposeful environments rather than randomly distributing assets.
- Maps must contain recognisable landmarks, pathways, resource habitats and exploration opportunities.
- Characters must have appropriate idle, movement, attack, interaction and damage animations where supported.
- Animation transitions must be smooth.
- Buildings, trees, rocks and other obstacles must have appropriate collision boundaries.
- Prevent clipping, floating objects, inaccessible paths and obstructed player visibility.
- Use reusable models, shared materials, texture caching, instancing and appropriate level-of-detail strategies where beneficial.
- Load epoch-specific assets only when required.
- Maintain smooth gameplay on both desktop and mobile devices.
- Do not sacrifice visual quality unnecessarily when optimising performance.

## 5. Player Controls

- Support desktop keyboard controls and mobile virtual joystick controls.
- Mobile controls must be responsive, intuitive and appropriately positioned.
- Character movement, camera movement and interaction controls must remain consistent across worlds.
- Provide clear feedback for attacks, damage, gathering, interactions and quest completion.
- Gameplay interfaces must not unnecessarily obstruct the world.
- Verify controls on both desktop and mobile after relevant changes.

## 6. Monster Hunting and Combat

- Monster hunting is a core gameplay mechanic.
- Monster types must be based on verified available character assets. KayKit and Quaternius are approved monster sources; use Quaternius to expand creature and boss variety without replacing suitable existing monsters unnecessarily.
- Each epoch must introduce distinctive monsters and exclusive monster materials.
- Monsters should inhabit appropriate regions rather than appearing randomly throughout the world.
- Different monsters should have identifiable attack patterns, behaviours and capabilities where practical.
- Combat difficulty must increase gradually as players progress.
- Equipment and skill progression must remain meaningful.
- Combat animations must correspond correctly to gameplay actions.
- Monsters must not spawn inside buildings, inaccessible terrain or designated safe areas.
- Cooperative hunting must provide individual rewards to eligible participants.
- Combat shall remain child-friendly without graphic violence.

## 7. Gathering, Materials and Crafting

Maintain three material categories:

- Natural resources obtained through activities such as woodcutting, mining, farming and fishing.
- Woodcutting and mining must interact with actual trees and rocks in their habitats, using suitable visible tools and character animations, not instantly collecting pre-placed lumber and flint piles. Credit the material only once the action completes. Depleted nodes must not leave invisible obstacles; renewable nodes must not respawn around the player.
- Monster materials obtained through hunting.
- Manufactured components produced through crafting or functional buildings.

All three categories must contribute meaningfully to progression.

- Each epoch must introduce exclusive resources and materials.
- Earlier materials should retain practical uses in later epochs.
- Crafting requirements must be reasonable and increase progressively.
- Avoid excessive repetitive grinding without meaningful progression.
- Inventory quantities must never become negative.
- Resource collection, crafting, trading and item consumption must prevent duplication and lost updates.

## 8. Knowledge Points

Knowledge Points (KP) are the primary research and skill-development currency.

- KP must be earned through approved educational activities from MiniSTEP.
- KP rewards must be proportional to quiz difficulty, actual performance and appropriate activity effort.
- More challenging quizzes must provide greater potential rewards.
- Incorrect answers must not deduct previously earned KP.
- No KP rewards shall be granted for unanswered questions.
- KP must not expire.
- KP cannot be purchased using gold or real money.
- KP cannot be transferred between players.
- Quiz completion must not impose a time-based gameplay allowance.
- Players must retain access to basic gameplay regardless of their KP balance.

The proposed reward calculation is:

**KP = Correct Answers × Difficulty Multiplier × Activity Effort Multiplier**

Reward calculations must accommodate different quiz formats and question weightings where necessary.

All multipliers must be centrally configurable rather than hardcoded throughout the game.

## 9. MiniSTEP Integration

- MiniSTEP shall remain the authoritative source of educational content.
- Do not maintain independent, manually duplicated question banks that can become outdated.
- Compatible MiniSTEP content updates must automatically become available in Lumvee: Epochs through a shared, versioned content mechanism.
- Preserve questions, answers, explanations, illustrations, audio, languages and difficulty information.
- Support new, renamed, updated and retired learning activities through a shared activity registry.
- Arithmetic Practice replaces the former Ringgit Shop activity.
- Respect applicable MiniSTEP trial and full-access restrictions.
- Do not expose private student or family information across applications unnecessarily.
- Each child's learning difficulty must be independent of their in-game character level.
- Encourage meaningful practice, question diversity and revision of incorrectly answered questions.
- Repeated exploitation of identical easy questions must not provide unlimited efficient KP farming.
- Do not introduce compulsory daily streaks, learning timers or expiring educational rewards.
- Cache compatible question-bank releases to minimise unnecessary database reads and network transfers.
- Do not modify the MiniSTEP repository without explicit authorisation.

## 10. Research and Skill Mastery

- Every newly acquired skill and every skill upgrade must require Knowledge Points, except essential starting abilities.
- Character XP alone must not unlock advanced skills.
- Skills must have progressively increasing mastery requirements.
- Full mastery must require substantial and sustained learning.
- Advanced mastery should also require relevant practical gameplay achievements.
- Research must unlock meaningful abilities rather than only insignificant numerical bonuses.
- Previously unlocked skills must remain permanently available.
- Research prerequisites must prevent inappropriate progression skipping.
- Players should be able to develop different specialisations without being permanently restricted to one character class.
- Research and mastery costs must be configurable.

The proposed five mastery levels are:

1. Novice
2. Apprentice
3. Skilled
4. Expert
5. Master

Research categories may include combat, gathering, crafting, construction, commerce, technology, exploration and cooperation.

Exact KP costs and mastery requirements must be balanced through testing and user review.

## 11. Personal Territory Ownership

- Every player shall have their own persistent, expandable personal territory.
- Personal territory replaces the concept of owning only a private house.
- Players must be able to construct, reposition, upgrade and decorate approved buildings.
- Territories should develop alongside civilisation progression.
- Previously constructed buildings must remain available when later epochs are unlocked.
- Buildings should provide meaningful functions where appropriate.
- Each functional building must expose its own context-sensitive interaction when the player approaches it, using the shared keyboard/mobile interact control. Do not centralise building services at a signpost. The construction signpost is for core construction and rearrangement only; crafting, resting, storage, research, commerce and other services belong to their corresponding buildings. Interaction locations must follow a building's actual saved position after construction or relocation.
- Territory construction may require gold, natural resources, monster materials, manufactured components and researched blueprints.
- Building placement must prevent invalid overlapping, blocked access routes and out-of-bound constructions.
- Territory construction and relocation must support direct drag-and-drop of the actual 3D building preview on desktop and touch devices, free positioning within the permitted territory, a rotation slider, a green/red placement footprint, explicit tick confirmation and cancellation. Previewing or cancelling must not spend materials or change saved layouts. Keep gameplay movement and attack controls disabled while editing. Preserve positions and rotations in compact saved layouts and migrate older layouts without losing buildings.
- Territory layouts must be saved as compact structured data rather than complete 3D scenes.
- Territory development must remain achievable for solo players.

## 12. Cooperative Gameplay

- Players must be able to invite friends to their personal territory.
- Friends may cooperate in exploration, monster hunting, gathering, construction and quests.
- Both landowners and eligible visiting players must receive appropriate cooperative quest rewards.
- Rewards must reflect meaningful participation.
- Players must not be able to repeatedly claim the same quest reward through reconnecting or refreshing.
- Cooperative quest progress must remain consistent across connected devices.
- Visitors must not destroy, move or remove another player's buildings without explicit permission.
- Visitors must not steal or access another player's private inventory.
- Territory defence missions must be optional.
- Ordinary monster attacks must not permanently destroy personal territory buildings.
- Prefer private invitation-based rooms and preset quick-chat messages.
- Do not introduce unrestricted public chat without explicit approval.
- Design multiplayer architecture from the beginning, even when multiplayer features are implemented in later phases.

## 13. Firebase and Cost Sustainability

- Firebase usage must be designed for low ongoing operating costs.
- Public maps, static quest definitions, research definitions and game assets should be served as static resources wherever practical.
- Do not store static 3D world layouts in Firestore unnecessarily.
- Load data only when relevant to the active player, territory or multiplayer room.
- Avoid unnecessary real-time listeners, polling and repeated reads.
- Detach inactive listeners when players leave rooms or areas.
- Do not write character movement to Firestore every frame.
- Use an appropriate lightweight synchronisation mechanism for transient multiplayer state.
- Persist meaningful progress using efficient, reliable save operations.
- Use transactions or other appropriate atomic mechanisms for inventory changes, currency deductions, research purchases and quest rewards.
- Protect against race conditions, duplicate transactions and lost updates.
- Estimate and evaluate database reads, writes, bandwidth and storage implications before introducing major features.
- Optimisation must never weaken security, data integrity or essential functionality.

## 14. Account Security and Data Integrity

- Never trust the client alone to authorise valuable rewards or modify another player's data.
- Validate account ownership, territory permissions, reward eligibility and economic transactions.
- Protect Firebase resources using appropriate authentication, security rules and abuse prevention.
- Never expose private credentials, service account keys or administrative secrets in the repository.
- Use secure server-side validation for valuable progression transactions where necessary.
- Prevent duplicate rewards, currency manipulation and unauthorised inventory changes.
- Design recovery mechanisms for interrupted saves and disconnected multiplayer sessions.
- Preserve existing player progress when introducing new features.
- Version persistent data schemas and provide safe migrations when required.

## 15. Mandatory Data and Functionality Preservation

No update, optimisation, refactor, bug fix or feature implementation may unintentionally remove, truncate or overwrite existing data or functionality.

Before modifying relevant systems:

- Inventory existing question banks, skills, items, quests, assets and gameplay features.
- Record stable identifiers, content and relevant data counts.
- Identify affected dependencies and workflows.

After implementation:

- Compare the updated data against the original baseline.
- Verify existing content and required fields remain intact.
- Verify that existing intended functionality remains operational.
- Investigate unexpected differences before publishing changes.

Equal data counts alone are insufficient to demonstrate content preservation.

Intentional removal or replacement of existing features or content requires explicit user approval.

## 16. Development Architecture

- Use Three.js as the primary 3D rendering engine.
- Maintain modular, reusable gameplay systems.
- Separate game rendering, character controls, combat, inventory, research, quests, persistence and multiplayer logic where practical.
- Use data-driven definitions for monsters, items, buildings, skills, recipes, quests and epochs.
- New epochs should reuse established systems without duplicating the entire game engine.
- Keep dependencies minimal and justified.
- Avoid unnecessary rewrites and architectural complexity.
- Document non-obvious architectural decisions.
- Read the repository's development instructions and inspect the relevant code before implementing changes.

## 17. Implementation and Testing

- Implement approved changes directly in the correct repository when tooling and permissions permit.
- Address root causes rather than applying temporary cosmetic fixes.
- Preserve unrelated gameplay mechanics and visual designs.
- Test affected systems and likely regressions.
- Verify desktop and mobile responsiveness.
- Verify asset loading, animation transitions, collisions and character movement.
- Verify inventory, currency, research and quest reward integrity.
- Verify multiplayer synchronisation and reconnect behaviour when relevant.
- Verify MiniSTEP compatibility and question-bank preservation when relevant.
- Distinguish code inspection from actual runtime testing.
- Do not claim successful testing, deployment or implementation without confirmation.

## 18. GitHub and Deployment

- The primary repository is `tanjbmath/lumvee2`.
- Do not unintentionally modify the original Lumvee, MiniSTEP or Noviverse repositories.
- Follow existing repository conventions and branch instructions.
- Commit approved changes with meaningful commit messages.
- Do not merge incomplete or known broken implementations into the production branch.
- Verify deployment results when deployment is requested.
- Report actual repository, branch, commit ID, testing results and outstanding limitations.

## 19. User Approval

Explicit approval is required before:

- Purchasing assets or introducing paid services.
- Removing existing content or intended functionality.
- Making breaking changes to persistent player data.
- Changing the established game identity or educational progression philosophy.
- Modifying another project repository.
- Introducing significant recurring operating costs.

Routine approved development should be implemented directly without repeatedly requesting confirmation.

## 20. Core Development Philosophy

Learning permanently expands player capabilities.

Hunting provides rare materials.

Gathering supports construction and production.

Research unlocks skills and technology.

Personal territory provides lasting progression.

Cooperation makes achievements more rewarding.

Every significant development decision should support these principles.

## 21. Typography and UI Art Direction

- Adopt typography inspired by KayKit's promotional banners.
- Maintain a consistent, playful adventure-game visual identity across all epochs.
- Use bold display fonts for titles, world names, menus and major announcements.
- Use complementary, readable fonts for dialogue, inventory, research descriptions and quizzes.
- Avoid generic website-style interfaces.
- Design buttons, panels, icons and menus to complement KayKit's low-poly art direction.
- Use commercially permitted fonts and verify their licences.
- Self-host approved web fonts to minimise external dependencies.
- Maintain readability across desktop and mobile screens.
- Keep exact font selection open until visually reviewed; do not assume that a proposed alternative is KayKit's actual typeface.

## 22. Parent Accounts and Child Profiles

- Use Google Sign-In for parent account authentication.
- Each parent account may create and manage up to four child profiles, with the maximum centrally configurable.
- Children must not require individual email addresses or Google accounts.
- Each child profile must have a unique, persistent identifier.
- Character progression, Knowledge Points, skills, inventory, gold, territory, achievements and learning records must be stored independently for each child.
- Parents must be able to create, rename, select and delete child profiles.
- Profile deletion must require explicit confirmation to prevent accidental progress loss.
- Support switching between child profiles without requiring the parent to sign in again.
- Support simultaneous gameplay by different child profiles belonging to the same parent account across multiple devices.
- Multiplayer identity must distinguish individual child profiles rather than relying solely on the parent authentication UID.
- Prevent accidental overwriting of progress when the same child profile is accessed simultaneously from multiple devices.
- Validate ownership and permissions for all child-profile data.
- Do not collect unnecessary personal information about children.
- Public multiplayer interfaces must display character names rather than parent account details.
- Account-level access entitlements must be separated from individual child progression.
- Minimise Firebase reads by loading only the selected child's detailed gameplay data.
- Do not continuously synchronise inactive child profiles.
- Maintain architectural compatibility with potential future account integration across Lumvee, MiniSTEP and other games without unnecessarily coupling their gameplay data.
- Keep Firebase projects independent at this stage; do not merge or migrate existing projects without explicit approval.

## 23. Child-Friendly Gameplay Depth and Long-Term Direction

The governing design principle is **rich in possibilities, simple in execution**. Lumvee: Epochs is a cooperative educational civilisation-building adventure RPG. Players should experience the satisfaction of developing a civilisation from modest beginnings through exploration, creativity, practical achievements and knowledge.

### Interconnected gameplay pillars

- Exploration: discover locations, hidden paths, caves, ruins, treasures, species and resources.
- Monster hunting: provide varied encounters, rare drops, equipment progression, bosses and optional cooperative hunts.
- Resource gathering: collect, harvest, chop, mine and fish where appropriate to the epoch.
- Farming and animal care: grow crops, discover seeds, care for animals and collect useful produce; keep care forgiving and avoid punitive maintenance.
- Crafting and invention: turn resources into useful tools, equipment, furniture, buildings, components and technologies.
- Territory development: construct, expand, upgrade and decorate personal settlements; introduce useful NPC residents and their requests where appropriate.
- Learning and research: use approved MiniSTEP activities to earn permanent Knowledge Points and research meaningful capabilities and technologies.
- Social and cooperative play: invite friends, visit territories, help with activities, undertake cooperative expeditions and quests, and allow selected trading only with appropriate permissions and economic safeguards.

These pillars must reinforce one another rather than become disconnected minigames. Activities must have meaningful practical, progression, discovery or creative value. Preserve multiple viable ways to play, and avoid excessive grinding or redundant resource systems.

### Always provide meaningful choices

- At each playable progression stage, offer multiple accessible objectives rather than a single compulsory quest chain. Completing a quest or milestone must open or coexist with further meaningful activities.
- Support a range of optional objective lengths: instant actions (approximately 10–30 seconds), short activities (1–3 minutes), medium projects (5–15 minutes), longer projects across sessions, and major civilisation milestones.
- These durations are design targets, not time limits or mandatory play schedules.
- A child with only five minutes to play should be able to accomplish something meaningful and stop without penalty.
- Maintain repeatable activities such as gathering, hunting, farming, exploration, learning and creative territory development after scripted quests are completed.
- Provide clear, concise suggestions for what to do next without forcing an activity or overwhelming the player with simultaneous objectives.
- Make repeat visits worthwhile through optional discoveries and dynamic events, such as travelling merchants, rare encounters, resident requests, treasure, festivals or cooperative rescue missions.
- Events must be opportunities, not obligations. No compulsory daily login, streak pressure, punitive expiry, permanent loss of progression due to inactivity, or designs that pressure children to play continuously. Solo progression must remain achievable without waiting for friends.

### Simplicity and accessibility

- Introduce mechanics progressively through short interactions, visual cues and contextual guidance; do not expose all systems or lengthy tutorials at the beginning.
- Prefer simple visual recipes, readable icons with clear meanings, short quest objectives and context-sensitive interactions over nested menus, complex crafting trees and dense statistics.
- Keep controls consistent and easy for children on desktop and mobile. Prefer automatic targeting and a simple primary attack action where compatible with the combat design.
- Keep core combat statistics understandable (such as health, attack and defence). Avoid unnecessary character statistics, complex class restrictions and additional currencies. Gold, Knowledge Points and material inventories should be sufficient for the core economy unless a clearly justified change is approved.
- Present research and mastery as approachable discoverable skills and inventions while preserving the existing Knowledge Point and mastery requirements.
- Prefer forgiving mechanics over punishing survival systems; ordinary activities must remain accessible regardless of the player's learning progress.
- Validate each feature for clarity, readability, touch usability, meaningful feedback and age-appropriate cognitive load. Complexity should be in the underlying interactions and possibilities, not the interface.

### Meaningful education and epoch progression

- Education must expand civilisation capabilities by unlocking researched skills, tools, buildings, inventions and technologies. Preserve the existing KP reward, permanence, access and anti-abuse rules.
- Do not require a quiz for every ordinary action, attack, gathering interaction or movement. Learning should complement the adventure rather than continually interrupt it.
- Each epoch must introduce distinctive gameplay possibilities, not merely reskin existing locations or increase enemy statistics. Earlier worlds, useful materials, unlocked skills and progression must remain accessible and relevant.
- Planned examples: Forest Epoch — gathering, hunting, basic tools, farming and shelters; Medieval Epoch — blacksmithing, livestock, markets, mining and settlement construction; Modern Epoch — electricity, machines, vehicles, production and scientific inventions; Space Epoch — spacecraft, planetary expeditions, alien resources and colonies.
- These epoch examples and activity pillars establish the approved long-term design direction, subject to asset availability, technical feasibility and incremental balancing. They do not require all features to be implemented in the next development phase.
- Preserve the existing asset-first, data preservation, security, performance, cost sustainability and cooperative architecture rules. Build and verify small, coherent gameplay increments before adding further systems.

### Feature acceptance criteria

For each substantial gameplay addition, verify that it is understandable to a child, provides meaningful choices or progression, connects to the established gameplay loop, does not invalidate earlier content, remains accessible to solo players where relevant, avoids unnecessary interface complexity, and does not introduce avoidable recurring operating costs or pressure to play.
