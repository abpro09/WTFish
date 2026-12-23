export const countText = (n: number, word = 'question', plural = word + 's') =>
  n + ' ' + (n === 1 ? word : plural);
export const be = (n: number) => (n === 1 ? 'is' : 'are');
export const calendar = (time: number, clock = false) =>
  new Date(time).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(clock ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
export const localDate = (time: number) => {
  const d = new Date(time);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
};
