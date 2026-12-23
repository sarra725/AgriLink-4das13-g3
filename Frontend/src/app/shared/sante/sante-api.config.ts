// La page appelle directement mon microservice Santé des cultures (pas de Gateway, pas de token).
// Le CORS est autorisé dans le microservice (classe CorsConfig).
export const URL_SANTE = 'http://localhost:8081/api';
