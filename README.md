# Academy League Simulator

Offline browser app for the European youth-player database.

## Fastest way to run

Open `academy_league_simulator_standalone.html` in a modern browser. It contains the interface, code, and bundled v4 database in one file.

The modular version can also be used by opening `index.html` while keeping `styles.css`, `seed-data.js`, and `app.js` in the same folder.

## Included systems

- Bundled database containing the 24 clubs, U20 squads, U15 squads, non-youth reserves, and legend regens.
- Complete JSON import and export.
- Local autosave using IndexedDB, with a localStorage fallback.
- Team and squad browser with dynamic current overall calculations.
- Player pages with standardized playstyles, qualities, editable data, transfers, and tournament history.
- Automatic best XI in a 4-3-3 using live U20 squad data.
- Named double round-robin U20 tournaments with randomized fixtures.
- Manual round-by-round simulation.
- Copa-style standings on the left and fixtures/results on the right.
- Clickable standings teams with a popup for team averages and the club leader in every tracked player statistic.
- Per-match team statistics and individual player statistics.
- Tournament leaderboards for attacking, passing, defensive, and goalkeeper metrics.
- Global age-up command, automatic U15-to-U20 promotion at age 16, and U20 graduation at age 21.
- Transfers immediately affect future automatic lineups in ongoing tournaments.

## Current-overall model

Current overall is derived from age and maximum potential:

`current = 35 + (potential - 35) × age development factor`

The result is rounded and cannot exceed the player's maximum potential. Development factors rise from 45% at age 12 to 97% at age 20, reaching 100% at age 21.

## Match simulation model

Lineups now prioritize natural positions, apply out-of-position penalties to actual match strength, and use role-balanced benches. Each participant receives a tournament-form profile plus one controlled match-day performance score based primarily on current overall, with occasional positive or negative swings. This lets an underdog sustain a breakout run—or an elite prospect have a difficult campaign—without allowing dice rolls to dominate the whole league. The same score consistently influences passing, shooting, creation, dribbling, defending, duels, decisive events, and ratings.

Goalkeeper strength affects scoring chances, goals must come from an allocated shot on target, and assists must come from an allocated key pass. Tournament average-rating and pass-accuracy tables also require a meaningful sample, preventing a short cameo from dominating a leaderboard.

## Tournament statistics stored per player per match

- Minutes, starts, age, potential, and current overall at match time
- Match rating
- Goals and assists
- Shots and shots on target
- Pass attempts, accurate passes, and pass accuracy
- Key passes and big chances created
- Dribble attempts and successful dribbles
- Tackles, interceptions, clearances, and blocks
- Duels and duels won
- Fouls committed and received
- Offsides and cards
- Saves, goals conceded, and clean sheets

## Save compatibility

The Import JSON function accepts:

1. The original v4 academy database format.
2. A complete save exported by this app.

A complete export contains all current squads, player edits, transfers, age changes, tournaments, fixtures, results, lineups, team match statistics, individual match statistics, and tournament history.
