/** Central place for the values the site needs. */

/** Midnight at the start of 1 January 2027, India time (IST, UTC+5:30). */
export const TARGET_TIME = new Date("2027-01-01T00:00:00+05:30").getTime();

export const INSTAGRAM_URL = "https://www.instagram.com/pavitsingh1611";

/**
 * Supabase project for the anonymous secret messages.
 * The publishable key is designed to ship to the browser; the table only allows INSERT
 * for anonymous visitors (see supabase/migrations/), so nobody can read the messages here.
 */
export const SUPABASE_URL = "https://spsxwxxlkjhwariumzfu.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_e-NML1wq6NBPt8zpswOeFQ_TzGwDqIm";

/** Anti-spam: one anonymous message per browser per this many ms. */
export const SECRET_COOLDOWN_MS = 60_000;
