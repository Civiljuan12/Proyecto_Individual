import { Injectable } from '@angular/core';
import { Socket, io } from 'socket.io-client';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class GameSocketService {

  private socket!: Socket;

  connect(): void {

    this.socket = io('http://localhost:3000');
  }

  getSocketId(): string {
    return this.socket.id || '';
  }

  sendPlayerPosition(x: number, y: number): void {

    this.socket.emit('playerMove', { x, y });
  }

  sendResourceCollected(resourceId: any): void {

    this.socket.emit('resourceCollected', { resourceId });
  }

  onPlayersUpdated(): Observable<any> {

    return new Observable(observer => {

      this.socket.on('playersUpdated', players => {
        observer.next(players);
      });

    });
  }

  onResourceCreated(): Observable<any> {

    return new Observable(observer => {

      this.socket.on('resourceCreated', resource => {
        observer.next(resource);
      });

    });
  }

  onResourceCollected(): Observable<any> {

    return new Observable(observer => {

      this.socket.on('resourceCollected', data => {
        observer.next(data);
      });

    });
  }

  onDayNightChanged(): Observable<any> {

    return new Observable(observer => {

      this.socket.on('dayNightChanged', state => {
        observer.next(state);
      });

    });
  }

  onInitialState(): Observable<any> {

    return new Observable(observer => {

      this.socket.on('initialWorldState', state => {
        observer.next(state);
      });

    });
  }
}