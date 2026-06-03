import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewInit,
  HostListener
} from '@angular/core';

import { GameSocketService } from '../../services/game-socket.service';

@Component({
  selector: 'app-game-canvas',
  standalone: true,
  templateUrl: './game-canvas.component.html',
  styleUrls: ['./game-canvas.component.css']
})
export class GameCanvasComponent implements AfterViewInit {

  @ViewChild('gameCanvas')
  canvasRef!: ElementRef<HTMLCanvasElement>;

  private ctx!: CanvasRenderingContext2D;

  private player = {
    x: 100,
    y: 100,
    width: 20,
    height: 20
  };

  private playerId: string = '';
  private collectionRadius: number = 30;

  players: any = {};
  resources: any[] = [];
  resourcesCollected: any = {};

  dayNight = 'DAY';

  constructor(
    private gameSocket: GameSocketService
  ) { }

  ngAfterViewInit(): void {

    const canvas = this.canvasRef.nativeElement;

    this.ctx = canvas.getContext('2d')!;

    this.gameSocket.connect();

    this.subscribeSockets();

    // Obtener el ID del socket después de la conexión
    setTimeout(() => {
      this.playerId = this.gameSocket.getSocketId() || '';
      if (this.playerId && !this.resourcesCollected[this.playerId]) {
        this.resourcesCollected[this.playerId] = 0;
      }
    }, 200);

    this.gameLoop();
  }

  private subscribeSockets(): void {

    this.gameSocket.onInitialState()
      .subscribe((state: any) => {

        this.players = state.players;
        this.resources = state.resources;
        this.dayNight = state.dayNight;

        // Inicializar contadores para todos los jugadores usando el estado del servidor
        Object.keys(state.players).forEach(playerId => {
          this.resourcesCollected[playerId] = state.players[playerId].collected || 0;
        });
      });

    this.gameSocket.onPlayersUpdated()
      .subscribe((players: any) => {

        this.players = players;

        // Actualizar contadores usando la información del servidor
        Object.keys(players).forEach(playerId => {
          this.resourcesCollected[playerId] = players[playerId].collected || 0;
        });
      });

    this.gameSocket.onResourceCreated()
      .subscribe((resource: any) => {

        this.resources.push(resource);
      });

    this.gameSocket.onResourceCollected()
      .subscribe((data: any) => {

        this.resourcesCollected[data.playerId] =
          (this.resourcesCollected[data.playerId] || 0) + 1;

        // Remover el recurso de la lista
        this.resources = this.resources.filter(r => r.id !== data.resourceId);
      });

    this.gameSocket.onDayNightChanged()
      .subscribe((state: string) => {

        this.dayNight = state;
      });
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyboard(event: KeyboardEvent): void {

    const speed = 10;

    switch (event.key.toLowerCase()) {

      case 'arrowup':
      case 'w':
        this.player.y -= speed;
        break;

      case 'arrowdown':
      case 's':
        this.player.y += speed;
        break;

      case 'arrowleft':
      case 'a':
        this.player.x -= speed;
        break;

      case 'arrowright':
      case 'd':
        this.player.x += speed;
        break;

      default:
        return;
    }

    this.gameSocket.sendPlayerPosition(
      this.player.x,
      this.player.y
    );
  }

  private checkResourceCollisions(): void {

    // Usar la posición del servidor si está disponible, sino usar la local
    const playerPos = this.playerId && this.players[this.playerId]
      ? this.players[this.playerId]
      : this.player;

    for (let i = this.resources.length - 1; i >= 0; i--) {

      const resource = this.resources[i];
      const dx = playerPos.x - resource.x;
      const dy = playerPos.y - resource.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < this.collectionRadius) {

        this.gameSocket.sendResourceCollected(resource.id);
        this.resources.splice(i, 1);
      }
    }
  }

  private gameLoop(): void {

    requestAnimationFrame(() => this.gameLoop());

    this.checkResourceCollisions();
    this.render();
  }

  private render(): void {

    const canvas = this.canvasRef.nativeElement;

    if (this.dayNight === 'DAY') {

      this.ctx.fillStyle = '#9dd6ff';

    } else {

      this.ctx.fillStyle = '#1d2a44';
    }

    this.ctx.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    /*
    |--------------------------------------------------------------------------
    | RECURSOS
    |--------------------------------------------------------------------------
    */

    this.resources.forEach(resource => {

      this.ctx.beginPath();

      this.ctx.arc(
        resource.x,
        resource.y,
        10,
        0,
        Math.PI * 2
      );

      this.ctx.fillStyle = 'green';

      this.ctx.fill();
    });

    /*
    |--------------------------------------------------------------------------
    | JUGADORES
    |--------------------------------------------------------------------------
    */

    Object.entries(this.players).forEach(([playerId, player]: any) => {

      this.ctx.fillStyle = 'red';

      this.ctx.fillRect(
        player.x,
        player.y,
        this.player.width,
        this.player.height
      );

      // Mostrar ID del jugador
      this.ctx.fillStyle = 'white';
      this.ctx.font = '12px Arial';
      this.ctx.fillText(
        playerId.substring(0, 8),
        player.x - 5,
        player.y - 10
      );

      // Mostrar contador de recursos
      const count = this.resourcesCollected[playerId] || 0;
      this.ctx.fillText(
        `Recursos: ${count}`,
        player.x - 20,
        player.y + 35
      );
    });

    /*
    |--------------------------------------------------------------------------
    | INFORMACIÓN DEL JUGADOR ACTUAL (ESQUINA SUPERIOR)
    |--------------------------------------------------------------------------
    */

    if (this.playerId) {
      this.ctx.fillStyle = this.dayNight === 'DAY' ? 'black' : 'white';
      this.ctx.font = 'bold 14px Arial';
      this.ctx.fillText(`Tu ID: ${this.playerId.substring(0, 8)}`, 10, 20);

      const myCount = this.resourcesCollected[this.playerId] || 0;
      this.ctx.fillText(`Tus Recursos: ${myCount}`, 10, 40);
    }
  }
}