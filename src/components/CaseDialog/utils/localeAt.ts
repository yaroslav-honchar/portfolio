// Each of `count` locales holds the card for an equal share of the steps 0..last; the final step shows the last locale.
export const localeAt = (step: number, last: number, count: number) => Math.min(Math.floor((step / last) * count), count - 1)
