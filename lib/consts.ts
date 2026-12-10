export const GENRES: Record<string, number> = { Action: 28, Adventure: 12, Animation: 16, Comedy: 35, Drama: 18, Family: 10751, Fantasy: 14, Horror: 27, Music: 10402, Mystery: 9648, Romance: 10749, "Sci-Fi": 878, Thriller: 53, War: 10752 };
export const MOODS: Record<string, { l: string; g: string[] }> = {
  light: { l: "Light & fun", g: ["Comedy", "Family", "Animation", "Romance"] },
  intense: { l: "Intense", g: ["Thriller", "Horror", "Action", "Mystery"] },
  think: { l: "Thoughtful", g: ["Drama", "Sci-Fi", "Mystery"] },
  cozy: { l: "Cozy", g: ["Romance", "Family", "Animation", "Fantasy"] },
  adv: { l: "Adventurous", g: ["Adventure", "Fantasy", "Action", "Sci-Fi"] },
};
