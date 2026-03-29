import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import 'rxjs/add/operator/map'
import { Api } from 'src/app/utilities/api';

export enum Channel {
  login = "login",
  notifi = "notitication"
}

export class Messages {
  channel: string
  data: any
  title: string
  subTitle: string
  description: string
  date: Date
  ID: number;
  link: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private subject = new Subject<Messages[]>();

  constructor(
    private http: HttpClient
  ) { }

  sendMessage(message: Messages[]) {
    this.subject.next(message);
  }

  clearMessage() {
    this.subject.next();
  }

  getMessage(): Observable<any> {
    return this.subject.asObservable();
  }

  getNotifications(filter: any) {
    return this.http.post<any>(Api.getNotifications, filter);
  }

  updateNotification(ID: number) {
    return this.http.post<any>(Api.updateNotification, { ID: ID });
  }

  deleteNotification(ID: number) {
    return this.http.post<any>(Api.deleteNotification, { ID: ID });
  }

}
