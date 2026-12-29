const COLORS = [
  ['#ff885e', '#ff516a'],
  ['#ffcd6a', '#ffa85c'],
  ['#82b1ff', '#665fff'],
  ['#a0de7e', '#54cb68'],
  ['#53edd6', '#28c9b7'],
  ['#72d5fd', '#2a9ef1'],
  ['#e0a2f3', '#d669ed'],
] as const;

export const BRAND_GRADIENT = ['#53b4f3', '#3390ec'] as const;

/** Постоянный цвет аватара: у одного человека он всегда одинаковый. */
export function avatarColor(userId: string) {
  const sum = [...userId].reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return COLORS[sum % COLORS.length]!;
}
