-- Sentry JAVASCRIPT-4 (2026-11-27): the app reads/writes custom_finance_categories.icon and .sort_order, but the
-- live table never got them → loading custom finance categories returns 400 42703 and adding a category fails.
-- sort_order is bigint because new rows use Date.now() (milliseconds); drag-reorder writes 10, 20, 30…
alter table public.custom_finance_categories
    add column if not exists icon text,
    add column if not exists sort_order bigint;
