/**
 * Configuration du frontend.
 * - apiUrl : tous les appels passent par l'API Gateway (port 8080). Le préfixe /exploitation
 *   choisit la route vers exploitation-service ; la Gateway le retire avant de transférer.
 * L'agriculteur connecté est fourni par SessionService (session.userId()).
 */
export const environment = {
    apiUrl: 'http://localhost:8080/exploitation',
};