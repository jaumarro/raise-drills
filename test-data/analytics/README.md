# Made-up usage analytics

Invented data for testing charts in Raise Drills. Nothing here comes from real users. Regenerate with the same numbers by running the generator again (fixed seed).

Product, all users, 8 weeks from 31 Aug 2026:

| File | Columns | Good as |
|---|---|---|
| `weekly_active_users.csv` | week_start, new_users, returning_users, active_users | Stacked columns of new vs returning, or a line of active users |
| `daily_sessions.csv` | date, drill, sessions, minutes | Lines or stacked area per drill; weekends dip |
| `activation_funnel.csv` | step, users | Funnel from first visit to a 7 day streak |
| `layout_imports_by_model.csv` | model, iso, ansi | Grouped or stacked bars per keyboard model |

One user's first 8 weeks on a Raise 2, written by hand to tell a believable story: a big drop on day one, a plateau in weeks 5 and 6, then a second climb. Each file holds a metric the trainer measures (see `renderStats` in `src/trainer/engine.js`).

| File | Columns | Good as |
|---|---|---|
| `my_drill_speed.csv` | week_start, drill, median_ms | Lines per drill of speedup against week 1 (prose 35 to 70 WPM) |
| `my_drill_accuracy.csv` | week_start, drill, accuracy_pct | Dumbbell of week 1 vs week 8 per drill (keys, prose, code, navigate, chords) |
| `my_mastery.csv` | week_start, new, learning, mastered | Stacked bars of the 94 drillable keys by Leitner state (mastered is box 3 or higher) |
| `my_key_errors.csv` | key, layer, presses, errors, error_rate_pct | Heatmap of key by layer, or a ranked bar of the worst keys |
