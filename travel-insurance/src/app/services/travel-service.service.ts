import { Injectable } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable, ReplaySubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TravelServiceService {
  constructor(private http: HttpClient) { }

  // 🔗 Base URL (CKYC – Bajaj)
  // private baseUrl = 'https://policyplanner.com/travel-insurance/';
  private baseUrl = 'http://localhost:1200/';


  // 🔔 Subject to broadcast the quote/CKYC response to any component
  // ReplaySubject(1) ensures late subscribers (after navigation) still receive the last value
  private quoteSubject = new ReplaySubject<any>(1);

  // Emit data (from first component)
  emitQuote(data: any): void {
    this.quoteSubject.next(data);
  }

  // Subscribe (in second component)
  quote$(): Observable<any> {
    return this.quoteSubject.asObservable();
  }

  fetchTravelUserDetails(body: { docNumber: string; dob: string; userPhone: string }
  ) {
    return this.http.post(`${this.baseUrl}ckyc/bajaj`, body);
  }

  sendProposal(body: any) {
    return this.http.post(`${this.baseUrl}proposal/bajaj`, body);
  }

  fetchByUUID(uuid: string): Observable<any> {
    return this.http.get(`${this.baseUrl}policy/fetch/${encodeURIComponent(uuid)}`);
  }

  downloadPolicyPdf(uuid: string) {
    return this.http.get(`${this.baseUrl}policy/download/${uuid}`, {
      observe: 'response',
      responseType: 'blob'
    });
  }
}
