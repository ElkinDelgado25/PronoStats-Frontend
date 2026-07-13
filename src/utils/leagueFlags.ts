/** Banderas por pais para ligas de futbol (escudo de liga). */

const PAIS_A_CODIGO: Record<string, string> = {
  Argentina: "ar",
  Bolivia: "bo",
  Brasil: "br",
  Chile: "cl",
  Colombia: "co",
  "Costa Rica": "cr",
  Ecuador: "ec",
  "El Salvador": "sv",
  Guatemala: "gt",
  Honduras: "hn",
  Mexico: "mx",
  Nicaragua: "ni",
  Panama: "pa",
  Paraguay: "py",
  Peru: "pe",
  Uruguay: "uy",
  Venezuela: "ve",
  "Estados Unidos": "us",
};

const PAIS_A_EMOJI: Record<string, string> = {
  Argentina: "🇦🇷",
  Bolivia: "🇧🇴",
  Brasil: "🇧🇷",
  Chile: "🇨🇱",
  Colombia: "🇨🇴",
  "Costa Rica": "🇨🇷",
  Ecuador: "🇪🇨",
  "El Salvador": "🇸🇻",
  Guatemala: "🇬🇹",
  Honduras: "🇭🇳",
  Mexico: "🇲🇽",
  Nicaragua: "🇳🇮",
  Panama: "🇵🇦",
  Paraguay: "🇵🇾",
  Peru: "🇵🇪",
  Uruguay: "🇺🇾",
  Venezuela: "🇻🇪",
  "Estados Unidos": "🇺🇸",
};

/** Paises mostrados en el ticker del navbar (Latinoamerica + MLS). */
export const PAISES_LATINOAMERICA: readonly string[] = [
  "Argentina",
  "Bolivia",
  "Brasil",
  "Chile",
  "Colombia",
  "Costa Rica",
  "Ecuador",
  "El Salvador",
  "Guatemala",
  "Honduras",
  "Mexico",
  "Nicaragua",
  "Panama",
  "Paraguay",
  "Peru",
  "Uruguay",
  "Venezuela",
  "Estados Unidos",
] as const;

export function codigoPais(pais: string): string | null {
  return PAIS_A_CODIGO[pais] ?? null;
}

export function emojiBandera(pais: string): string {
  return PAIS_A_EMOJI[pais] ?? "⚽";
}

export function urlBandera(pais: string, size: 20 | 40 | 80 = 40): string | null {
  const code = codigoPais(pais);
  if (!code) return null;
  return `https://flagcdn.com/w${size}/${code}.png`;
}

export function escudoLiga(pais: string, escudoUrl?: string | null): string | null {
  return escudoUrl ?? urlBandera(pais);
}
