# health-service : Santé des cultures (AgriLink)

Microservice Spring Boot : plantes, symptômes, maladies, règles, traitements (administrateur) et diagnostics (agriculteur).
**Port :** 8081 · **Base :** PostgreSQL `crop_health_db` (port 5433) · **Nom Eureka :** `health-service` · **Via la Gateway :** http://localhost:8080/health

## Lancement

1. Démarrer Eureka et exploitation-service.
   Pour l'événement MaladieDetectee, démarrer aussi RabbitMQ : `docker compose up -d rabbitmq` à la racine du projet.
2. Démarrer la base de ce microservice :
   ```bash
   docker compose up -d health-postgres
   ```
   Hibernate crée les tables au démarrage (`ddl-auto=update`).
3. Lancer `GestionSanteDesCulturesServiceApplication` dans IntelliJ.

Tout dans Docker (base + microservice), à la place des étapes 2 et 3 : `docker compose up -d --build`

Page Angular, dans `Frontend` : `npx ng serve`, puis http://localhost:4200/sante

## Accès

Pas de token : la page Angular appelle directement http://localhost:8081 (CORS autorisé pour http://localhost:4200, classe `CorsConfig`).
L'agriculteur est donné par son numéro : `userId` dans `POST /api/diagnoses`, et `?userId=` pour l'historique.

`403` : la ferme n'appartient pas à l'agriculteur. `404` : introuvable. `409` : déjà fait. `503` : exploitation-service ne répond pas (ou n'est pas dans Eureka).

## Liens avec les autres microservices

| Service (nom Eureka) | Appel | Pourquoi |
|---|---|---|
| `exploitation-service` | `GET /api/fermes/{id}` | vérifier que la ferme (`farmId`) existe et appartient à l'agriculteur |
| `exploitation-service` | `GET /api/cultures/{id}` | si un `cultureId` est donné : vérifier que la culture est dans la ferme et pas récoltée |
| `exploitation-service` | `GET /api/fermes?idAgriculteur=` et `GET /api/cultures?idFerme=` | remplir les listes de la page (`/api/exploitation/...` dans ce microservice) |

Ces appels sont **synchrones** et utilisent **OpenFeign** (package `client`) :

- `ExploitationApi` : l'interface `@FeignClient(name = "exploitation-service")`. OpenFeign trouve l'adresse dans **Eureka**.
- `FermeClient`, `CultureClient` : les vérifications et les erreurs (404, 403, 409, 503).

### Asynchrone : RabbitMQ

Après `POST /api/diagnoses/{id}/run`, si une maladie est trouvée **et** que le diagnostic a un `cultureId`,
le microservice envoie l'événement **MaladieDetectee** (package `messaging`) :

| | |
|---|---|
| Exchange | `agrilink.events` (topic, le même que transport-service et publication-service) |
| Routing key | `maladie.detectee` |
| Qui le lit | exploitation-service : il crée sa file, la relie à cette clé, marque la culture `MALADE` et planifie une tâche `TRAITEMENT` |

```json
{
  "diagnosisId": 1, "userId": 1, "farmId": 1, "cultureId": 1,
  "plantId": 1, "plantName": "Tomate",
  "diseaseId": 1, "diseaseName": "Mildiou", "matchPercentage": 83.33,
  "recommendation": "Bouillie bordelaise", "detecteeLe": "2026-12-20T10:15:00"
}
```

Si RabbitMQ est éteint, le diagnostic est quand même enregistré : l'erreur est seulement écrite dans la console.

## Variables d'environnement

Toutes ont une valeur par défaut pour IntelliJ. Docker les remplace (voir `docker-compose.yml`).

`HEALTH_DB_URL`, `HEALTH_DB_USER`, `HEALTH_DB_PASSWORD`, `EUREKA_URL`, `CORS_ORIGINES`,
`RABBITMQ_HOST`, `RABBITMQ_PORT`, `RABBITMQ_USER`, `RABBITMQ_PASSWORD`, `RABBITMQ_ENABLED`

## Tests

- `demo.http` : toute la démo, requête par requête (IntelliJ).
- `./mvnw test` : tests automatiques, sans base ni autre service (H2 en mémoire).
