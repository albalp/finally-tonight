// Errores de dominio compartidos entre data layer y routers.

export class LetterboxdNotFoundError extends Error {
  constructor(username: string, reason: "not_found" | "private") {
    super(
      reason === "private"
        ? `El watchlist de "${username}" es privado o no es visible públicamente.`
        : `No existe ningún usuario de Letterboxd llamado "${username}".`
    );
    this.name = "LetterboxdNotFoundError";
  }
}
