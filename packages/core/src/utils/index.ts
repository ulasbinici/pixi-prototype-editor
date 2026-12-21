export const uid = () => crypto.randomUUID();
export const round = (n: number) => Math.round(n * 1e6) / 1e6;
