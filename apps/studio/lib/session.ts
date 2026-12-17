export const DAY = 24 * 60 * 60;

/** Không tick "Remember this device" thì phiên chỉ sống 1 ngày; tick thì 30 ngày (maxAge của Auth.js). */
export function isSessionExpired(
  token: { remember?: boolean; signedAt?: number },
  nowSeconds: number,
): boolean {
  if (token.remember) return false;
  if (token.signedAt === undefined) return true;
  return nowSeconds - token.signedAt > DAY;
}
