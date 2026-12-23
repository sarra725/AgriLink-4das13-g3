import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Notification } from '../models/notification';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    'http://localhost:8080/marche/api/notifications';

  getNotifications(userId: number): Observable<Notification[]> {
    return this.http.get<Notification[]>(
      `${this.apiUrl}/utilisateur/${userId}`
    );
  }

  getUnreadNotifications(userId: number): Observable<Notification[]> {
    return this.http.get<Notification[]>(
      `${this.apiUrl}/utilisateur/${userId}/non-lues`
    );
  }

  countUnreadNotifications(userId: number): Observable<number> {
    return this.http.get<number>(
      `${this.apiUrl}/utilisateur/${userId}/count`
    );
  }

  markAsRead(
    notificationId: number,
    userId: number
  ): Observable<Notification> {

    return this.http.patch<Notification>(
      `${this.apiUrl}/${notificationId}/lire`,
      null,
      {
        params: {
          userId: userId.toString()
        }
      }
    );
  }

  markAllAsRead(userId: number): Observable<void> {
    return this.http.patch<void>(
      `${this.apiUrl}/utilisateur/${userId}/lire-toutes`,
      null
    );
  }
}