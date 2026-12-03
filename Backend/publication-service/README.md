# publication-service

Microservice **Gestion des publications (Blog)** for AgriLink.

## Environment Variables
| Variable | Default | Description |
|----------|---------|-------------|
| `SERVER_PORT` | `8086` | HTTP port |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_NAME` | `agrilink_publication` | Database name |
| `DB_USER` | `root` | MySQL username |
| `DB_PASSWORD` | `""` | MySQL password |
| `EUREKA_URL` | `http://localhost:8761/eureka` | Eureka Server URL |
| `RABBITMQ_HOST` | `localhost` | RabbitMQ host |
| `RABBITMQ_PORT` | `5672` | RabbitMQ port |

## Endpoints
- `POST /posts` — Create a post (201, 400)
- `GET /posts` — List posts paginated (200)
- `GET /posts/{id}` — Get post with counts (200, 404)
- `PUT /posts/{id}` — Update post (owner or `ADMINISTRATEUR`) (200, 403, 404)
- `DELETE /posts/{id}` — Delete post (owner or `ADMINISTRATEUR`) (204, 403, 404)
- `POST /posts/{id}/commentaires` — Add comment (201, 400, 404)
- `PUT /posts/{id}/commentaires/{commentaireId}` — Update comment (200, 403, 404)
- `DELETE /posts/{id}/commentaires/{commentaireId}` — Delete comment (204, 403, 404)
- `POST /posts/{id}/likes` — Like post (201, 404, 409)
- `DELETE /posts/{id}/likes` — Unlike post (204, 404)
- `POST /posts/{id}/favoris` — Add to favorites (201, 404, 409)
- `DELETE /posts/{id}/favoris` — Remove from favorites (204, 404)

## RabbitMQ Events
- **Exchange**: `agrilink.events` (topic, durable)
- **Routing key**: `publication.created`
- **Event**: `PublicationCreatedEvent(postId, userId, titre, datePublication)` (JSON, persistent)

## Run Locally
```powershell
.\mvnw.cmd test
.\mvnw.cmd spring-boot:run
```
