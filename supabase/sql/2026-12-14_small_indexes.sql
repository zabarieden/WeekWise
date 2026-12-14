-- ארבעה אינדקסים קטנים על עמודות שמפנות לטבלה אחרת (בדיקה לפני השקה 2026-12-14, באישורה)
create index if not exists calendar_share_links_owner_idx on public.calendar_share_links (owner_id);
create index if not exists event_invites_owner_idx on public.event_invites (owner_id);
create index if not exists vision_goal_notes_milestone_idx on public.vision_goal_notes (milestone_id);
create index if not exists vision_goals_reward_milestone_idx on public.vision_goals (reward_milestone_id);
