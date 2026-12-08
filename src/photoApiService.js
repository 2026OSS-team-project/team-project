import axios from "axios";
import randomSubarray from "./random-subarray";

export const PHOTO_MODES = [
  { key: "default", label: "기본 사진" },
  { key: "dog", label: "강아지 사진" },
  { key: "cat", label: "고양이 사진" },
  { key: "pokemon", label: "포켓몬" },
  { key: "picsum", label: "랜덤 풍경" },
];

export async function fetchPhotoUrls(mode, pairCount) {
  if (mode === "dog") {
    const res = await axios.get(
      `https://dog.ceo/api/breeds/image/random/${pairCount}`,
    );
    return res.data.message;
  }

  if (mode === "cat") {
    const urls = [];
    let tries = 0;

    // TheCatAPI는 키 없이 1회 최대 10장만 내려주므로 부족하면 추가 요청
    while (urls.length < pairCount && tries < 5) {
      const res = await axios.get(
        "https://api.thecatapi.com/v1/images/search?limit=10",
      );
      for (let i = 0; i < res.data.length; i++) {
        const url = res.data[i].url;
        if (!urls.includes(url)) {
          urls.push(url);
        }
        if (urls.length === pairCount) {
          break;
        }
      }
      tries++;
    }

    return urls;
  }

  if (mode === "pokemon") {
    const res = await axios.get("https://pokeapi.co/api/v2/pokemon?limit=151");
    const list = res.data.results;
    const allUrls = [];

    for (let i = 0; i < list.length; i++) {
      const id = i + 1;
      allUrls.push(
        `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`,
      );
    }

    return randomSubarray(allUrls, pairCount);
  }

  if (mode === "picsum") {
    const randomPage = Math.floor(Math.random() * 10) + 1;
    const res = await axios.get(
      `https://picsum.photos/v2/list?page=${randomPage}&limit=30`,
    );
    const allUrls = [];

    for (let i = 0; i < res.data.length; i++) {
      const id = res.data[i].id;
      allUrls.push(`https://picsum.photos/id/${id}/300/300`);
    }

    return randomSubarray(allUrls, pairCount);
  }

  return [];
}