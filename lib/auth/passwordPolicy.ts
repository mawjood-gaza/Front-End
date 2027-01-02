/**
 * Shared client-side password policy helper.
 * Backend GET /auth/password-policy currently returns 404, so keep the
 * minimum length in one place here until a policy endpoint exists.
 */
export const MIN_PASSWORD_LENGTH = 8;

export const PASSWORD_RULES_HINT = `على الأقل ${MIN_PASSWORD_LENGTH} أحرف`;

export function validateNewPassword(password: string): string | null {
  if (!password) {
    return "اكتب كلمة السر الجديدة";
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `كلمة السر لازم تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل`;
  }
  return null;
}

export function validatePasswordConfirm(
  newPassword: string,
  confirmPassword: string,
): string | null {
  if (!confirmPassword) {
    return "أعد كتابة كلمة السر الجديدة";
  }
  if (newPassword !== confirmPassword) {
    return "كلمتا السر مش متطابقتين";
  }
  return null;
}
