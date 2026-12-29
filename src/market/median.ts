export const median = (values: readonly number[]): number => {
    const v = [...values].sort((a, b) => a - b);
    const m = Math.floor(v.length / 2);
    return v.length % 2
        ? (v[m] as number)
        : ((v[m - 1] as number) + (v[m] as number)) / 2;
};
