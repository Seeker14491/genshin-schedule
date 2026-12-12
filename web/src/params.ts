import { defineParams } from "@sveltejs/kit/params";

export const params = defineParams({
  game: (value) => {
    if (value === "genshin" || value === "silver-palace") return value;
  },
});
