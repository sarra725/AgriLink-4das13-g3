// La page passe par l'API Gateway (port 8080), comme les autres parties d'AgriLink.
// La Gateway envoie /health/** à mon micro (route "health" -> lb://health-service).
// Le token Keycloak est ajouté tout seul par interceptors/auth.interceptor.ts.
export const URL_SANTE = 'http://localhost:8080/health/api';
