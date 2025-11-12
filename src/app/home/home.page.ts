import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { LocationService, SimplePosition } from '../services/location';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonText } from "@ionic/angular/standalone";

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonText],
})
export class HomePage implements OnInit, OnDestroy {
  position: SimplePosition | null = null;
  error: string | null = null;
  formattedTimestamp: string = '—';

  private subs: Subscription[] = [];

  constructor(private loc: LocationService) {}

  ngOnInit() {
    console.log('HomePage initialized');
    this.subs.push(this.loc.position$.subscribe((p: SimplePosition | null) => {
      if (p) {
        this.updatePosition(p);
      } else {
        this.position = null;
        this.formattedTimestamp = '—';
      }
    }));
    this.subs.push(this.loc.errorObservable.subscribe((e: string | null) => this.error = e));
  }

  ngOnDestroy() {
    this.subs.forEach(s => s.unsubscribe());
  }

  async start() {
    console.log('start called');
    await this.loc.startWatching();
  }

  async stop() {
    console.log('stop called');
    await this.loc.stopWatching();
  }

  async once() {
    console.log('once called');
    await this.loc.getCurrentPosition();
  }

  updatePosition(pos: SimplePosition) {
    this.position = pos;

    if (pos.timestamp) {
      const date = new Date(pos.timestamp);
      if (!isNaN(date.getTime())) {
        this.formattedTimestamp = date.toLocaleString();
      } else {
        this.formattedTimestamp = '—';
      }
    } else {
      this.formattedTimestamp = '—';
    }
  }
}


