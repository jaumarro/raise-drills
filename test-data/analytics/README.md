# Made-up usage analytics

Invented data for testing charts in Raise Drills. Nothing here comes from real users. Regenerate with the same numbers by running the generator again (fixed seed).

Product, all users, 8 weeks from 31 Aug 2026:

| File | Columns | Good as |
|---|---|---|
| `weekly_active_users.csv` | week_start, new_users, returning_users, active_users | Stacked columns of new vs returning, or a line of active users |
| `daily_sessions.csv` | date, drill, sessions, minutes | Lines or stacked area per drill; weekends dip |
| `activation_funnel.csv` | step, users | Funnel from first visit to a 7 day streak |
| `layout_imports_by_model.csv` | model, iso, ansi | Grouped or stacked bars per keyboard model |

One user's progress over the same 8 weeks:

| File | Columns | Good as |
|---|---|---|
| `my_weekly_progress.csv` | week, drill, wpm, accuracy_pct | Lines of speed per drill; accuracy as a second chart or a combo |
| `my_key_errors.csv` | key, layer, presses, errors, error_rate_pct | Heatmap of key by layer, or a ranked bar of the worst keys |
