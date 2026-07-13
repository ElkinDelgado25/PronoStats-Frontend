import LeagueFlag from "./LeagueFlag";
import { PAISES_LATINOAMERICA } from "../utils/leagueFlags";

function TickerItems() {
  return (
    <>
      {PAISES_LATINOAMERICA.map((pais) => (
        <span key={pais} className="navbar-ticker-item">
          <LeagueFlag pais={pais} size={20} className="navbar-ticker-flag" />
          <span className="navbar-ticker-name">{pais}</span>
        </span>
      ))}
    </>
  );
}

/** Banda animada bajo el navbar con paises de Latinoamerica. */
export default function NavbarLatamTicker() {
  return (
    <div className="navbar-ticker">
      <span className="sr-only">Cobertura de ligas en Latinoamerica y MLS</span>
      <div className="navbar-ticker-fade navbar-ticker-fade-left" aria-hidden />
      <div className="navbar-ticker-viewport" aria-hidden>
        <div className="navbar-ticker-track">
          <div className="navbar-ticker-group">
            <TickerItems />
          </div>
          <div className="navbar-ticker-group" aria-hidden="true">
            <TickerItems />
          </div>
        </div>
      </div>
      <div className="navbar-ticker-fade navbar-ticker-fade-right" aria-hidden />
    </div>
  );
}
