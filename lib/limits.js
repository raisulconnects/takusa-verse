// Input limits, shared by the forms and the API routes
export const NAME_MAX = 50;
export const EMAIL_MAX = 254;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX_BYTES = 72; // bcrypt ignores anything after this
export const TITLE_MAX = 150;
export const POST_MAX = 600;
export const COMMENT_MAX = 500;

export const normalizeEmail = (email) => email.trim().toLowerCase();

export const isValidEmail = (email) =>
  email.length <= EMAIL_MAX && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
