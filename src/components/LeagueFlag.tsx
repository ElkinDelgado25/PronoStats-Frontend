import { emojiBandera, escudoLiga } from "../utils/leagueFlags";

interface LeagueFlagProps {
  pais: string;
  escudoUrl?: string | null;
  size?: number;
  className?: string;
}

export default function LeagueFlag({
  pais,
  escudoUrl,
  size = 22,
  className = "",
}: LeagueFlagProps) {
  const src = escudoLiga(pais, escudoUrl);
  if (src) {
    return (
      <img
        src={src}
        alt={`Bandera ${pais}`}
        width={size}
        height={Math.round(size * 0.75)}
        className={`league-flag ${className}`.trim()}
        loading="lazy"
      />
    );
  }
  return (
    <span className={`league-flag-emoji ${className}`.trim()} aria-hidden>
      {emojiBandera(pais)}
    </span>
  );
}
