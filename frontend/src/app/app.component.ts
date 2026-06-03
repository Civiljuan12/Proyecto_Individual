import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameCanvasComponent } from './components/game-canvas/game-canvas.component';
import { StartScreenComponent } from './components/start-screen/start-screen.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, GameCanvasComponent, StartScreenComponent],
  template: `
    @if (gameStarted()) {
      <app-game-canvas></app-game-canvas>
    } @else {
      <app-start-screen (startGame)="onStartGame()"></app-start-screen>
    }
  `
})
export class AppComponent {
  gameStarted = signal(false);

  onStartGame(): void {
    this.gameStarted.set(true);
  }
}