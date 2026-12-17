// « 1 modèle », « 3 modèles ».
export const countLabel = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`
